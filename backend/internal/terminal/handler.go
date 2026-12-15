package terminal

import (
	"encoding/json"
	"fmt"
	"strings"
	"sync"
	"sync/atomic"
	"time"

	"naracore/backend/internal/auth"
	"naracore/backend/internal/config"
	"naracore/backend/internal/store"

	"github.com/gofiber/contrib/websocket"
	"github.com/google/uuid"
)

const IdleTimeout = 15 * time.Minute

type Manager struct {
	cfg            config.Config
	store          *store.ERPStore
	startTime      time.Time
	activeSessions atomic.Int64
}

func NewManager(cfg config.Config, s *store.ERPStore) *Manager {
	return &Manager{
		cfg:       cfg,
		store:     s,
		startTime: time.Now(),
	}
}

func (m *Manager) ActiveCount() int {
	return int(m.activeSessions.Load())
}

type controlMsg struct {
	Type string `json:"type"`
	Cols int    `json:"cols,omitempty"`
	Rows int    `json:"rows,omitempty"`
	Data string `json:"data,omitempty"`
}

type serverEvent struct {
	Type  string `json:"type"`
	Route string `json:"route,omitempty"`
	TCode string `json:"tcode,omitempty"`
	Label string `json:"label,omitempty"`
}

func (m *Manager) HandleWS(c *websocket.Conn) {
	user, _ := c.Locals("user").(auth.UserContext)
	clientIP, _ := c.Locals("client_ip").(string)
	sessionID := uuid.NewString()

	m.activeSessions.Add(1)
	defer m.activeSessions.Add(-1)

	shell, err := StartShell(120, 32)
	if err != nil {
		_ = c.WriteMessage(websocket.TextMessage, []byte(fmt.Sprintf("\x1b[31m[ERROR] Gagal memulai shell: %v\x1b[0m\r\n", err)))
		_ = c.Close()
		return
	}
	defer shell.Close()

	var writeMu sync.Mutex
	writeText := func(data string) error {
		writeMu.Lock()
		defer writeMu.Unlock()
		return c.WriteMessage(websocket.TextMessage, []byte(data))
	}

	writeEvent := func(ev serverEvent) {
		b, err := json.Marshal(ev)
		if err != nil {
			return
		}
		writeMu.Lock()
		defer writeMu.Unlock()
		_ = c.WriteMessage(websocket.TextMessage, []byte("\x00NARACORE_EVENT:"+string(b)+"\x00"))
	}

	banner := fmt.Sprintf(
		"\x1b[1;36mNaracore Core Terminal\x1b[0m  |  Session: %s  |  Shell: %s\r\n"+
			"User: \x1b[1;32m%s\x1b[0m (%s)  |  Ketik \x1b[1;33mnaracore\x1b[0m atau \x1b[1;33mtcode list\x1b[0m untuk perintah ERP.\r\n"+
			"------------------------------------------------------------------------\r\n",
		sessionID[:8], shell.ShellName(), user.Email, user.Role,
	)
	_ = writeText(banner)

	prompt := fmt.Sprintf("\x1b[1;36mnaracore\x1b[0m:\x1b[1;32m%s\x1b[0m> ", strings.ToLower(user.Role))
	if shell.IsPipeMode() {
		_ = writeText(prompt)
	}

	// Stream shell output -> WebSocket
	done := make(chan struct{})
	go func() {
		defer close(done)
		buf := make([]byte, 4096)
		for {
			n, rerr := shell.Read(buf)
			if n > 0 {
				chunk := string(buf[:n])
				if err := writeText(chunk); err != nil {
					return
				}
			}
			if rerr != nil {
				return
			}
		}
	}()

	// 15-minute idle timeout monitor (PRD Section 8)
	idleTimer := time.NewTimer(IdleTimeout)
	defer idleTimer.Stop()
	go func() {
		select {
		case <-idleTimer.C:
			_ = writeText("\r\n\x1b[33m[Naracore] Sesi terminal dihentikan otomatis karena idle selama 15 menit.\x1b[0m\r\n")
			_ = shell.Close()
			_ = c.Close()
		case <-done:
		}
	}()

	var lineBuf strings.Builder

	for {
		mt, payload, err := c.ReadMessage()
		if err != nil {
			break
		}
		if mt != websocket.TextMessage && mt != websocket.BinaryMessage {
			continue
		}

		// Reset 15-minute idle timer on input
		if !idleTimer.Stop() {
			select {
			case <-idleTimer.C:
			default:
			}
		}
		idleTimer.Reset(IdleTimeout)

		text := string(payload)

		// Handle JSON control frames (resize / programmatic command)
		if strings.HasPrefix(text, "{") && strings.HasSuffix(strings.TrimSpace(text), "}") {
			var msg controlMsg
			if jerr := json.Unmarshal(payload, &msg); jerr == nil && msg.Type != "" {
				switch msg.Type {
				case "resize":
					_ = shell.Resize(msg.Cols, msg.Rows)
					continue
				case "command":
					// Toolbar shortcut command (e.g. HELP / SYSINFO)
					cmdStr := strings.TrimSpace(msg.Data)
					if cmdStr != "" {
						_ = writeText(cmdStr + "\r\n")
						m.processLine(cmdStr, user, clientIP, sessionID, shell, prompt, writeText, writeEvent)
					}
					continue
				}
			}
		}

		// Character-by-character input processing with line buffer for audit & T-Code interception
		for _, r := range text {
			switch r {
			case '\r', '\n':
				cmdLine := lineBuf.String()
				lineBuf.Reset()
				if shell.IsPipeMode() {
					_ = writeText("\r\n")
				}
				m.processLine(cmdLine, user, clientIP, sessionID, shell, prompt, writeText, writeEvent)

			case 0x7f, '\b': // Backspace
				if lineBuf.Len() > 0 {
					s := lineBuf.String()
					runes := []rune(s)
					lineBuf.Reset()
					lineBuf.WriteString(string(runes[:len(runes)-1]))
					if shell.IsPipeMode() {
						_ = writeText("\b \b")
					}
				}
				if !shell.IsPipeMode() {
					_, _ = shell.Write([]byte{byte(r)})
				}

			case 0x03: // Ctrl+C
				lineBuf.Reset()
				if shell.IsPipeMode() {
					_ = writeText("^C\r\n" + prompt)
				} else {
					_, _ = shell.Write([]byte{0x03})
				}

			default:
				if r >= 32 {
					lineBuf.WriteRune(r)
					if shell.IsPipeMode() {
						_ = writeText(string(r))
					} else {
						_, _ = shell.Write([]byte(string(r)))
					}
				} else if !shell.IsPipeMode() {
					_, _ = shell.Write([]byte(string(r)))
				}
			}
		}
	}
}

