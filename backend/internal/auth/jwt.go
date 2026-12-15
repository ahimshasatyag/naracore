package auth

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"strings"
	"time"

	"naracore/backend/internal/config"

	"github.com/golang-jwt/jwt/v5"
)

type UserContext struct {
	UserID     string `json:"user_id"`
	Email      string `json:"email"`
	FullName   string `json:"full_name"`
	Role       string `json:"role"`
	Department string `json:"department"`
	BranchCode string `json:"branch_code"`
	AuthMode   string `json:"auth_mode"`
}

var devPersonas = map[string]UserContext{
	"SYSADMIN": {
		UserID:     "00000000-0000-4000-8000-000000000001",
		Email:      "himsha.admin@naracore.local",
		FullName:   "Ahimsha Satya Graha (IT Basis)",
		Role:       "SYSADMIN",
		Department: "IT Basis & Infrastructure",
		BranchCode: "HQ-JKT",
		AuthMode:   "dev-local",
	},
	"DIRECTOR": {
		UserID:     "00000000-0000-4000-8000-000000000002",
		Email:      "direksi@naracore.local",
		FullName:   "Dewi Anggraini (CFO)",
		Role:       "DIRECTOR",
		Department: "Executive Board",
		BranchCode: "HQ-JKT",
		AuthMode:   "dev-local",
	},
	"OPS_STAFF": {
		UserID:     "00000000-0000-4000-8000-000000000003",
		Email:      "ops.supply@naracore.local",
		FullName:   "Budi Santoso (Supply Chain)",
		Role:       "OPS_STAFF",
		Department: "Procurement & Warehouse",
		BranchCode: "PL-SBY",
		AuthMode:   "dev-local",
	},
	"FINANCE": {
		UserID:     "00000000-0000-4000-8000-000000000004",
		Email:      "finance.gl@naracore.local",
		FullName:   "Siti Rahmawati (Accounting)",
		Role:       "FINANCE",
		Department: "Finance, Accounting & Tax",
		BranchCode: "HQ-JKT",
		AuthMode:   "dev-local",
	},
}

func ListDevPersonas() []UserContext {
	return []UserContext{
		devPersonas["SYSADMIN"],
		devPersonas["DIRECTOR"],
		devPersonas["OPS_STAFF"],
		devPersonas["FINANCE"],
	}
}

func ExtractBearer(headerVal, queryToken string) string {
	if strings.TrimSpace(queryToken) != "" {
		return strings.TrimSpace(queryToken)
	}
	h := strings.TrimSpace(headerVal)
	if len(h) > 7 && strings.EqualFold(h[:7], "Bearer ") {
		return strings.TrimSpace(h[7:])
	}
	return ""
}

func ValidateToken(tokenStr string, cfg config.Config) (UserContext, error) {
	tokenStr = strings.TrimSpace(tokenStr)
	if tokenStr == "" {
		return UserContext{}, errors.New("missing authentication token")
	}

	// Dev/local token support when DEV_MODE=true (format: "dev:SYSADMIN")
	if cfg.DevMode && strings.HasPrefix(tokenStr, "dev:") {
		roleKey := strings.ToUpper(strings.TrimPrefix(tokenStr, "dev:"))
		if persona, ok := devPersonas[roleKey]; ok {
			return persona, nil
		}
		return UserContext{}, fmt.Errorf("unknown dev persona role: %s", roleKey)
	}

	// Standard Supabase HS256 JWT validation
	if cfg.SupabaseJWTSecret != "" {
		parsed, err := jwt.Parse(tokenStr, func(t *jwt.Token) (any, error) {
			if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok {
				return nil, fmt.Errorf("unexpected signing method: %v", t.Header["alg"])
			}
			return []byte(cfg.SupabaseJWTSecret), nil
		})
		if err != nil || !parsed.Valid {
			return UserContext{}, errors.New("invalid or expired Supabase JWT")
		}
		claims, ok := parsed.Claims.(jwt.MapClaims)
		if !ok {
			return UserContext{}, errors.New("invalid JWT claims")
		}
		sub, _ := claims["sub"].(string)
		email, _ := claims["email"].(string)
		role := extractClaimRole(claims)
		return UserContext{
			UserID:     sub,
			Email:      email,
			FullName:   email,
			Role:       role,
			Department: "Corporate",
			BranchCode: "HQ-JKT",
			AuthMode:   "supabase-jwt",
		}, nil
	}

	// Fallback: verify token directly against Supabase Auth /auth/v1/user
	if cfg.SupabaseURL != "" && cfg.SupabaseAnonKey != "" {
		return verifyViaSupabaseAPI(tokenStr, cfg)
	}

	return UserContext{}, errors.New("unauthorized token: configure SUPABASE_JWT_SECRET or enable DEV_MODE")
}

func extractClaimRole(claims jwt.MapClaims) string {
	if appMeta, ok := claims["app_metadata"].(map[string]any); ok {
		if r, ok := appMeta["erp_role"].(string); ok && r != "" {
			return strings.ToUpper(r)
		}
	}
	if userMeta, ok := claims["user_metadata"].(map[string]any); ok {
		if r, ok := userMeta["erp_role"].(string); ok && r != "" {
			return strings.ToUpper(r)
		}
	}
	return "SYSADMIN"
}

func verifyViaSupabaseAPI(tokenStr string, cfg config.Config) (UserContext, error) {
	req, err := http.NewRequest(http.MethodGet, cfg.SupabaseURL+"/auth/v1/user", nil)
	if err != nil {
		return UserContext{}, err
	}
	req.Header.Set("Authorization", "Bearer "+tokenStr)
	req.Header.Set("apikey", cfg.SupabaseAnonKey)

	client := &http.Client{Timeout: 5 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return UserContext{}, fmt.Errorf("supabase auth verification failed: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return UserContext{}, errors.New("supabase rejected access token")
	}

	var payload struct {
		ID           string         `json:"id"`
		Email        string         `json:"email"`
		AppMetadata  map[string]any `json:"app_metadata"`
		UserMetadata map[string]any `json:"user_metadata"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&payload); err != nil {
		return UserContext{}, err
	}

	role := "SYSADMIN"
	if r, ok := payload.AppMetadata["erp_role"].(string); ok && r != "" {
		role = strings.ToUpper(r)
	} else if r, ok := payload.UserMetadata["erp_role"].(string); ok && r != "" {
		role = strings.ToUpper(r)
	}

	return UserContext{
		UserID:     payload.ID,
		Email:      payload.Email,
		FullName:   payload.Email,
		Role:       role,
		Department: "Corporate",
		BranchCode: "HQ-JKT",
		AuthMode:   "supabase-api",
	}, nil
}
