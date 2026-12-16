package server

import (
	"net/http"
	"strings"
	"time"

	"naracore/backend/internal/auth"
	"naracore/backend/internal/config"
	"naracore/backend/internal/store"
	"naracore/backend/internal/terminal"

	"github.com/gofiber/contrib/websocket"
	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/gofiber/fiber/v2/middleware/logger"
	"github.com/gofiber/fiber/v2/middleware/recover"
)

func NewApp(cfg config.Config) *fiber.App {
	erpStore := store.New(cfg)
	termMgr := terminal.NewManager(cfg, erpStore)
	startedAt := time.Now()

	app := fiber.New(fiber.Config{
		AppName:      "Naracore ERP Core Engine v1.0",
		ReadTimeout:  15 * time.Second,
		WriteTimeout: 15 * time.Second,
	})

	app.Use(recover.New())
	app.Use(logger.New(logger.Config{
		Format: "[${time}] ${status} ${latency} ${method} ${path}\n",
	}))
	allowedOrigins := map[string]bool{
		"https://naracore.vercel.app": true,
		"http://127.0.0.1:5173":       true,
		"http://localhost:5173":       true,
		"http://localhost:4173":       true,
	}
	for _, o := range strings.Split(cfg.CORSOrigin, ",") {
		if trimmed := strings.TrimSpace(o); trimmed != "" {
			allowedOrigins[trimmed] = true
		}
	}

	app.Use(cors.New(cors.Config{
		AllowOriginsFunc: func(origin string) bool {
			if allowedOrigins[origin] {
				return true
			}
			if strings.HasPrefix(origin, "https://") && strings.HasSuffix(origin, ".vercel.app") {
				return true
			}
			return strings.HasPrefix(origin, "http://localhost:") || strings.HasPrefix(origin, "http://127.0.0.1:")
		},
		AllowHeaders:     "Origin, Content-Type, Accept, Authorization",
		AllowMethods:     "GET, POST, PUT, PATCH, DELETE, OPTIONS",
		AllowCredentials: true,
	}))

	// Root & favicon
	app.Get("/", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{
			"status":          "ok",
			"service":         "naracore-erp-backend",
			"health":          "/api/health",
			"supabase_linked": cfg.HasSupabase(),
		})
	})

	app.Get("/favicon.ico", func(c *fiber.Ctx) error {
		return c.SendStatus(http.StatusNoContent)
	})

	// Public health & auth metadata
	app.Get("/api/health", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{
			"status":          "ok",
			"service":         "naracore-erp-backend",
			"dev_mode":        cfg.DevMode,
			"supabase_linked": cfg.HasSupabase(),
			"active_ws":       termMgr.ActiveCount(),
			"uptime_seconds":  int(time.Since(startedAt).Seconds()),
		})
	})

	app.Get("/api/auth/personas", func(c *fiber.Ctx) error {
		if !cfg.DevMode {
			return c.Status(http.StatusForbidden).JSON(fiber.Map{"error": "Dev personas hanya aktif pada DEV_MODE=true"})
		}
		return c.JSON(fiber.Map{
			"dev_mode": true,
			"personas": auth.ListDevPersonas(),
		})
	})

	// Auth middleware for REST API (allow OPTIONS & public endpoints)
	requireAuth := func(c *fiber.Ctx) error {
		if c.Method() == http.MethodOptions || c.Path() == "/api/health" || c.Path() == "/api/auth/personas" {
			return c.Next()
		}
		token := auth.ExtractBearer(c.Get("Authorization"), c.Query("token"))
		user, err := auth.ValidateToken(token, cfg)
		if err != nil {
			return c.Status(http.StatusUnauthorized).JSON(fiber.Map{"error": err.Error()})
		}
		c.Locals("user", user)
		return c.Next()
	}

	// Authenticated REST routes
	api := app.Group("/api", requireAuth)

	api.Get("/me", func(c *fiber.Ctx) error {
		user := c.Locals("user").(auth.UserContext)
		return c.JSON(fiber.Map{
			"user":         user,
			"has_terminal": erpStore.HasMenuAccess(user.Role, "11209"),
		})
	})

	api.Get("/menus", func(c *fiber.Ctx) error {
		user := c.Locals("user").(auth.UserContext)
		allTCodes := terminal.ListTCodes()
		allowedTCodes := make([]terminal.TCodeDef, 0, len(allTCodes))
		for _, tc := range allTCodes {
			if erpStore.HasMenuAccess(user.Role, tc.MenuID) {
				allowedTCodes = append(allowedTCodes, tc)
			}
		}
		return c.JSON(fiber.Map{
			"menus":  erpStore.GetMenusForRole(user.Role),
			"tcodes": allowedTCodes,
		})
	})

	// 101: Executive Dashboard, Approvals & Management KPI (Supabase-backed)
	api.Get("/dashboard", func(c *fiber.Ctx) error {
		return c.JSON(erpStore.GetDashboardSummary())
	})

	api.Get("/kpi", func(c *fiber.Ctx) error {
		ws, err := erpStore.GetKPIWorkspace()
		if err != nil {
			return c.Status(http.StatusBadGateway).JSON(fiber.Map{"error": err.Error()})
		}
		return c.JSON(ws)
	})

	api.Post("/kpi/groups", func(c *fiber.Ctx) error {
		var body store.KpiGroup
		if err := c.BodyParser(&body); err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": "payload grup KPI tidak valid"})
		}
		created, err := erpStore.CreateKPIGroup(body)
		if err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
		}
		return c.Status(http.StatusCreated).JSON(created)
	})

	api.Post("/kpi/definitions", func(c *fiber.Ctx) error {
		var body store.KpiDefinition
		if err := c.BodyParser(&body); err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": "payload definisi KPI tidak valid"})
		}
		created, err := erpStore.CreateKPIDefinition(body)
		if err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
		}
		return c.Status(http.StatusCreated).JSON(created)
	})

	api.Patch("/kpi/definitions/:id", func(c *fiber.Ctx) error {
		var body map[string]any
		if err := c.BodyParser(&body); err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": "payload perubahan KPI tidak valid"})
		}
		updated, err := erpStore.UpdateKPIDefinition(c.Params("id"), body)
		if err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
		}
		return c.JSON(updated)
	})

	api.Post("/kpi/definitions/:id/duplicate", func(c *fiber.Ctx) error {
		copyItem, err := erpStore.DuplicateKPIDefinition(c.Params("id"))
		if err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
		}
		return c.Status(http.StatusCreated).JSON(copyItem)
	})

	api.Post("/kpi/definitions/:id/transport", func(c *fiber.Ctx) error {
		updated, err := erpStore.TransportKPIDefinition(c.Params("id"))
		if err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
		}
		return c.JSON(updated)
	})

	api.Delete("/kpi/definitions/:id", func(c *fiber.Ctx) error {
		if err := erpStore.DeleteKPIDefinition(c.Params("id")); err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
		}
		return c.SendStatus(http.StatusNoContent)
	})

	// 101: Business Intelligence External Scheduled Reports (Supabase-backed)
	api.Get("/bi/reports", func(c *fiber.Ctx) error {
		rows, err := erpStore.GetBIScheduledReports()
		if err != nil {
			return c.Status(http.StatusBadGateway).JSON(fiber.Map{"error": err.Error()})
		}
		return c.JSON(fiber.Map{"reports": rows})
	})

	api.Post("/bi/reports", func(c *fiber.Ctx) error {
		var body store.BIScheduledReport
		if err := c.BodyParser(&body); err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": "payload laporan BI tidak valid"})
		}
		created, err := erpStore.CreateBIScheduledReport(body)
		if err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
		}
		return c.Status(http.StatusCreated).JSON(created)
	})

	api.Delete("/bi/reports/:id", func(c *fiber.Ctx) error {
		if err := erpStore.DeleteBIScheduledReport(c.Params("id")); err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
		}
		return c.SendStatus(http.StatusNoContent)
	})

	api.Post("/approvals/:id/decide", func(c *fiber.Ctx) error {
		user := c.Locals("user").(auth.UserContext)
		var body struct {
			Decision string `json:"decision"`
		}
		if err := c.BodyParser(&body); err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": "payload tidak valid"})
		}
		item, err := erpStore.DecideApproval(c.Params("id"), body.Decision, user.Email)
		if err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
		}
		return c.JSON(item)
	})

	// 102: Materials Management (MM)
	api.Get("/mm", func(c *fiber.Ctx) error {
		return c.JSON(erpStore.GetMMData())
	})

	api.Post("/mm/purchase-orders", func(c *fiber.Ctx) error {
		user := c.Locals("user").(auth.UserContext)
		var body struct {
			VendorCode   string  `json:"vendor_code"`
			MaterialCode string  `json:"material_code"`
			Qty          float64 `json:"qty"`
			UnitPrice    float64 `json:"unit_price"`
		}
		if err := c.BodyParser(&body); err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": "payload PO tidak valid"})
		}
		po, err := erpStore.CreatePurchaseOrder(body.VendorCode, body.MaterialCode, body.Qty, body.UnitPrice, user.Email)
		if err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
		}
		return c.Status(http.StatusCreated).JSON(po)
	})

	// 103: Warehouse Management (WM)
	api.Get("/wm", func(c *fiber.Ctx) error {
		return c.JSON(erpStore.GetWMData())
	})

	api.Post("/wm/movements", func(c *fiber.Ctx) error {
		user := c.Locals("user").(auth.UserContext)
		var body struct {
			MovementType  string  `json:"movement_type"`
			MaterialCode  string  `json:"material_code"`
			WarehouseFrom string  `json:"warehouse_from"`
			WarehouseTo   string  `json:"warehouse_to"`
			BatchNo       string  `json:"batch_no"`
			RefDoc        string  `json:"ref_doc"`
			Qty           float64 `json:"qty"`
		}
		if err := c.BodyParser(&body); err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": "payload mutasi gudang tidak valid"})
		}
		mv, err := erpStore.PostStockMovement(body.MovementType, body.MaterialCode, body.WarehouseFrom, body.WarehouseTo, body.BatchNo, body.RefDoc, body.Qty, user.Email)
		if err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
		}
		return c.Status(http.StatusCreated).JSON(mv)
	})

	// 104: Sales & Distribution (SD)
	api.Get("/sd", func(c *fiber.Ctx) error {
		return c.JSON(erpStore.GetSDData())
	})

	api.Post("/sd/sales-orders", func(c *fiber.Ctx) error {
		var body struct {
			CustomerCode string  `json:"customer_code"`
			MaterialCode string  `json:"material_code"`
			Qty          float64 `json:"qty"`
			UnitPrice    float64 `json:"unit_price"`
		}
		if err := c.BodyParser(&body); err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": "payload Sales Order tidak valid"})
		}
		so, err := erpStore.CreateSalesOrder(body.CustomerCode, body.MaterialCode, body.Qty, body.UnitPrice)
		if err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
		}
		return c.Status(http.StatusCreated).JSON(so)
	})

	api.Post("/sd/sales-orders/:soNo/bill", func(c *fiber.Ctx) error {
		user := c.Locals("user").(auth.UserContext)
		so, err := erpStore.BillSalesOrder(c.Params("soNo"), user.Email)
		if err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
		}
		return c.JSON(so)
	})

	// 105: PP
	api.Get("/pp", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{"work_orders": erpStore.GetPPData()})
	})
	api.Post("/pp/work-orders/:woNo/confirm", func(c *fiber.Ctx) error {
		var body struct {
			AddQty float64 `json:"add_qty"`
		}
		if err := c.BodyParser(&body); err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": "payload konfirmasi tidak valid"})
		}
		wo, err := erpStore.ConfirmWorkOrder(c.Params("woNo"), body.AddQty)
		if err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
		}
		return c.JSON(wo)
	})

	// 106: QM
	api.Get("/qm", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{"inspections": erpStore.GetQMData()})
	})
	api.Post("/qm/inspections/:inspNo/decide", func(c *fiber.Ctx) error {
		var body struct {
			Decision string `json:"decision"`
		}
		if err := c.BodyParser(&body); err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": "payload keputusan QM tidak valid"})
		}
		item, err := erpStore.DecideInspection(c.Params("inspNo"), body.Decision)
		if err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
		}
		return c.JSON(item)
	})

	// 107: PM
	api.Get("/pm", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{"tickets": erpStore.GetPMData()})
	})
	api.Post("/pm/tickets/:ticketNo/status", func(c *fiber.Ctx) error {
		var body struct {
			Status string `json:"status"`
		}
		if err := c.BodyParser(&body); err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": "payload status tiket tidak valid"})
		}
		item, err := erpStore.UpdateTicketStatus(c.Params("ticketNo"), body.Status)
		if err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
		}
		return c.JSON(item)
	})

	// 108: PS
	api.Get("/ps", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{"projects": erpStore.GetPSData()})
	})

	// 109: Financial Accounting (FI)
	api.Get("/fi", func(c *fiber.Ctx) error {
		return c.JSON(erpStore.GetFIData())
	})
	api.Post("/fi/journals", func(c *fiber.Ctx) error {
		user := c.Locals("user").(auth.UserContext)
		var body struct {
			Description string              `json:"description"`
			RefDoc      string              `json:"ref_doc"`
			Lines       []store.JournalLine `json:"lines"`
		}
		if err := c.BodyParser(&body); err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": "payload jurnal tidak valid"})
		}
		j, err := erpStore.PostManualJournal(body.Description, body.RefDoc, user.Email, body.Lines)
		if err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
		}
		return c.Status(http.StatusCreated).JSON(j)
	})

	// 110: Controlling (CO)
	api.Get("/co", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{"cost_centers": erpStore.GetCOData()})
	})

	// 111: HCM & Payroll
	api.Get("/hcm", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{"employees": erpStore.GetHCMData()})
	})
	api.Post("/hcm/payroll/run", func(c *fiber.Ctx) error {
		user := c.Locals("user").(auth.UserContext)
		var body struct {
			Period string `json:"period"`
		}
		_ = c.BodyParser(&body)
		j, err := erpStore.RunPayroll(body.Period, user.Email)
		if err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
		}
		return c.Status(http.StatusCreated).JSON(j)
	})

	// 112: Basis & Administration (RBAC & Terminal Audit Logs)
	api.Get("/basis/rbac", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{"roles": erpStore.GetRoleMatrix()})
	})
	api.Post("/basis/rbac/toggle", func(c *fiber.Ctx) error {
		user := c.Locals("user").(auth.UserContext)
		if !strings.EqualFold(user.Role, "SYSADMIN") {
			return c.Status(http.StatusForbidden).JSON(fiber.Map{"error": "hanya SYSADMIN yang dapat mengubah matriks RBAC"})
		}
		var body struct {
			Role    string `json:"role"`
			MenuID  string `json:"menu_id"`
			Enabled bool   `json:"enabled"`
		}
		if err := c.BodyParser(&body); err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": "payload RBAC tidak valid"})
		}
		row, err := erpStore.ToggleRoleMenuAccess(body.Role, body.MenuID, body.Enabled)
		if err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
		}
		return c.JSON(row)
	})

	api.Get("/basis/terminal-logs", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{"logs": erpStore.GetTerminalLogs(100)})
	})

	// WebSocket Core Terminal (/ws/terminal) with JWT + RBAC id_menu='11209' enforcement
	app.Use("/ws/terminal", func(c *fiber.Ctx) error {
		if !websocket.IsWebSocketUpgrade(c) {
			return fiber.ErrUpgradeRequired
		}
		token := auth.ExtractBearer(c.Get("Authorization"), c.Query("token"))
		user, err := auth.ValidateToken(token, cfg)
		if err != nil {
			return c.Status(http.StatusUnauthorized).JSON(fiber.Map{"error": "Autentikasi JWT wajib untuk /ws/terminal: " + err.Error()})
		}
		if !erpStore.HasMenuAccess(user.Role, "11209") {
			return c.Status(http.StatusForbidden).JSON(fiber.Map{"error": "Akses ditolak: role " + user.Role + " tidak memiliki otorisasi id_menu = 11209 (System Terminal CMD)"})
		}
		c.Locals("user", user)
		c.Locals("client_ip", c.IP())
		return c.Next()
	})
	app.Get("/ws/terminal", websocket.New(termMgr.HandleWS))

	return app
}
