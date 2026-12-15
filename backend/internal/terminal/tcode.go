package terminal

import (
	"fmt"
	"runtime"
	"sort"
	"strings"
	"time"

	"naracore/backend/internal/auth"
	"naracore/backend/internal/config"
)

type TCodeDef struct {
	Code        string `json:"code"`
	MenuID      string `json:"menu_id"`
	Module      string `json:"module"`
	Route       string `json:"route"`
	Description string `json:"description"`
}

var TCodeRegistry = map[string]TCodeDef{
	"EXEC01":   {Code: "EXEC01", MenuID: "10101", Module: "101 Executive", Route: "/fiorilaunchpad", Description: "Fiori Launchpad & KPI Overview"},
	"SBWP":     {Code: "SBWP", MenuID: "10102", Module: "101 Executive", Route: "/myinboxapproval", Description: "My Inbox Approval Center"},
	"MM01":     {Code: "MM01", MenuID: "10201", Module: "102 MM", Route: "/materialmaster", Description: "Material Master & Vendor"},
	"ME51N":    {Code: "ME51N", MenuID: "10204", Module: "102 MM", Route: "/purchaserequisition", Description: "Purchase Requisition"},
	"ME21N":    {Code: "ME21N", MenuID: "10207", Module: "102 MM", Route: "/purchaseorder", Description: "Create / Manage Purchase Order"},
	"MIGO":     {Code: "MIGO", MenuID: "10301", Module: "103 WM", Route: "/goodsreceipt", Description: "Goods Receipt / Issue Movement"},
	"MMBE":     {Code: "MMBE", MenuID: "10304", Module: "103 WM", Route: "/stockoverview", Description: "Stock Overview & Valuation"},
	"VA01":     {Code: "VA01", MenuID: "10404", Module: "104 SD", Route: "/salesorder", Description: "Create Sales Order & Credit Check"},
	"VL01N":    {Code: "VL01N", MenuID: "10406", Module: "104 SD", Route: "/outbounddelivery", Description: "Outbound Delivery & Billing"},
	"CO01":     {Code: "CO01", MenuID: "10507", Module: "105 PP", Route: "/productionorder", Description: "Production Order & BOM"},
	"QA32":     {Code: "QA32", MenuID: "10602", Module: "106 QM", Route: "/inspectionlot", Description: "Quality Inspection Lot & NCR"},
	"IW31":     {Code: "IW31", MenuID: "10705", Module: "107 PM", Route: "/maintenanceorder", Description: "Plant Maintenance Order"},
	"CJ20N":    {Code: "CJ20N", MenuID: "10801", Module: "108 PS", Route: "/projectbuilder", Description: "Project Builder & WBS RAB"},
	"FBL3N":    {Code: "FBL3N", MenuID: "10901", Module: "109 FI", Route: "/chartofaccounts", Description: "Chart of Accounts & GL Balances"},
	"FB50":     {Code: "FB50", MenuID: "10902", Module: "109 FI", Route: "/generalledger", Description: "General Ledger Journal Posting"},
	"KS01":     {Code: "KS01", MenuID: "11001", Module: "110 CO", Route: "/costcenter", Description: "Cost & Profit Center Controlling"},
	"PA30":     {Code: "PA30", MenuID: "11101", Module: "111 HCM", Route: "/organizationstaffing", Description: "Human Capital & Payroll Run"},
	"SU01":     {Code: "SU01", MenuID: "11201", Module: "112 Basis", Route: "/roleauthorization", Description: "Role Authorization Matrix (RBAC)"},
	"SM20":     {Code: "SM20", MenuID: "11208", Module: "112 Basis", Route: "/applicationlog", Description: "Application & Terminal Audit Logs"},
	"NARA_CMD": {Code: "NARA_CMD", MenuID: "11209", Module: "112 Basis", Route: "/basis/terminal", Description: "Naracore Core Terminal CMD"},
}

func ListTCodes() []TCodeDef {
	out := make([]TCodeDef, 0, len(TCodeRegistry))
	for _, v := range TCodeRegistry {
		out = append(out, v)
	}
	sort.Slice(out, func(i, j int) bool {
		if out[i].MenuID == out[j].MenuID {
			return out[i].Code < out[j].Code
		}
		return out[i].MenuID < out[j].MenuID
	})
	return out
}

type InterceptResult struct {
	Handled  bool
	Output   string
	Navigate *TCodeDef
	Clear    bool
}

