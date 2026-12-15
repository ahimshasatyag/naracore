package store

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"math"
	"net/http"
	"sort"
	"strings"
	"sync"
	"time"

	"naracore/backend/internal/config"

	"github.com/google/uuid"
)

type ERPStore struct {
	mu           sync.RWMutex
	cfg          config.Config
	menus        []MenuItem
	roles        map[string]RoleMatrixRow
	roleMenus    map[string]map[string]bool
	terminalLogs []TerminalLog
	approvals    []ApprovalItem
	vendors      []Vendor
	materials    []Material
	pos          []PurchaseOrder
	movements    []StockMovement
	customers    []Customer
	salesOrders  []SalesOrder
	workOrders   []WorkOrder
	inspections  []QualityInspection
	maintTickets []MaintenanceTicket
	projects     []Project
	coa          []COAAccount
	journals     []JournalEntry
	costCenters  []CostCenter
	employees    []Employee
	docSeq       int
}

func New(cfg config.Config) *ERPStore {
	s := &ERPStore{
		cfg:       cfg,
		roles:     make(map[string]RoleMatrixRow),
		roleMenus: make(map[string]map[string]bool),
		docSeq:    100,
	}
	s.seed()
	return s
}

func (s *ERPStore) seed() {
	now := time.Now()

	// Exact m_menu hierarchy (PRD Section 5.1 & 7.1)
	s.menus = []MenuItem{
		{IDMenu: "101", NMMenu: "Executive Dashboard", IDParent: "0", NoUrut: 1, NMFolder: "#", NMIcon: "fa-gauge-high"},
		{IDMenu: "102", NMMenu: "Materials Management (MM)", IDParent: "0", NoUrut: 2, NMFolder: "#", NMIcon: "fa-boxes-packing"},
		{IDMenu: "103", NMMenu: "Warehouse Management (WM)", IDParent: "0", NoUrut: 3, NMFolder: "#", NMIcon: "fa-warehouse"},
		{IDMenu: "104", NMMenu: "Sales & Distribution (SD)", IDParent: "0", NoUrut: 4, NMFolder: "#", NMIcon: "fa-truck-fast"},
		{IDMenu: "105", NMMenu: "Production Planning (PP)", IDParent: "0", NoUrut: 5, NMFolder: "#", NMIcon: "fa-industry"},
		{IDMenu: "106", NMMenu: "Quality Management (QM)", IDParent: "0", NoUrut: 6, NMFolder: "#", NMIcon: "fa-clipboard-check"},
		{IDMenu: "107", NMMenu: "Plant Maintenance (PM/CS)", IDParent: "0", NoUrut: 7, NMFolder: "#", NMIcon: "fa-screwdriver-wrench"},
		{IDMenu: "108", NMMenu: "Project System (PS)", IDParent: "0", NoUrut: 8, NMFolder: "#", NMIcon: "fa-diagram-project"},
		{IDMenu: "109", NMMenu: "Financial Accounting (FI)", IDParent: "0", NoUrut: 9, NMFolder: "#", NMIcon: "fa-landmark"},
		{IDMenu: "110", NMMenu: "Controlling & Treasury (CO)", IDParent: "0", NoUrut: 10, NMFolder: "#", NMIcon: "fa-chart-pie"},
		{IDMenu: "111", NMMenu: "Human Capital (HCM)", IDParent: "0", NoUrut: 11, NMFolder: "#", NMIcon: "fa-users-gear"},
		{IDMenu: "112", NMMenu: "Basis & Administration", IDParent: "0", NoUrut: 12, NMFolder: "#", NMIcon: "fa-terminal"},

		{IDMenu: "10101", NMMenu: "KPI Overview & Alerts", IDParent: "101", NoUrut: 1, NMFolder: "/dashboard", TCode: "EXEC01"},
		{IDMenu: "10102", NMMenu: "My Inbox Approval Center", IDParent: "101", NoUrut: 2, NMFolder: "/dashboard/approvals", TCode: "SBWP"},

		{IDMenu: "10201", NMMenu: "Master Material & Vendor", IDParent: "102", NoUrut: 1, NMFolder: "/mm", TCode: "MM01"},
		{IDMenu: "10202", NMMenu: "Purchase Orders & 3-Way Match", IDParent: "102", NoUrut: 2, NMFolder: "/mm/po", TCode: "ME21N"},

		{IDMenu: "10301", NMMenu: "Goods Movement (GR / GI)", IDParent: "103", NoUrut: 1, NMFolder: "/wm", TCode: "MIGO"},
		{IDMenu: "10302", NMMenu: "Stock Valuation & Batch", IDParent: "103", NoUrut: 2, NMFolder: "/wm/stock", TCode: "MMBE"},

		{IDMenu: "10401", NMMenu: "Sales Orders & Credit Check", IDParent: "104", NoUrut: 1, NMFolder: "/sd", TCode: "VA01"},
		{IDMenu: "10402", NMMenu: "Outbound Delivery & Billing", IDParent: "104", NoUrut: 2, NMFolder: "/sd/billing", TCode: "VL01N"},

		{IDMenu: "10501", NMMenu: "BOM, Routing & Work Orders", IDParent: "105", NoUrut: 1, NMFolder: "/pp", TCode: "CO01"},
		{IDMenu: "10601", NMMenu: "Inspection Lots & NCR", IDParent: "106", NoUrut: 1, NMFolder: "/qm", TCode: "QA32"},
		{IDMenu: "10701", NMMenu: "Equipment & Service Tickets", IDParent: "107", NoUrut: 1, NMFolder: "/pm", TCode: "IW31"},
		{IDMenu: "10801", NMMenu: "Project Builder & WBS RAB", IDParent: "108", NoUrut: 1, NMFolder: "/ps", TCode: "CJ20N"},

		{IDMenu: "10901", NMMenu: "General Ledger & Journal", IDParent: "109", NoUrut: 1, NMFolder: "/fi", TCode: "FB50"},
		{IDMenu: "10902", NMMenu: "Chart of Accounts (COA)", IDParent: "109", NoUrut: 2, NMFolder: "/fi/coa", TCode: "FBL3N"},

		{IDMenu: "11001", NMMenu: "Cost & Profit Centers", IDParent: "110", NoUrut: 1, NMFolder: "/co", TCode: "KS01"},
		{IDMenu: "11101", NMMenu: "Employees & Payroll Run", IDParent: "111", NoUrut: 1, NMFolder: "/hcm", TCode: "PA30"},

		{IDMenu: "11201", NMMenu: "User & Role Matrix (RBAC)", IDParent: "112", NoUrut: 1, NMFolder: "/basis/rbac", TCode: "SU01"},
		{IDMenu: "11202", NMMenu: "Terminal Audit Logs", IDParent: "112", NoUrut: 2, NMFolder: "/basis/audit", TCode: "SM20"},
		{IDMenu: "11209", NMMenu: "System Terminal CMD", IDParent: "112", NoUrut: 9, NMFolder: "/basis/terminal", TCode: "NARA_CMD"},
	}

	// RBAC setup
	allMenuIDs := make([]string, 0, len(s.menus))
	for _, m := range s.menus {
		allMenuIDs = append(allMenuIDs, m.IDMenu)
	}

	s.setRole("SYSADMIN", "System Administrator / IT Basis", "Akses penuh seluruh modul ERP, matriks RBAC, dan Naracore Core Terminal (11209).", allMenuIDs)
	s.setRole("DIRECTOR", "Direksi / C-Level", "Ringkasan KPI eksekutif, pusat persetujuan lintas modul, proyek, dan laporan keuangan.", []string{
		"101", "10101", "10102", "108", "10801", "109", "10901", "10902", "110", "11001",
	})
	s.setRole("OPS_STAFF", "Staf Operasional", "Transaksi harian Pengadaan (MM), Gudang (WM), Penjualan (SD), Produksi (PP), QM, dan PM.", []string{
		"101", "10101", "102", "10201", "10202", "103", "10301", "10302", "104", "10401", "10402", "105", "10501", "106", "10601", "107", "10701",
	})
	s.setRole("FINANCE", "Finance, Accounting & Tax", "Buku Besar (FI), Kontrol Biaya (CO), Jurnal Penggajian (HCM), dan persetujuan keuangan.", []string{
		"101", "10101", "10102", "109", "10901", "10902", "110", "11001", "111", "11101",
	})

	// Seed COA
	s.coa = []COAAccount{
		{AccountCode: "110100", AccountName: "Kas & Bank Operasional (IDR)", AccountType: "ASSET", NormalSide: "DEBIT", Balance: 4850000000},
		{AccountCode: "112000", AccountName: "Piutang Usaha (AR)", AccountType: "ASSET", NormalSide: "DEBIT", Balance: 1620000000},
		{AccountCode: "114000", AccountName: "Persediaan Bahan & Barang Jadi", AccountType: "ASSET", NormalSide: "DEBIT", Balance: 2940000000},
		{AccountCode: "121000", AccountName: "Aset Tetap Mesin & Pabrik", AccountType: "ASSET", NormalSide: "DEBIT", Balance: 8400000000},
		{AccountCode: "210100", AccountName: "Hutang Usaha (AP) / GR-IR", AccountType: "LIABILITY", NormalSide: "CREDIT", Balance: 1380000000},
		{AccountCode: "212000", AccountName: "Hutang Pajak PPh 21 & BPJS", AccountType: "LIABILITY", NormalSide: "CREDIT", Balance: 195000000},
		{AccountCode: "310000", AccountName: "Modal Disetor Korporasi", AccountType: "EQUITY", NormalSide: "CREDIT", Balance: 12500000000},
		{AccountCode: "410100", AccountName: "Pendapatan Penjualan Domestik", AccountType: "REVENUE", NormalSide: "CREDIT", Balance: 5210000000},
		{AccountCode: "510100", AccountName: "Harga Pokok Penjualan (COGS)", AccountType: "EXPENSE", NormalSide: "DEBIT", Balance: 2480000000},
		{AccountCode: "610100", AccountName: "Beban Gaji & Tunjangan Karyawan", AccountType: "EXPENSE", NormalSide: "DEBIT", Balance: 890000000},
		{AccountCode: "620100", AccountName: "Beban Pemeliharaan & Operasional", AccountType: "EXPENSE", NormalSide: "DEBIT", Balance: 345000000},
	}

	// Seed Vendors
	s.vendors = []Vendor{
		{VendorCode: "VND-001", VendorName: "PT Krakatau Baja Industri", Category: "Raw Material", City: "Cilegon", PaymentTerm: "NET 30", Rating: 4.8, IsActive: true},
		{VendorCode: "VND-002", VendorName: "PT Sinar Komponen Presisi", Category: "Mechanical Parts", City: "Bekasi", PaymentTerm: "NET 45", Rating: 4.6, IsActive: true},
		{VendorCode: "VND-003", VendorName: "CV Nusantara Kemas Logistik", Category: "Packaging", City: "Surabaya", PaymentTerm: "NET 14", Rating: 4.4, IsActive: true},
	}

	// Seed Materials
	s.materials = []Material{
		{MaterialCode: "MAT-STL-01", MaterialName: "Plat Baja Cold Rolled 2.0mm", UOM: "SHEET", Warehouse: "WH-JKT-01", StockQty: 420, ReorderPoint: 150, UnitCost: 485000, ValuationMethod: "AVERAGE", BatchManaged: true},
		{MaterialCode: "MAT-MTR-04", MaterialName: "Motor Induksi 3-Phase 7.5kW", UOM: "UNIT", Warehouse: "WH-SBY-02", StockQty: 9, ReorderPoint: 15, UnitCost: 6250000, ValuationMethod: "FIFO", BatchManaged: true},
		{MaterialCode: "MAT-PLC-02", MaterialName: "Modul Kontrol PLC Industrial", UOM: "UNIT", Warehouse: "WH-JKT-01", StockQty: 18, ReorderPoint: 20, UnitCost: 4100000, ValuationMethod: "FIFO", BatchManaged: true},
		{MaterialCode: "FG-PNL-100", MaterialName: "Panel Distribusi MDP 400A", UOM: "UNIT", Warehouse: "WH-FG-01", StockQty: 26, ReorderPoint: 10, UnitCost: 18500000, ValuationMethod: "AVERAGE", BatchManaged: true},
	}

	// Seed Purchase Orders
	s.pos = []PurchaseOrder{
		{PONo: "PO-2026-0041", VendorCode: "VND-001", VendorName: "PT Krakatau Baja Industri", MaterialCode: "MAT-STL-01", MaterialName: "Plat Baja Cold Rolled 2.0mm", Qty: 200, UnitPrice: 485000, TotalAmount: 97000000, Status: "APPROVED", CreatedBy: "ops.supply@naracore.local", CreatedAt: now.Add(-48 * time.Hour)},
		{PONo: "PO-2026-0042", VendorCode: "VND-002", VendorName: "PT Sinar Komponen Presisi", MaterialCode: "MAT-MTR-04", MaterialName: "Motor Induksi 3-Phase 7.5kW", Qty: 25, UnitPrice: 6250000, TotalAmount: 156250000, Status: "OPEN", CreatedBy: "ops.supply@naracore.local", CreatedAt: now.Add(-12 * time.Hour)},
	}

	// Seed Stock Movements
	s.movements = []StockMovement{
		{DocNo: "GR-2026-0118", MovementType: "GR", MaterialCode: "MAT-STL-01", MaterialName: "Plat Baja Cold Rolled 2.0mm", WarehouseFrom: "VENDOR", WarehouseTo: "WH-JKT-01", BatchNo: "BCH-2026-12A", Qty: 100, UnitCost: 485000, TotalValue: 48500000, RefDoc: "PO-2026-0039", JournalNo: "JV-2026-0081", PostedBy: "ops.supply@naracore.local", PostedAt: now.Add(-36 * time.Hour)},
	}

	// Seed Customers
	s.customers = []Customer{
		{CustomerCode: "CST-001", CustomerName: "PT Daya Infrastruktur Nusantara", Segment: "EPC Corporate", CreditLimit: 1200000000, ARBalance: 890000000, City: "Jakarta"},
		{CustomerCode: "CST-002", CustomerName: "PT Pelabuhan Timur Logistik", Segment: "Port & Maritime", CreditLimit: 800000000, ARBalance: 730000000, City: "Surabaya"},
		{CustomerCode: "CST-003", CustomerName: "PT Agro Manufaktur Sentosa", Segment: "Manufacturing", CreditLimit: 650000000, ARBalance: 210000000, City: "Semarang"},
	}

	// Seed Sales Orders
	s.salesOrders = []SalesOrder{
		{SONo: "SO-2026-0210", CustomerCode: "CST-001", CustomerName: "PT Daya Infrastruktur Nusantara", MaterialCode: "FG-PNL-100", MaterialName: "Panel Distribusi MDP 400A", Qty: 8, UnitPrice: 24500000, TotalAmount: 196000000, Status: "CONFIRMED", CreatedAt: now.Add(-20 * time.Hour)},
		{SONo: "SO-2026-0211", CustomerCode: "CST-003", CustomerName: "PT Agro Manufaktur Sentosa", MaterialCode: "FG-PNL-100", MaterialName: "Panel Distribusi MDP 400A", Qty: 5, UnitPrice: 24500000, TotalAmount: 122500000, Status: "BILLED", JournalNo: "JV-2026-0082", CreatedAt: now.Add(-60 * time.Hour)},
	}

	// Seed Approvals
	s.approvals = []ApprovalItem{
		{IDApproval: uuid.NewString(), DocNo: "PO-2026-0042", ModuleCode: "102", DocType: "Purchase Order Release", Title: "Pengadaan 25 Unit Motor Induksi 3-Phase 7.5kW", Requester: "Budi Santoso", Amount: 156250000, Currency: "IDR", ApprovalLevel: 2, Status: "PENDING", CreatedAt: now.Add(-12 * time.Hour)},
		{IDApproval: uuid.NewString(), DocNo: "RAB-2026-009", ModuleCode: "108", DocType: "Project Budget Revision", Title: "Revisi RAB Instalasi Panel Gardu Induk Cikarang", Requester: "Hendra Wijaya", Amount: 420000000, Currency: "IDR", ApprovalLevel: 3, Status: "PENDING", CreatedAt: now.Add(-6 * time.Hour)},
		{IDApproval: uuid.NewString(), DocNo: "PAY-2026-12", ModuleCode: "111", DocType: "Payroll Disbursement", Title: "Persetujuan Rilis Gaji & PPh 21 Periode Desember 2026", Requester: "Siti Rahmawati", Amount: 642500000, Currency: "IDR", ApprovalLevel: 2, Status: "PENDING", CreatedAt: now.Add(-3 * time.Hour)},
	}

	// Seed PP Work Orders
	s.workOrders = []WorkOrder{
		{WONo: "WO-2026-0301", ProductName: "Panel Distribusi MDP 400A", WorkCenter: "WC-ASSY-01 (Cikarang)", PlannedQty: 20, CompletedQty: 14, EstCOGM: 370000000, Status: "IN_PROGRESS", DueDate: "2026-12-22"},
		{WONo: "WO-2026-0302", ProductName: "Sub-Assembly Busbar Tembaga 800A", WorkCenter: "WC-FAB-02 (Surabaya)", PlannedQty: 50, CompletedQty: 50, EstCOGM: 145000000, Status: "COMPLETED", DueDate: "2026-12-12"},
	}

	// Seed QM Inspections
	s.inspections = []QualityInspection{
		{InspNo: "QM-2026-0071", Stage: "IQC", RefDoc: "GR-2026-0118", MaterialName: "Plat Baja Cold Rolled 2.0mm", SampleSize: 20, DefectCount: 0, Decision: "RELEASED", InspectedAt: now.Add(-34 * time.Hour)},
		{InspNo: "QM-2026-0072", Stage: "OQC", RefDoc: "WO-2026-0301", MaterialName: "Panel Distribusi MDP 400A", SampleSize: 10, DefectCount: 1, Decision: "PENDING", InspectedAt: now.Add(-4 * time.Hour)},
	}

	// Seed PM Maintenance Tickets
	s.maintTickets = []MaintenanceTicket{
		{TicketNo: "PM-2026-0144", EquipmentID: "EQ-CNC-004", EquipmentName: "Mesin CNC Turret Punch Amada", Location: "Plant Cikarang Line B", MaintType: "PREVENTIVE", Technician: "Agus Kurniawan", Status: "IN_PROGRESS", ScheduledDate: "2026-12-15"},
		{TicketNo: "PM-2026-0145", EquipmentID: "EQ-GEN-002", EquipmentName: "Genset Cummins 500 kVA", Location: "Plant Surabaya Utility", MaintType: "CORRECTIVE", Technician: "Dedi Mulyadi", Status: "OPEN", ScheduledDate: "2026-12-16"},
	}

	// Seed PS Projects
	s.projects = []Project{
		{ProjectCode: "PRJ-2026-CKR", ProjectName: "Modernisasi Panel Gardu Induk Cikarang", WBSRoot: "WBS-CKR-00", BudgetRAB: 2850000000, ActualCost: 1940000000, BilledAmount: 2100000000, ProgressPct: 72, Status: "ACTIVE"},
		{ProjectCode: "PRJ-2026-SBY", ProjectName: "Otomasi Sistem Conveyor Pelabuhan Timur", WBSRoot: "WBS-SBY-00", BudgetRAB: 1650000000, ActualCost: 620000000, BilledAmount: 550000000, ProgressPct: 38, Status: "ACTIVE"},
	}

	// Seed Cost Centers
	s.costCenters = []CostCenter{
		{CCCode: "CC-1000", CCName: "Manufaktur & Produksi Cikarang", ProfitCenter: "PC-MFG", AnnualBudget: 4200000000, ActualSpend: 3580000000},
		{CCCode: "CC-2000", CCName: "Distribusi & Logistik Nasional", ProfitCenter: "PC-LOG", AnnualBudget: 2400000000, ActualSpend: 1910000000},
		{CCCode: "CC-3000", CCName: "IT Basis, Infrastruktur & ERP", ProfitCenter: "PC-CORP", AnnualBudget: 1150000000, ActualSpend: 840000000},
	}

	// Seed Employees
	s.employees = []Employee{
		{EmpID: "EMP-001", FullName: "Ahimsha Satya Graha", Department: "IT Basis & Infrastructure", Position: "Lead Basis Administrator", ShiftGroup: "OFFICE-HQ", BaseSalary: 24500000, AttendancePct: 100.0, Status: "ACTIVE"},
		{EmpID: "EMP-002", FullName: "Budi Santoso", Department: "Procurement & Warehouse", Position: "Supply Chain Supervisor", ShiftGroup: "SHIFT-A", BaseSalary: 16800000, AttendancePct: 98.5, Status: "ACTIVE"},
		{EmpID: "EMP-003", FullName: "Siti Rahmawati", Department: "Finance, Accounting & Tax", Position: "Senior GL Accountant", ShiftGroup: "OFFICE-HQ", BaseSalary: 19200000, AttendancePct: 100.0, Status: "ACTIVE"},
		{EmpID: "EMP-004", FullName: "Agus Kurniawan", Department: "Plant Maintenance", Position: "Field Maintenance Engineer", ShiftGroup: "SHIFT-B", BaseSalary: 14500000, AttendancePct: 96.2, Status: "ACTIVE"},
	}

	// Seed Journals
	s.journals = []JournalEntry{
		{
			JournalNo:    "JV-2026-0082",
			PostingDate:  "2026-12-12",
			SourceModule: "SD",
			RefDoc:       "SO-2026-0211",
			Description:  "Auto-Journal Billing SO-2026-0211 (PT Agro Manufaktur Sentosa)",
			PostedBy:     "system.autojournal@naracore.local",
			TotalDebit:   122500000,
			TotalCredit:  122500000,
			Lines: []JournalLine{
				{AccountCode: "112000", AccountName: "Piutang Usaha (AR)", Debit: 122500000, Credit: 0, CostCenter: "CC-2000"},
				{AccountCode: "410100", AccountName: "Pendapatan Penjualan Domestik", Debit: 0, Credit: 122500000, CostCenter: "CC-2000"},
			},
			CreatedAt: now.Add(-60 * time.Hour),
		},
		{
			JournalNo:    "JV-2026-0081",
			PostingDate:  "2026-12-13",
			SourceModule: "WM",
			RefDoc:       "GR-2026-0118",
			Description:  "Auto-Journal Goods Receipt PO-2026-0039 (Plat Baja Cold Rolled)",
			PostedBy:     "ops.supply@naracore.local",
			TotalDebit:   48500000,
			TotalCredit:  48500000,
			Lines: []JournalLine{
				{AccountCode: "114000", AccountName: "Persediaan Bahan & Barang Jadi", Debit: 48500000, Credit: 0, CostCenter: "CC-1000"},
				{AccountCode: "210100", AccountName: "Hutang Usaha (AP) / GR-IR", Debit: 0, Credit: 48500000, CostCenter: "CC-1000"},
			},
			CreatedAt: now.Add(-36 * time.Hour),
		},
	}

	// Seed initial terminal log
	s.terminalLogs = []TerminalLog{
		{
			IDLog:       uuid.NewString(),
			UserID:      "00000000-0000-4000-8000-000000000001",
			UserEmail:   "basis.admin@naracore.local",
			SessionID:   "seed-session-001",
			CommandText: "sysinfo",
			ClientIP:    "127.0.0.1",
			ExecutedAt:  now.Add(-2 * time.Hour),
		},
	}
}

