export interface UserContext {
  user_id: string;
  email: string;
  full_name: string;
  role: string;
  department: string;
  branch_code: string;
  auth_mode: string;
}

export interface MenuItem {
  id_menu: string;
  nm_menu: string;
  id_parent: string;
  no_urut: number;
  nm_folder: string;
  nm_icon?: string;
  tcode?: string;
  children?: MenuItem[];
}

export interface TCodeDef {
  code: string;
  menu_id: string;
  module: string;
  route: string;
  description: string;
}

export interface TerminalLog {
  id_log: string;
  user_id: string;
  user_email: string;
  session_id: string;
  command_text: string;
  client_ip: string;
  executed_at: string;
}

export interface RoleMatrixRow {
  id_role: string;
  nm_role: string;
  description: string;
  menu_ids: string[];
  has_terminal: boolean;
}

export interface ApprovalItem {
  id_approval: string;
  doc_no: string;
  module_code: string;
  doc_type: string;
  title: string;
  requester: string;
  amount: number;
  currency: string;
  approval_level: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  decided_by?: string;
  decided_at?: string;
  created_at: string;
}

export interface Vendor {
  vendor_code: string;
  vendor_name: string;
  category: string;
  city: string;
  payment_term: string;
  rating: number;
  is_active: boolean;
}

export interface Material {
  material_code: string;
  material_name: string;
  uom: string;
  warehouse: string;
  stock_qty: number;
  reorder_point: number;
  unit_cost: number;
  valuation_method: string;
  batch_managed: boolean;
}

export interface PurchaseOrder {
  po_no: string;
  vendor_code: string;
  vendor_name: string;
  material_code: string;
  material_name: string;
  qty: number;
  unit_price: number;
  total_amount: number;
  status: string;
  created_by: string;
  created_at: string;
}

export interface StockMovement {
  doc_no: string;
  movement_type: 'GR' | 'GI' | 'TRANSFER' | 'OPNAME';
  material_code: string;
  material_name: string;
  warehouse_from: string;
  warehouse_to: string;
  batch_no: string;
  qty: number;
  unit_cost: number;
  total_value: number;
  ref_doc: string;
  journal_no?: string;
  posted_by: string;
  posted_at: string;
}

export interface Customer {
  customer_code: string;
  customer_name: string;
  segment: string;
  credit_limit: number;
  ar_balance: number;
  city: string;
}

export interface SalesOrder {
  so_no: string;
  customer_code: string;
  customer_name: string;
  material_code: string;
  material_name: string;
  qty: number;
  unit_price: number;
  total_amount: number;
  status: string;
  journal_no?: string;
  created_at: string;
}

export interface WorkOrder {
  wo_no: string;
  product_name: string;
  work_center: string;
  planned_qty: number;
  completed_qty: number;
  est_cogm: number;
  status: string;
  due_date: string;
}

export interface QualityInspection {
  insp_no: string;
  stage: 'IQC' | 'IPQC' | 'OQC';
  ref_doc: string;
  material_name: string;
  sample_size: number;
  defect_count: number;
  decision: 'PENDING' | 'RELEASED' | 'NCR_HOLD';
  inspected_at: string;
}

export interface MaintenanceTicket {
  ticket_no: string;
  equipment_id: string;
  equipment_name: string;
  location: string;
  maint_type: string;
  technician: string;
  status: string;
  scheduled_date: string;
}

export interface Project {
  project_code: string;
  project_name: string;
  wbs_root: string;
  budget_rab: number;
  actual_cost: number;
  billed_amount: number;
  progress_pct: number;
  status: string;
}

export interface COAAccount {
  account_code: string;
  account_name: string;
  account_type: string;
  normal_side: string;
  balance: number;
}

export interface JournalLine {
  account_code: string;
  account_name?: string;
  debit: number;
  credit: number;
  cost_center?: string;
}

export interface JournalEntry {
  journal_no: string;
  posting_date: string;
  source_module: string;
  ref_doc: string;
  description: string;
  posted_by: string;
  total_debit: number;
  total_credit: number;
  lines: JournalLine[];
  created_at: string;
}

export interface CostCenter {
  cc_code: string;
  cc_name: string;
  profit_center: string;
  annual_budget: number;
  actual_spend: number;
}

export interface Employee {
  emp_id: string;
  full_name: string;
  department: string;
  position: string;
  shift_group: string;
  base_salary: number;
  attendance_pct: number;
  status: string;
}

export interface DashboardSummary {
  cash_balance: number;
  ar_balance: number;
  inventory_value: number;
  monthly_revenue: number;
  pending_approvals: number;
  low_stock_count: number;
  credit_warning_count: number;
  open_work_orders: number;
  approvals: ApprovalItem[];
  low_stock_items: Material[];
  credit_alerts: Customer[];
  recent_journals: JournalEntry[];
}
