package config

import (
	"bufio"
	"os"
	"strings"
)

type Config struct {
	Port                   string
	CORSOrigin             string
	DevMode                bool
	SupabaseURL            string
	SupabaseAnonKey        string
	SupabaseServiceRoleKey string
	SupabaseJWTSecret      string
}

func Load() Config {
	loadDotEnv(".env")

	port := getEnv("PORT", "8080")
	corsOrigin := getEnv("CORS_ORIGIN", "http://localhost:5173")
	supaURL := strings.TrimRight(os.Getenv("SUPABASE_URL"), "/")
	supaAnon := os.Getenv("SUPABASE_ANON_KEY")
	supaService := os.Getenv("SUPABASE_SERVICE_ROLE_KEY")
	if supaService == "" {
		supaService = os.Getenv("SUPABASE_SECRET_KEY")
	}
	supaSecret := os.Getenv("SUPABASE_JWT_SECRET")

	devModeRaw := strings.ToLower(os.Getenv("DEV_MODE"))
	devMode := true
	if devModeRaw == "false" || devModeRaw == "0" {
		devMode = false
	} else if devModeRaw == "" && supaURL != "" && supaSecret != "" {
		devMode = false
	}

	return Config{
		Port:                   port,
		CORSOrigin:             corsOrigin,
		DevMode:                devMode,
		SupabaseURL:            supaURL,
		SupabaseAnonKey:        supaAnon,
		SupabaseServiceRoleKey: supaService,
		SupabaseJWTSecret:      supaSecret,
	}
}

func (c Config) HasSupabase() bool {
	return c.SupabaseURL != "" && (c.SupabaseServiceRoleKey != "" || c.SupabaseAnonKey != "")
}

func getEnv(key, fallback string) string {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		return v
	}
	return fallback
}

func loadDotEnv(path string) {
	f, err := os.Open(path)
	if err != nil {
		return
	}
	defer f.Close()

	scanner := bufio.NewScanner(f)
	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		parts := strings.SplitN(line, "=", 2)
		if len(parts) != 2 {
			continue
		}
		k := strings.TrimSpace(parts[0])
		v := strings.Trim(strings.TrimSpace(parts[1]), `"'`)
		if os.Getenv(k) == "" {
			_ = os.Setenv(k, v)
		}
	}
}
