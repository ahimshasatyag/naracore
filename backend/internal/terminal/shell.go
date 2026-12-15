package terminal

import "io"

type ShellSession interface {
	io.ReadWriteCloser
	Resize(cols, rows int) error
	IsPipeMode() bool
	ShellName() string
}
