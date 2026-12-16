package handler

import (
	"net/http"
	"sync"

	"naracore/backend/internal/config"
	"naracore/backend/internal/server"

	"github.com/gofiber/fiber/v2/middleware/adaptor"
)

var (
	once        sync.Once
	fiberHandle http.HandlerFunc
)

func Handler(w http.ResponseWriter, r *http.Request) {
	once.Do(func() {
		cfg := config.Load()
		app := server.NewApp(cfg)
		fiberHandle = adaptor.FiberApp(app)
	})
	fiberHandle(w, r)
}
