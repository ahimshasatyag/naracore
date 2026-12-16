package handler

import (
	"net/http"
	"strings"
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

	// Restore original request path rewritten by Vercel ("/(.*)" -> "/api/index.go?__path=/$1")
	q := r.URL.Query()
	if origPath := q.Get("__path"); origPath != "" {
		q.Del("__path")
		if !strings.HasPrefix(origPath, "/") {
			origPath = "/" + origPath
		}
		r.URL.Path = origPath
		r.URL.RawPath = ""
		r.URL.RawQuery = q.Encode()
		if r.URL.RawQuery != "" {
			r.RequestURI = r.URL.Path + "?" + r.URL.RawQuery
		} else {
			r.RequestURI = r.URL.Path
		}
	} else if r.URL.Path == "/api/index.go" {
		r.URL.Path = "/"
		r.RequestURI = "/"
	}

	fiberHandle(w, r)
}
