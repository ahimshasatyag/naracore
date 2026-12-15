export type DatabaseTableName =
  | 'co_cost_centers'
  | 'fi_coa'
  | 'fi_journal_headers'
  | 'fi_journal_lines'
  | 'hcm_employees'
  | 'm_menu'
  | 'm_role_menus'
  | 'm_roles'
  | 'm_user_profiles'
  | 'm_user_roles'
  | 'mm_materials'
  | 'mm_purchase_orders'
  | 'mm_vendors'
  | 'pm_tickets'
  | 'pp_work_orders'
  | 'ps_projects'
  | 'qm_inspections'
  | 'sd_customers'
  | 'sd_sales_orders'
  | 't_approvals'
  | 't_terminal_logs'
  | 'wm_stock_movements';

export interface PublicMenuRow {
  id_menu: string;
  nm_menu: string;
  id_parent: string | null;
  no_urut: number;
  nm_folder: string | null;
  nm_icon: string | null;
}