func (s *ERPStore) setRole(id, name, desc string, menuIDs []string) {
	allowed := make(map[string]bool, len(menuIDs))
	for _, m := range menuIDs {
		allowed[m] = true
	}
	s.roleMenus[id] = allowed
	s.roles[id] = RoleMatrixRow{
		IDRole:      id,
		NMRole:      name,
		Description: desc,
		MenuIDs:     menuIDs,
		HasTerminal: allowed["11209"],
	}
}

func (s *ERPStore) HasMenuAccess(role, menuID string) bool {
	s.mu.RLock()
	defer s.mu.RUnlock()
	roleKey := strings.ToUpper(role)
	if roleKey == "SYSADMIN" {
		return true
	}
	perms, ok := s.roleMenus[roleKey]
	if !ok {
		return false
	}
	if perms[menuID] {
		return true
	}
	// Support dynamic sub-menus fetched from Supabase public.m_menu by parent prefix (except 11209 Terminal CMD which requires explicit grant)
	if menuID == "11209" {
		return false
	}
	if len(menuID) >= 3 && perms[menuID[:3]] {
		// DIRECTOR & OPS_STAFF/FINANCE fine-grained check for 101 submenus
		if menuID[:3] == "101" && roleKey == "OPS_STAFF" && menuID == "10102" {
			return false
		}
		return true
	}
	return false
}

