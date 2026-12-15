package store

import "time"

// MenuItem maps directly to public.m_menu (PRD Section 7.1)
type MenuItem struct {
	IDMenu   string     `json:"id_menu"`
	NMMenu   string     `json:"nm_menu"`
	IDParent string     `json:"id_parent"`
	NoUrut   int        `json:"no_urut"`
	NMFolder string     `json:"nm_folder"`
	NMIcon   string     `json:"nm_icon"`
	TCode    string     `json:"tcode,omitempty"`
	Children []MenuItem `json:"children,omitempty"`
}

// TerminalLog maps directly to public.t_terminal_logs (PRD Section 7.2)
type TerminalLog struct {
	IDLog       string    `json:"id_log"`
	UserID      string    `json:"user_id"`
	UserEmail   string    `json:"user_email"`
	SessionID   string    `json:"session_id"`
	CommandText string    `json:"command_text"`
	ClientIP    string    `json:"client_ip"`
	ExecutedAt  time.Time `json:"executed_at"`
}

type RoleMatrixRow struct {
	IDRole      string   `json:"id_role"`
	NMRole      string   `json:"nm_role"`
	Description string   `json:"description"`
	MenuIDs     []string `json:"menu_ids"`
	HasTerminal bool     `json:"has_terminal"`
}

type ApprovalItem struct {
	IDApproval    string     `json:"id_approval"`
	DocNo         string     `json:"doc_no"`
	ModuleCode    string     `json:"module_code"`
	DocType       string     `json:"doc_type"`
	Title         string     `json:"title"`
	Requester     string     `json:"requester"`
	Amount        float64    `json:"amount"`
	Currency      string     `json:"currency"`
	ApprovalLevel int        `json:"approval_level"`
	Status        string     `json:"status"`
	DecidedBy     string     `json:"decided_by,omitempty"`
	DecidedAt     *time.Time `json:"decided_at,omitempty"`
	CreatedAt     time.Time  `json:"created_at"`
}

type Vendor struct {
	VendorCode  string  `json:"vendor_code"`
	VendorName  string  `json:"vendor_name"`
	Category    string  `json:"category"`
	City        string  `json:"city"`
	PaymentTerm string  `json:"payment_term"`
	Rating      float64 `json:"rating"`
	IsActive    bool    `json:"is_active"`
}

type Material struct {
	MaterialCode    string  `json:"material_code"`
	MaterialName    string  `json:"material_name"`
	UOM             string  `json:"uom"`
	Warehouse       string  `json:"warehouse"`
	StockQty        float64 `json:"stock_qty"`
	ReorderPoint    float64 `json:"reorder_point"`
	UnitCost        float64 `json:"unit_cost"`
	ValuationMethod string  `json:"valuation_method"`
	BatchManaged    bool    `json:"batch_managed"`
}

type PurchaseOrder struct {
	PONo         string    `json:"po_no"`
	VendorCode   string    `json:"vendor_code"`
	VendorName   string    `json:"vendor_name"`
	MaterialCode string    `json:"material_code"`
	MaterialName string    `json:"material_name"`
	Qty          float64   `json:"qty"`
	UnitPrice    float64   `json:"unit_price"`
	TotalAmount  float64   `json:"total_amount"`
	Status       string    `json:"status"`
	CreatedBy    string    `json:"created_by"`
	CreatedAt    time.Time `json:"created_at"`
}

type StockMovement struct {
	DocNo         string    `json:"doc_no"`
	MovementType  string    `json:"movement_type"`
	MaterialCode  string    `json:"material_code"`
	MaterialName  string    `json:"material_name"`
	WarehouseFrom string    `json:"warehouse_from"`
	WarehouseTo   string    `json:"warehouse_to"`
	BatchNo       string    `json:"batch_no"`
	Qty           float64   `json:"qty"`
	UnitCost      float64   `json:"unit_cost"`
	TotalValue    float64   `json:"total_value"`
	RefDoc        string    `json:"ref_doc"`
	JournalNo     string    `json:"journal_no,omitempty"`
	PostedBy      string    `json:"posted_by"`
	PostedAt      time.Time `json:"posted_at"`
}

type Customer struct {
	CustomerCode string  `json:"customer_code"`
	CustomerName string  `json:"customer_name"`
	Segment      string  `json:"segment"`
	CreditLimit  float64 `json:"credit_limit"`
	ARBalance    float64 `json:"ar_balance"`
	City         string  `json:"city"`
}

