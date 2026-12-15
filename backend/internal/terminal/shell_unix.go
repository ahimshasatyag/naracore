//go:build !windows

package terminal

import (
	"fmt"
	"os"
	"os/exec"

	"github.com/creack/pty"
)

type unixPTYShell struct {
	cmd  *exec.Cmd
	ptmx *os.File
}

func StartShell(cols, rows int) (ShellSession, error) {
	shellBin := "/bin/bash"
	if _, err := os.Stat(shellBin); err != nil {
		shellBin = "/bin/sh"
	}
	cmd := exec.Command(shellBin)
	cmd.Env = append(os.Environ(), "TERM=xterm-256color")

	ptmx, err := pty.StartWithSize(cmd, &pty.Winsize{
		Cols: uint16(maxInt(cols, 80)),
		Rows: uint16(maxInt(rows, 24)),
	})
	if err != nil {
		return nil, fmt.Errorf("failed to start PTY: %w", err)
	}

	return &unixPTYShell{
		cmd:  cmd,
		ptmx: ptmx,
	}, nil
}

func (u *unixPTYShell) Read(p []byte) (int, error) {
	return u.ptmx.Read(p)
}

func (u *unixPTYShell) Write(p []byte) (int, error) {
	return u.ptmx.Write(p)
}

func (u *unixPTYShell) Resize(cols, rows int) error {
	return pty.Setsize(u.ptmx, &pty.Winsize{
		Cols: uint16(maxInt(cols, 40)),
		Rows: uint16(maxInt(rows, 10)),
	})
}

func (u *unixPTYShell) IsPipeMode() bool {
	return false
}

func (u *unixPTYShell) ShellName() string {
	return "/bin/bash (PTY)"
}

func (u *unixPTYShell) Close() error {
	_ = u.ptmx.Close()
	if u.cmd != nil && u.cmd.Process != nil {
		_ = u.cmd.Process.Kill()
	}
	return nil
}

func maxInt(a, b int) int {
	if a > b {
		return a
	}
	return b
}