func (s *ERPStore) fetchMenusFromSupabase() ([]MenuItem, error) {
	if !s.cfg.HasSupabase() {
		return nil, errors.New("supabase not configured")
	}
	apiKey := s.cfg.SupabaseServiceRoleKey
	if apiKey == "" {
		apiKey = s.cfg.SupabaseAnonKey
	}
	endpoint := s.cfg.SupabaseURL + "/rest/v1/m_menu?select=id_menu,nm_menu,id_parent,no_urut,nm_folder,nm_icon&order=id_parent.asc,no_urut.asc"
	req, err := http.NewRequest(http.MethodGet, endpoint, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("apikey", apiKey)
	req.Header.Set("Authorization", "Bearer "+apiKey)
	req.Header.Set("User-Agent", "naracore-erp-backend/1.0")

	client := &http.Client{Timeout: 6 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("supabase m_menu status %d", resp.StatusCode)
	}

	var rows []MenuItem
	if err := json.NewDecoder(resp.Body).Decode(&rows); err != nil {
		return nil, err
	}
	if len(rows) == 0 {
		return nil, errors.New("empty m_menu table in supabase")
	}

	// Normalize folder slugs into routes and attach T-Code hints where applicable
	tcodeByMenu := map[string]string{
		"10101": "EXEC01",
		"10102": "SBWP",
		"10201": "MM01",
		"10204": "ME51N",
		"10207": "ME21N",
		"10301": "MIGO",
		"10304": "MMBE",
		"10404": "VA01",
		"10406": "VL01N",
		"10507": "CO01",
		"10602": "QA32",
		"10705": "IW31",
		"10801": "CJ20N",
		"10901": "FBL3N",
		"10902": "FB50",
		"10903": "FB50",
		"11001": "KS01",
		"11101": "PA30",
		"11201": "SU01",
		"11208": "SM20",
		"11209": "NARA_CMD",
	}

	for i := range rows {
		if strings.TrimSpace(rows[i].IDParent) == "" {
			rows[i].IDParent = "0"
		}
		folder := strings.TrimSpace(rows[i].NMFolder)
		if rows[i].IDParent != "0" && folder != "" && folder != "#" && !strings.HasPrefix(folder, "/") {
			rows[i].NMFolder = "/" + folder
		}
		if tc, ok := tcodeByMenu[rows[i].IDMenu]; ok {
			rows[i].TCode = tc
		}
	}
	return rows, nil
}

func (s *ERPStore) GetMenusForRole(role string) []MenuItem {
	sourceMenus, err := s.fetchMenusFromSupabase()
	if err != nil {
		s.mu.RLock()
		sourceMenus = append([]MenuItem(nil), s.menus...)
		s.mu.RUnlock()
	}

	childrenByParent := make(map[string][]MenuItem)
	var roots []MenuItem

	for _, m := range sourceMenus {
		if !s.HasMenuAccess(role, m.IDMenu) {
			continue
		}
		if m.IDParent == "0" || m.IDParent == "" {
			roots = append(roots, m)
		} else {
			childrenByParent[m.IDParent] = append(childrenByParent[m.IDParent], m)
		}
	}

	sort.Slice(roots, func(i, j int) bool { return roots[i].NoUrut < roots[j].NoUrut })
	for i := range roots {
		kids := childrenByParent[roots[i].IDMenu]
		sort.Slice(kids, func(a, b int) bool { return kids[a].NoUrut < kids[b].NoUrut })
		roots[i].Children = kids
	}
	return roots
}

func (s *ERPStore) GetRoleMatrix() []RoleMatrixRow {
	s.mu.RLock()
	defer s.mu.RUnlock()
	out := make([]RoleMatrixRow, 0, len(s.roles))
	for _, k := range []string{"SYSADMIN", "DIRECTOR", "OPS_STAFF", "FINANCE"} {
		if row, ok := s.roles[k]; ok {
			out = append(out, row)
		}
	}
	return out
}

func (s *ERPStore) ToggleRoleMenuAccess(role, menuID string, enabled bool) (RoleMatrixRow, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	roleKey := strings.ToUpper(role)
	row, ok := s.roles[roleKey]
	if !ok {
		return RoleMatrixRow{}, fmt.Errorf("role %s tidak ditemukan", role)
	}
	if roleKey == "SYSADMIN" && menuID == "11209" && !enabled {
		return RoleMatrixRow{}, errors.New("SYSADMIN harus mempertahankan akses System Terminal CMD (11209)")
	}
	perms := s.roleMenus[roleKey]
	if enabled {
		perms[menuID] = true
	} else {
		delete(perms, menuID)
	}
	ids := make([]string, 0, len(perms))
	for id := range perms {
		ids = append(ids, id)
	}
	sort.Strings(ids)
	row.MenuIDs = ids
	row.HasTerminal = perms["11209"]
	s.roles[roleKey] = row
	return row, nil
}

// RecordTerminalLog records asynchronously into memory and optionally forwards to Supabase t_terminal_logs.
func (s *ERPStore) RecordTerminalLog(userID, email, sessionID, cmdText, clientIP string) {
	cmdText = strings.TrimSpace(cmdText)
	if cmdText == "" {
		return
	}
	entry := TerminalLog{
		IDLog:       uuid.NewString(),
		UserID:      userID,
		UserEmail:   email,
		SessionID:   sessionID,
		CommandText: cmdText,
		ClientIP:    clientIP,
		ExecutedAt:  time.Now(),
	}
	s.mu.Lock()
	s.terminalLogs = append([]TerminalLog{entry}, s.terminalLogs...)
	if len(s.terminalLogs) > 500 {
		s.terminalLogs = s.terminalLogs[:500]
	}
	s.mu.Unlock()

	if s.cfg.SupabaseURL != "" && s.cfg.SupabaseServiceRoleKey != "" {
		go s.pushTerminalLogToSupabase(entry)
	}
}

func (s *ERPStore) pushTerminalLogToSupabase(entry TerminalLog) {
	body, err := json.Marshal(entry)
	if err != nil {
		return
	}
	req, err := http.NewRequest(http.MethodPost, s.cfg.SupabaseURL+"/rest/v1/t_terminal_logs", bytes.NewReader(body))
	if err != nil {
		return
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("apikey", s.cfg.SupabaseServiceRoleKey)
	req.Header.Set("Authorization", "Bearer "+s.cfg.SupabaseServiceRoleKey)
	req.Header.Set("Prefer", "return=minimal")
	client := &http.Client{Timeout: 4 * time.Second}
	resp, err := client.Do(req)
	if err == nil {
		resp.Body.Close()
	}
}

func (s *ERPStore) GetTerminalLogs(limit int) []TerminalLog {
	s.mu.RLock()
	defer s.mu.RUnlock()
	if limit <= 0 || limit > len(s.terminalLogs) {
		limit = len(s.terminalLogs)
	}
	out := make([]TerminalLog, limit)
	copy(out, s.terminalLogs[:limit])
	return out
}

func (s *ERPStore) GetDashboardSummary() DashboardSummary {
	s.mu.RLock()
	defer s.mu.RUnlock()

	var cash, ar, inv, rev float64
	for _, a := range s.coa {
		switch a.AccountCode {
		case "110100":
			cash = a.Balance
		case "112000":
			ar = a.Balance
		case "114000":
			inv = a.Balance
		case "410100":
			rev = a.Balance
		}
	}

	pending := 0
	for _, ap := range s.approvals {
		if ap.Status == "PENDING" {
			pending++
		}
	}

	var lowStock []Material
	for _, m := range s.materials {
		if m.StockQty <= m.ReorderPoint {
			lowStock = append(lowStock, m)
		}
	}

	var creditAlerts []Customer
	for _, c := range s.customers {
		if c.CreditLimit > 0 && (c.ARBalance/c.CreditLimit) >= 0.80 {
			creditAlerts = append(creditAlerts, c)
		}
	}

	openWOs := 0
	for _, wo := range s.workOrders {
		if wo.Status != "COMPLETED" {
			openWOs++
		}
	}

	recentJ := s.journals
	if len(recentJ) > 6 {
		recentJ = recentJ[:6]
	}

	return DashboardSummary{
		CashBalance:        cash,
		ARBalance:          ar,
		InventoryValue:     inv,
		MonthlyRevenue:     rev,
		PendingApprovals:   pending,
		LowStockCount:      len(lowStock),
		CreditWarningCount: len(creditAlerts),
		OpenWorkOrders:     openWOs,
		Approvals:          append([]ApprovalItem(nil), s.approvals...),
		LowStockItems:      lowStock,
		CreditAlerts:       creditAlerts,
		RecentJournals:     append([]JournalEntry(nil), recentJ...),
	}
}

func (s *ERPStore) DecideApproval(id, decision, decidedBy string) (ApprovalItem, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	decision = strings.ToUpper(strings.TrimSpace(decision))
	if decision != "APPROVED" && decision != "REJECTED" {
		return ApprovalItem{}, errors.New("keputusan harus APPROVED atau REJECTED")
	}
	now := time.Now()
	for i := range s.approvals {
		if s.approvals[i].IDApproval == id {
			if s.approvals[i].Status != "PENDING" {
				return ApprovalItem{}, errors.New("dokumen persetujuan sudah diproses sebelumnya")
			}
			s.approvals[i].Status = decision
			s.approvals[i].DecidedBy = decidedBy
			s.approvals[i].DecidedAt = &now
			// Cascade PO approval status if applicable
			for j := range s.pos {
				if s.pos[j].PONo == s.approvals[i].DocNo {
					if decision == "APPROVED" {
						s.pos[j].Status = "APPROVED"
					} else {
						s.pos[j].Status = "CANCELLED"
					}
				}
			}
			return s.approvals[i], nil
		}
	}
	return ApprovalItem{}, errors.New("dokumen persetujuan tidak ditemukan")
}

// ============================================================================
// ACID Journal Engine (Internal helper requires caller to hold s.mu.Lock())
// ============================================================================
func (s *ERPStore) postJournalLocked(sourceModule, refDoc, description, postedBy string, lines []JournalLine) (JournalEntry, error) {
	if len(lines) < 2 {
		return JournalEntry{}, errors.New("jurnal membutuhkan minimal 2 baris (debit dan kredit)")
	}
	var sumDebit, sumCredit float64
	coaIdx := make(map[string]int, len(s.coa))
	for i, a := range s.coa {
		coaIdx[a.AccountCode] = i
	}

	resolved := make([]JournalLine, len(lines))
	for i, l := range lines {
		idx, ok := coaIdx[l.AccountCode]
		if !ok {
			return JournalEntry{}, fmt.Errorf("kode akun COA %s tidak ditemukan", l.AccountCode)
		}
		if l.Debit < 0 || l.Credit < 0 {
			return JournalEntry{}, errors.New("nilai debit dan kredit tidak boleh negatif")
		}
		sumDebit += l.Debit
		sumCredit += l.Credit
		l.AccountName = s.coa[idx].AccountName
		resolved[i] = l
	}

	if sumDebit <= 0 || math.Abs(sumDebit-sumCredit) > 0.01 {
		return JournalEntry{}, fmt.Errorf("jurnal tidak seimbang (ACID rollback): Debit %.2f != Kredit %.2f", sumDebit, sumCredit)
	}

	// Atomic apply to COA balances
	for _, l := range resolved {
		idx := coaIdx[l.AccountCode]
		if s.coa[idx].NormalSide == "DEBIT" {
			s.coa[idx].Balance += (l.Debit - l.Credit)
		} else {
			s.coa[idx].Balance += (l.Credit - l.Debit)
		}
	}

	s.docSeq++
	entry := JournalEntry{
		JournalNo:    fmt.Sprintf("JV-2026-%04d", s.docSeq),
		PostingDate:  time.Now().Format("2006-01-02"),
		SourceModule: sourceModule,
		RefDoc:       refDoc,
		Description:  description,
		PostedBy:     postedBy,
		TotalDebit:   sumDebit,
		TotalCredit:  sumCredit,
		Lines:        resolved,
		CreatedAt:    time.Now(),
	}
	s.journals = append([]JournalEntry{entry}, s.journals...)
	return entry, nil
}

func (s *ERPStore) PostManualJournal(description, refDoc, postedBy string, lines []JournalLine) (JournalEntry, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if strings.TrimSpace(description) == "" {
		return JournalEntry{}, errors.New("deskripsi jurnal wajib diisi")
	}
	return s.postJournalLocked("FI", refDoc, description, postedBy, lines)
}

// ============================================================================
// Module 102: Materials Management (MM)
// ============================================================================
func (s *ERPStore) GetMMData() map[string]any {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return map[string]any{
		"vendors":         append([]Vendor(nil), s.vendors...),
		"materials":       append([]Material(nil), s.materials...),
		"purchase_orders": append([]PurchaseOrder(nil), s.pos...),
	}
}

func (s *ERPStore) CreatePurchaseOrder(vendorCode, materialCode string, qty, unitPrice float64, createdBy string) (PurchaseOrder, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if qty <= 0 || unitPrice <= 0 {
		return PurchaseOrder{}, errors.New("qty dan harga satuan harus lebih dari 0")
	}
	var vendorName, matName string
	for _, v := range s.vendors {
		if v.VendorCode == vendorCode {
			vendorName = v.VendorName
			break
		}
	}
	if vendorName == "" {
		return PurchaseOrder{}, errors.New("vendor tidak ditemukan")
	}
	for _, m := range s.materials {
		if m.MaterialCode == materialCode {
			matName = m.MaterialName
			break
		}
	}
	if matName == "" {
		return PurchaseOrder{}, errors.New("material tidak ditemukan")
	}

	s.docSeq++
	poNo := fmt.Sprintf("PO-2026-%04d", s.docSeq)
	total := qty * unitPrice
	status := "APPROVED"
	if total >= 50000000 {
		status = "OPEN"
	}

	po := PurchaseOrder{
		PONo:         poNo,
		VendorCode:   vendorCode,
		VendorName:   vendorName,
		MaterialCode: materialCode,
		MaterialName: matName,
		Qty:          qty,
		UnitPrice:    unitPrice,
		TotalAmount:  total,
		Status:       status,
		CreatedBy:    createdBy,
		CreatedAt:    time.Now(),
	}
	s.pos = append([]PurchaseOrder{po}, s.pos...)

	// Multi-level approval rule when PO >= 50jt IDR
	if status == "OPEN" {
		s.approvals = append([]ApprovalItem{{
			IDApproval:    uuid.NewString(),
			DocNo:         poNo,
			ModuleCode:    "102",
			DocType:       "Purchase Order Release",
			Title:         fmt.Sprintf("Rilis PO %.0f %s (%s)", qty, matName, vendorName),
			Requester:     createdBy,
			Amount:        total,
			Currency:      "IDR",
			ApprovalLevel: 2,
			Status:        "PENDING",
			CreatedAt:     time.Now(),
		}}, s.approvals...)
	}

	return po, nil
}

// ============================================================================
// Module 103: Warehouse Management (WM) + Automatic FI Journal Integration
// ============================================================================
func (s *ERPStore) GetWMData() map[string]any {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return map[string]any{
		"materials": append([]Material(nil), s.materials...),
		"movements": append([]StockMovement(nil), s.movements...),
	}
}

func (s *ERPStore) PostStockMovement(mType, materialCode, whFrom, whTo, batchNo, refDoc string, qty float64, postedBy string) (StockMovement, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	mType = strings.ToUpper(strings.TrimSpace(mType))
	if mType != "GR" && mType != "GI" && mType != "TRANSFER" {
		return StockMovement{}, errors.New("tipe mutasi harus GR, GI, atau TRANSFER")
	}
	if qty <= 0 {
		return StockMovement{}, errors.New("kuantitas harus lebih besar dari 0")
	}

	matIdx := -1
	for i := range s.materials {
		if s.materials[i].MaterialCode == materialCode {
			matIdx = i
			break
		}
	}
	if matIdx == -1 {
		return StockMovement{}, errors.New("material tidak ditemukan")
	}
	mat := &s.materials[matIdx]
	if (mType == "GI" || mType == "TRANSFER") && mat.StockQty < qty {
		return StockMovement{}, fmt.Errorf("stok tidak mencukupi: tersedia %.0f %s", mat.StockQty, mat.UOM)
	}

	val := qty * mat.UnitCost
	s.docSeq++
	docNo := fmt.Sprintf("%s-2026-%04d", mType, s.docSeq)

	// Auto-journal to General Ledger (PRD Section 2.1 Single Source of Truth)
	var journalNo string
	switch mType {
	case "GR":
		j, err := s.postJournalLocked("WM", docNo, fmt.Sprintf("Auto-Journal Goods Receipt %s (%s)", docNo, mat.MaterialName), postedBy, []JournalLine{
			{AccountCode: "114000", Debit: val, Credit: 0, CostCenter: "CC-1000"},
			{AccountCode: "210100", Debit: 0, Credit: val, CostCenter: "CC-1000"},
		})
		if err != nil {
			return StockMovement{}, err
		}
		journalNo = j.JournalNo
		mat.StockQty += qty
		for i := range s.pos {
			if s.pos[i].PONo == refDoc {
				s.pos[i].Status = "RECEIVED"
			}
		}
	case "GI":
		j, err := s.postJournalLocked("WM", docNo, fmt.Sprintf("Auto-Journal Goods Issue %s (%s)", docNo, mat.MaterialName), postedBy, []JournalLine{
			{AccountCode: "510100", Debit: val, Credit: 0, CostCenter: "CC-1000"},
			{AccountCode: "114000", Debit: 0, Credit: val, CostCenter: "CC-1000"},
		})
		if err != nil {
			return StockMovement{}, err
		}
		journalNo = j.JournalNo
		mat.StockQty -= qty
	case "TRANSFER":
		if whTo != "" {
			mat.Warehouse = whTo
		}
	}

	mv := StockMovement{
		DocNo:         docNo,
		MovementType:  mType,
		MaterialCode:  mat.MaterialCode,
		MaterialName:  mat.MaterialName,
		WarehouseFrom: whFrom,
		WarehouseTo:   whTo,
		BatchNo:       batchNo,
		Qty:           qty,
		UnitCost:      mat.UnitCost,
		TotalValue:    val,
		RefDoc:        refDoc,
		JournalNo:     journalNo,
		PostedBy:      postedBy,
		PostedAt:      time.Now(),
	}
	s.movements = append([]StockMovement{mv}, s.movements...)
	return mv, nil
}

// ============================================================================
// Module 104: Sales & Distribution (SD) with Credit Limit Check & Auto-Billing
// ============================================================================
func (s *ERPStore) GetSDData() map[string]any {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return map[string]any{
		"customers":    append([]Customer(nil), s.customers...),
		"sales_orders": append([]SalesOrder(nil), s.salesOrders...),
		"materials":    append([]Material(nil), s.materials...),
	}
}

func (s *ERPStore) CreateSalesOrder(customerCode, materialCode string, qty, unitPrice float64) (SalesOrder, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if qty <= 0 || unitPrice <= 0 {
		return SalesOrder{}, errors.New("qty dan harga jual harus lebih dari 0")
	}
	custIdx := -1
	for i := range s.customers {
		if s.customers[i].CustomerCode == customerCode {
			custIdx = i
			break
		}
	}
	if custIdx == -1 {
		return SalesOrder{}, errors.New("pelanggan tidak ditemukan")
	}
	var matName string
	for _, m := range s.materials {
		if m.MaterialCode == materialCode {
			matName = m.MaterialName
			break
		}
	}
	if matName == "" {
		return SalesOrder{}, errors.New("material tidak ditemukan")
	}

	total := qty * unitPrice
	status := "CONFIRMED"
	if s.customers[custIdx].ARBalance+total > s.customers[custIdx].CreditLimit {
		status = "CREDIT_HOLD"
	}

	s.docSeq++
	so := SalesOrder{
		SONo:         fmt.Sprintf("SO-2026-%04d", s.docSeq),
		CustomerCode: customerCode,
		CustomerName: s.customers[custIdx].CustomerName,
		MaterialCode: materialCode,
		MaterialName: matName,
		Qty:          qty,
		UnitPrice:    unitPrice,
		TotalAmount:  total,
		Status:       status,
		CreatedAt:    time.Now(),
	}
	s.salesOrders = append([]SalesOrder{so}, s.salesOrders...)
	return so, nil
}

func (s *ERPStore) BillSalesOrder(soNo, postedBy string) (SalesOrder, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	for i := range s.salesOrders {
		if s.salesOrders[i].SONo == soNo {
			so := &s.salesOrders[i]
			if so.Status == "BILLED" {
				return SalesOrder{}, errors.New("Sales Order ini sudah ditagihkan (BILLED)")
			}
			if so.Status == "CREDIT_HOLD" {
				return SalesOrder{}, errors.New("Sales Order dalam status CREDIT_HOLD: batas kredit pelanggan terlampaui")
			}
			j, err := s.postJournalLocked("SD", so.SONo, fmt.Sprintf("Auto-Journal Billing %s (%s)", so.SONo, so.CustomerName), postedBy, []JournalLine{
				{AccountCode: "112000", Debit: so.TotalAmount, Credit: 0, CostCenter: "CC-2000"},
				{AccountCode: "410100", Debit: 0, Credit: so.TotalAmount, CostCenter: "CC-2000"},
			})
			if err != nil {
				return SalesOrder{}, err
			}
			so.Status = "BILLED"
			so.JournalNo = j.JournalNo
			for c := range s.customers {
				if s.customers[c].CustomerCode == so.CustomerCode {
					s.customers[c].ARBalance += so.TotalAmount
				}
			}
			return *so, nil
		}
	}
	return SalesOrder{}, errors.New("Sales Order tidak ditemukan")
}

// ============================================================================
// Modules 105 (PP), 106 (QM), 107 (PM), 108 (PS), 109 (FI), 110 (CO), 111 (HCM)
// ============================================================================
func (s *ERPStore) GetPPData() []WorkOrder {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return append([]WorkOrder(nil), s.workOrders...)
}

func (s *ERPStore) ConfirmWorkOrder(woNo string, addQty float64) (WorkOrder, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if addQty <= 0 {
		return WorkOrder{}, errors.New("jumlah konfirmasi produksi harus > 0")
	}
	for i := range s.workOrders {
		if s.workOrders[i].WONo == woNo {
			s.workOrders[i].CompletedQty += addQty
			if s.workOrders[i].CompletedQty >= s.workOrders[i].PlannedQty {
				s.workOrders[i].CompletedQty = s.workOrders[i].PlannedQty
				s.workOrders[i].Status = "COMPLETED"
			} else {
				s.workOrders[i].Status = "IN_PROGRESS"
			}
			return s.workOrders[i], nil
		}
	}
	return WorkOrder{}, errors.New("Work Order tidak ditemukan")
}

func (s *ERPStore) GetQMData() []QualityInspection {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return append([]QualityInspection(nil), s.inspections...)
}

func (s *ERPStore) DecideInspection(inspNo, decision string) (QualityInspection, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	decision = strings.ToUpper(strings.TrimSpace(decision))
	if decision != "RELEASED" && decision != "NCR_HOLD" {
		return QualityInspection{}, errors.New("keputusan inspeksi harus RELEASED atau NCR_HOLD")
	}
	for i := range s.inspections {
		if s.inspections[i].InspNo == inspNo {
			s.inspections[i].Decision = decision
			s.inspections[i].InspectedAt = time.Now()
			return s.inspections[i], nil
		}
	}
	return QualityInspection{}, errors.New("lot inspeksi tidak ditemukan")
}

func (s *ERPStore) GetPMData() []MaintenanceTicket {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return append([]MaintenanceTicket(nil), s.maintTickets...)
}

func (s *ERPStore) UpdateTicketStatus(ticketNo, status string) (MaintenanceTicket, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	status = strings.ToUpper(strings.TrimSpace(status))
	if status != "OPEN" && status != "ASSIGNED" && status != "IN_PROGRESS" && status != "CLOSED" {
		return MaintenanceTicket{}, errors.New("status tiket tidak valid")
	}
	for i := range s.maintTickets {
		if s.maintTickets[i].TicketNo == ticketNo {
			s.maintTickets[i].Status = status
			return s.maintTickets[i], nil
		}
	}
	return MaintenanceTicket{}, errors.New("tiket pemeliharaan tidak ditemukan")
}

func (s *ERPStore) GetPSData() []Project {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return append([]Project(nil), s.projects...)
}

func (s *ERPStore) GetFIData() map[string]any {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return map[string]any{
		"coa":      append([]COAAccount(nil), s.coa...),
		"journals": append([]JournalEntry(nil), s.journals...),
	}
}

func (s *ERPStore) GetCOData() []CostCenter {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return append([]CostCenter(nil), s.costCenters...)
}

func (s *ERPStore) GetHCMData() []Employee {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return append([]Employee(nil), s.employees...)
}

func (s *ERPStore) RunPayroll(period, postedBy string) (JournalEntry, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if strings.TrimSpace(period) == "" {
		period = time.Now().Format("2006-01")
	}
	var gross float64
	for _, e := range s.employees {
		if e.Status == "ACTIVE" {
			gross += e.BaseSalary
		}
	}
	if gross <= 0 {
		return JournalEntry{}, errors.New("tidak ada karyawan aktif untuk penggajian")
	}
	taxAndBPJS := math.Round(gross * 0.12)
	netPay := gross - taxAndBPJS
	return s.postJournalLocked("HCM", "PAY-"+period, fmt.Sprintf("Auto-Journal Payroll & PPh 21/BPJS Periode %s", period), postedBy, []JournalLine{
		{AccountCode: "610100", Debit: gross, Credit: 0, CostCenter: "CC-3000"},
		{AccountCode: "110100", Debit: 0, Credit: netPay, CostCenter: "CC-3000"},
		{AccountCode: "212000", Debit: 0, Credit: taxAndBPJS, CostCenter: "CC-3000"},
	})
}