func (m *Manager) processLine(
	cmdLine string,
	user auth.UserContext,
	clientIP, sessionID string,
	shell ShellSession,
	prompt string,
	writeText func(string) error,
	writeEvent func(serverEvent),
) {
	trimmed := strings.TrimSpace(cmdLine)
	if trimmed != "" {
		// Async audit log recording to t_terminal_logs (PRD 6.3.3)
		go m.store.RecordTerminalLog(user.UserID, user.Email, sessionID, trimmed, clientIP)
	}

	res := InterceptCommand(trimmed, user, m.cfg, m.startTime, m.ActiveCount())
	if res.Handled {
		if res.Clear {
			_ = writeText("\x1b[2J\x1b[H")
		}
		if res.Output != "" {
			_ = writeText(res.Output)
		}
		if res.Navigate != nil {
			writeEvent(serverEvent{
				Type:  "navigate",
				Route: res.Navigate.Route,
				TCode: res.Navigate.Code,
				Label: res.Navigate.Description,
			})
		}
		if shell.IsPipeMode() {
			_ = writeText(prompt)
		}
		return
	}

	// Forward non-internal command to OS shell
	if shell.IsPipeMode() {
		if trimmed == "" {
			_ = writeText(prompt)
			return
		}
		_, _ = shell.Write([]byte(trimmed + "\r\n"))
		return
	}

	_, _ = shell.Write([]byte("\n"))
}