func InterceptCommand(raw string, user auth.UserContext, cfg config.Config, startTime time.Time, activeSessions int) InterceptResult {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return InterceptResult{}
	}
	fields := strings.Fields(trimmed)
	cmd := strings.ToLower(fields[0])

	switch cmd {
	case "naracore", "erp-help", "help-erp":
		var sb strings.Builder
		sb.WriteString("\r\n\x1b[1;36mNaracore ERP Core Terminal (CLI v1.0)\x1b[0m\r\n")
		sb.WriteString("Perintah internal Naracore (dieksekusi sebelum OS shell):\r\n")
		sb.WriteString("  \x1b[1;32mnaracore\x1b[0m / \x1b[1;32merp-help\x1b[0m   Menampilkan panduan perintah CLI ERP\r\n")
		sb.WriteString("  \x1b[1;32mtcode <KODE>\x1b[0m          Validasi T-Code & navigasi ke modul (cth: tcode ME21N, tcode MIGO, tcode FB50)\r\n")
		sb.WriteString("  \x1b[1;32mtcode list\x1b[0m            Menampilkan seluruh daftar T-Code terdaftar\r\n")
		sb.WriteString("  \x1b[1;32msysinfo\x1b[0m               Status kesehatan layanan Golang Fiber & koneksi Supabase\r\n")
		sb.WriteString("  \x1b[1;32mwhoami\x1b[0m                Identitas email, role RBAC, dan cabang sesi aktif\r\n")
		sb.WriteString("  \x1b[1;32mclear\x1b[0m                 Bersihkan layar terminal\r\n")
		sb.WriteString("Perintah lainnya diteruskan langsung ke shell OS host.\r\n")
		return InterceptResult{Handled: true, Output: sb.String()}

	case "tcode":
		if len(fields) < 2 {
			return InterceptResult{
				Handled: true,
				Output:  "\r\n\x1b[33mPenggunaan:\x1b[0m tcode <KODE> (contoh: tcode ME21N, tcode MIGO, tcode FB50) atau 'tcode list'\r\n",
			}
		}
		arg := strings.ToUpper(fields[1])
		if arg == "LIST" {
			var sb strings.Builder
			sb.WriteString("\r\n\x1b[1;36mDaftar T-Code Naracore ERP:\x1b[0m\r\n")
			for _, tc := range ListTCodes() {
				sb.WriteString(fmt.Sprintf("  \x1b[1;32m%-10s\x1b[0m %-15s -> %-18s (%s)\r\n", tc.Code, tc.Module, tc.Route, tc.Description))
			}
			return InterceptResult{Handled: true, Output: sb.String()}
		}
		def, ok := TCodeRegistry[arg]
		if !ok {
			return InterceptResult{
				Handled: true,
				Output:  fmt.Sprintf("\r\n\x1b[31m[T-CODE INVALID]\x1b[0m Kode transaksi '%s' tidak terdaftar. Ketik 'tcode list' untuk melihat daftar.\r\n", arg),
			}
		}
		return InterceptResult{
			Handled:  true,
			Navigate: &def,
			Output:   fmt.Sprintf("\r\n\x1b[1;32m[T-CODE OK]\x1b[0m %s (%s) -> mengarahkan ke route %s...\r\n", def.Code, def.Description, def.Route),
		}

	case "sysinfo":
		dbStatus := "Local ACID In-Memory Store (DEV_MODE)"
		if cfg.HasSupabase() {
			dbStatus = fmt.Sprintf("Supabase Connected (%s)", cfg.SupabaseURL)
		}
		uptime := time.Since(startTime).Round(time.Second)
		out := fmt.Sprintf(
			"\r\n\x1b[1;36mNaracore Core System Info\x1b[0m\r\n"+
				"  Service Engine : Golang Fiber v2 (%s)\r\n"+
				"  Host Platform  : %s/%s (%d CPU cores)\r\n"+
				"  Database Mode  : %s\r\n"+
				"  Active WS Shell: %d session(s)\r\n"+
				"  Idle Timeout   : 15m0s\r\n"+
				"  Server Uptime  : %s\r\n",
			runtime.Version(), runtime.GOOS, runtime.GOARCH, runtime.NumCPU(), dbStatus, activeSessions, uptime.String(),
		)
		return InterceptResult{Handled: true, Output: out}

	case "whoami":
		out := fmt.Sprintf(
			"\r\n\x1b[1;36mActive Naracore Session Identity\x1b[0m\r\n"+
				"  Email      : %s\r\n"+
				"  Nama       : %s\r\n"+
				"  Role RBAC  : %s\r\n"+
				"  Departemen : %s\r\n"+
				"  Cabang     : %s\r\n"+
				"  Auth Mode  : %s\r\n"+
				"  Terminal   : Authorized (id_menu = 11209)\r\n",
			user.Email, user.FullName, user.Role, user.Department, user.BranchCode, user.AuthMode,
		)
		return InterceptResult{Handled: true, Output: out}

	case "clear", "cls":
		return InterceptResult{Handled: true, Clear: true}
	}

	return InterceptResult{Handled: false}
}