type SalesOrder struct {
	SONo         string    `json:"so_no"`
	CustomerCode string    `json:"customer_code"`
	CustomerName string    `json:"customer_name"`
	MaterialCode string    `json:"material_code"`
	MaterialName string    `json:"material_name"`
	Qty          float64   `json:"qty"`
	UnitPrice    float64   `json:"unit_price"`
	TotalAmount  float64   `json:"total_amount"`
	Status       string    `json:"status"`
	JournalNo    string    `json:"journal_no,omitempty"`
	CreatedAt    time.Time `json:"created_at"`
}

type WorkOrder struct {
	WONo         string  `json:"wo_no"`
	ProductName  string  `json:"product_name"`
	WorkCenter   string  `json:"work_center"`
	PlannedQty   float64 `json:"planned_qty"`
	CompletedQty float64 `json:"completed_qty"`
	EstCOGM      float64 `json:"est_cogm"`
	Status       string  `json:"status"`
	DueDate      string  `json:"due_date"`
}

type QualityInspection struct {
	InspNo       string    `json:"insp_no"`
	Stage        string    `json:"stage"`
	RefDoc       string    `json:"ref_doc"`
	MaterialName string    `json:"material_name"`
	SampleSize   int       `json:"sample_size"`
	DefectCount  int       `json:"defect_count"`
	Decision     string    `json:"decision"`
	InspectedAt  time.Time `json:"inspected_at"`
}

type MaintenanceTicket struct {
	TicketNo      string `json:"ticket_no"`
	EquipmentID   string `json:"equipment_id"`
	EquipmentName string `json:"equipment_name"`
	Location      string `json:"location"`
	MaintType     string `json:"maint_type"`
	Technician    string `json:"technician"`
	Status        string `json:"status"`
	ScheduledDate string `json:"scheduled_date"`
}

type Project struct {
	ProjectCode  string  `json:"project_code"`
	ProjectName  string  `json:"project_name"`
	WBSRoot      string  `json:"wbs_root"`
	BudgetRAB    float64 `json:"budget_rab"`
	ActualCost   float64 `json:"actual_cost"`
	BilledAmount float64 `json:"billed_amount"`
	ProgressPct  int     `json:"progress_pct"`
	Status       string  `json:"status"`
}

type COAAccount struct {
	AccountCode string  `json:"account_code"`
	AccountName string  `json:"account_name"`
	AccountType string  `json:"account_type"`
	NormalSide  string  `json:"normal_side"`
	Balance     float64 `json:"balance"`
}

type JournalLine struct {
	AccountCode string  `json:"account_code"`
	AccountName string  `json:"account_name"`
	Debit       float64 `json:"debit"`
	Credit      float64 `json:"credit"`
	CostCenter  string  `json:"cost_center,omitempty"`
}

type JournalEntry struct {
	JournalNo    string        `json:"journal_no"`
	PostingDate  string        `json:"posting_date"`
	SourceModule string        `json:"source_module"`
	RefDoc       string        `json:"ref_doc"`
	Description  string        `json:"description"`
	PostedBy     string        `json:"posted_by"`
	TotalDebit   float64       `json:"total_debit"`
	TotalCredit  float64       `json:"total_credit"`
	Lines        []JournalLine `json:"lines"`
	CreatedAt    time.Time     `json:"created_at"`
}

type CostCenter struct {
	CCCode       string  `json:"cc_code"`
	CCName       string  `json:"cc_name"`
	ProfitCenter string  `json:"profit_center"`
	AnnualBudget float64 `json:"annual_budget"`
	ActualSpend  float64 `json:"actual_spend"`
}

type Employee struct {
	EmpID         string  `json:"emp_id"`
	FullName      string  `json:"full_name"`
	Department    string  `json:"department"`
	Position      string  `json:"position"`
	ShiftGroup    string  `json:"shift_group"`
	BaseSalary    float64 `json:"base_salary"`
	AttendancePct float64 `json:"attendance_pct"`
	Status        string  `json:"status"`
}

type DashboardSummary struct {
	CashBalance        float64        `json:"cash_balance"`
	ARBalance          float64        `json:"ar_balance"`
	InventoryValue     float64        `json:"inventory_value"`
	MonthlyRevenue     float64        `json:"monthly_revenue"`
	PendingApprovals   int            `json:"pending_approvals"`
	LowStockCount      int            `json:"low_stock_count"`
	CreditWarningCount int            `json:"credit_warning_count"`
	OpenWorkOrders     int            `json:"open_work_orders"`
	Approvals          []ApprovalItem `json:"approvals"`
	LowStockItems      []Material     `json:"low_stock_items"`
	CreditAlerts       []Customer     `json:"credit_alerts"`
	RecentJournals     []JournalEntry `json:"recent_journals"`
}
