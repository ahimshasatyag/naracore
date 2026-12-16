package main

import (
	"log"

	"naracore/backend/internal/config"
	"naracore/backend/internal/server"
)

func main() {
	cfg := config.Load()
	app := server.NewApp(cfg)

	log.Printf("Naracore ERP Backend listening on http://localhost:%s (DEV_MODE=%v, Supabase=%v)", cfg.Port, cfg.DevMode, cfg.HasSupabase())
	if err := app.Listen(":" + cfg.Port); err != nil {
		log.Fatalf("server failed: %v", err)
	}
}
