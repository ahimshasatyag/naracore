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

	q := r.URL.Query()
	origPath := q.Get("__path")
	if origPath != "" {
		q.Del("__path")
	}

	// Normalize path from Vercel route ("/(.*)" -> "/api/index.go?__path=/$1")
	if origPath != "" && origPath != "/:path*" && origPath != "/$1" && origPath != "/api/index.go" && origPath != "/api/index" {
		for strings.HasPrefix(origPath, "//") {
			origPath = origPath[1:]
		}
		if !strings.HasPrefix(origPath, "/") {
			origPath = "/" + origPath
		}
		r.URL.Path = origPath
		r.URL.RawPath = ""
		r.URL.RawQuery = q.Encode()
	} else if r.URL.Path == "/api/index.go" || r.URL.Path == "/api/index" {
		r.URL.Path = "/"
		r.URL.RawPath = ""
		r.URL.RawQuery = q.Encode()
	}

	if r.URL.RawQuery != "" {
		r.RequestURI = r.URL.Path + "?" + r.URL.RawQuery
	} else {
		r.RequestURI = r.URL.Path
	}

	fiberHandle(w, r)
}
