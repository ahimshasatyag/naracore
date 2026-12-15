//go:build windows

package terminal

import (
	"fmt"
	"io"
	"os/exec"
)

type windowsPipeShell struct {
	cmd    *exec.Cmd
	stdin  io.WriteCloser
	reader io.ReadCloser
	writer *io.PipeWriter
}

func StartShell(cols, rows int) (ShellSession, error) {
	cmd := exec.Command("cmd.exe", "/Q")
	stdin, err := cmd.StdinPipe()
	if err != nil {
		return nil, fmt.Errorf("stdin pipe failed: %w", err)
	}
	stdout, err := cmd.StdoutPipe()
	if err != nil {
		return nil, fmt.Errorf("stdout pipe failed: %w", err)
	}
	stderr, err := cmd.StderrPipe()
	if err != nil {
		return nil, fmt.Errorf("stderr pipe failed: %w", err)
	}

	if err := cmd.Start(); err != nil {
		return nil, fmt.Errorf("failed to start cmd.exe: %w", err)
	}

	pr, pw := io.Pipe()
	go func() {
		_, _ = io.Copy(pw, stdout)
	}()
	go func() {
		_, _ = io.Copy(pw, stderr)
	}()
	go func() {
		_ = cmd.Wait()
		_ = pw.Close()
	}()

	return &windowsPipeShell{
		cmd:    cmd,
		stdin:  stdin,
		reader: pr,
		writer: pw,
	}, nil
}

func (w *windowsPipeShell) Read(p []byte) (int, error) {
	return w.reader.Read(p)
}

func (w *windowsPipeShell) Write(p []byte) (int, error) {
	return w.stdin.Write(p)
}

func (w *windowsPipeShell) Resize(cols, rows int) error {
	// Standard Windows cmd.exe pipes do not expose native PTY ioctl resize.
	return nil
}

func (w *windowsPipeShell) IsPipeMode() bool {
	return true
}

func (w *windowsPipeShell) ShellName() string {
	return "cmd.exe (Windows Pipe)"
}

func (w *windowsPipeShell) Close() error {
	_ = w.stdin.Close()
	if w.cmd != nil && w.cmd.Process != nil {
		_ = w.cmd.Process.Kill()
	}
	_ = w.writer.Close()
	return w.reader.Close()
}
