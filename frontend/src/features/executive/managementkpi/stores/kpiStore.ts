import type { DashboardSummary } from '@/types/erp';

export type KpiKind = 'KPI' | 'REPORT';
export type KpiStatus = 'ACTIVE' | 'DRAFT' | 'TRANSPORTED';
export type DataSourceType = 'CDS_VIEW' | 'ODATA_SERVICE' | 'ANALYTICS_QUERY';
export type GoalType = 'MAXIMIZING' | 'MINIMIZING' | 'TARGET_RANGE';
export type ScalingFactor = 'AUTO' | 'NONE' | 'K' | 'M' | 'B';
export type VisualizationType = 'CHART_TABLE' | 'CHART_ONLY' | 'TABLE_ONLY';
export type ChartType = 'BAR' | 'LINE' | 'PIE';
export type TileType = 'NUMERIC' | 'COMPARISON' | 'TREND' | 'REPORT';
export type RefreshInterval = 'REALTIME' | '5M' | '15M' | 'DAILY';
export type MeasureBinding =
  | 'cash_balance'
  | 'ar_balance'
  | 'inventory_value'
  | 'monthly_revenue'
  | 'pending_approvals'
  | 'low_stock_count'
  | 'open_work_orders';

export interface KpiDefaultFilters {
  companyCode: string;
  fiscalYear: string;
  plant: string;
  period: string;
}

export interface KpiGroup {
  id: string;
  code: string;
  name: string;
  business_unit: string;
  owner: string;
  status: 'ACTIVE' | 'DRAFT';
  description: string;
  created_at: string;
}

export interface KpiItem {
  id: string;
  code: string;
  title: string;
  description: string;
  kind: KpiKind;
  status: KpiStatus;
  group_id: string;
  owner: string;
  updated_at: string;

  // Definisi KPI
  source_type: DataSourceType;
  source_name: string;
  measure: string;
  measure_binding: MeasureBinding;
  dimensions: string[];
  default_filters: KpiDefaultFilters;
  semantic_object: string;
  semantic_action: string;

  // Evaluations
  eval_region: string;
  eval_period: string;
  goal_type: GoalType;
  target_value: number;
  warning_threshold: number;
  critical_threshold: number;
  scaling_factor: ScalingFactor;
  unit: string;
  decimal_places: 0 | 1 | 2;

  // Reports & Drill-Down Visualization
  visualization_type: VisualizationType;
  chart_type: ChartType;
  drill_down_route: string;
  preserve_filter_context: boolean;

  // Applications / Tiles (Fiori Launchpad + SAC)
  tile_type: TileType;
  tile_title: string;
  tile_subtitle: string;
  target_catalog: string;
  refresh_interval: RefreshInterval;
  tile_published: boolean;
  sac_enabled: boolean;
  sac_story_id: string;
  sac_tenant_url: string;
}

export interface KpiWorkspaceResponse {
  groups: KpiGroup[];
  kpis: KpiItem[];
}

export const DATA_SOURCE_OPTIONS: Record<DataSourceType, string[]> = {
  CDS_VIEW: [
    'I_GLAccountLineItemCube',
    'C_PurchaseOrderValueKPI',
    'I_MaterialStockByPlant',
    'C_SalesVolumeAnalyticsQry',
    'C_ProductionOrderStatus',
  ],
  ODATA_SERVICE: [
    '/api/dashboard (Naracore Executive)',
    '/api/fi (General Ledger & AR/AP)',
    '/api/mm (Procurement & PO)',
    '/api/wm (Inventory & Movements)',
    '/api/sd (Sales & Billing)',
  ],
  ANALYTICS_QUERY: [
    'Z_QRY_EXEC_CASHFLOW_YTD',
    'Z_QRY_AR_AGING_EXPOSURE',
    'Z_QRY_WM_STOCK_TURNOVER',
    'Z_QRY_SD_MARGIN_BY_SEGMENT',
  ],
};

export const MEASURE_OPTIONS: Array<{
  binding: MeasureBinding;
  label: string;
  unit: string;
  defaultTarget: number;
  defaultWarning: number;
  defaultCritical: number;
  defaultGoal: GoalType;
}> = [
  {
    binding: 'monthly_revenue',
    label: 'Pendapatan Domestik (NetRevenue)',
    unit: 'IDR',
    defaultTarget: 5000000000,
    defaultWarning: 4200000000,
    defaultCritical: 3500000000,
    defaultGoal: 'MAXIMIZING',
  },
  {
    binding: 'cash_balance',
    label: 'Saldo Kas & Bank (CashPosition)',
    unit: 'IDR',
    defaultTarget: 4500000000,
    defaultWarning: 3500000000,
    defaultCritical: 2500000000,
    defaultGoal: 'MAXIMIZING',
  },
  {
    binding: 'ar_balance',
    label: 'Saldo Piutang Usaha (ARExposure)',
    unit: 'IDR',
    defaultTarget: 1500000000,
    defaultWarning: 1800000000,
    defaultCritical: 2200000000,
    defaultGoal: 'MINIMIZING',
  },
  {
    binding: 'inventory_value',
    label: 'Valuasi Persediaan (StockValue)',
    unit: 'IDR',
    defaultTarget: 3000000000,
    defaultWarning: 3600000000,
    defaultCritical: 4200000000,
    defaultGoal: 'TARGET_RANGE',
  },
  {
    binding: 'low_stock_count',
    label: 'Material Di Bawah Reorder Point',
    unit: 'SKU',
    defaultTarget: 0,
    defaultWarning: 2,
    defaultCritical: 4,
    defaultGoal: 'MINIMIZING',
  },
  {
    binding: 'pending_approvals',
    label: 'Dokumen Menunggu Persetujuan',
    unit: 'Dok',
    defaultTarget: 2,
    defaultWarning: 4,
    defaultCritical: 6,
    defaultGoal: 'MINIMIZING',
  },
  {
    binding: 'open_work_orders',
    label: 'Work Order Produksi Aktif',
    unit: 'WO',
    defaultTarget: 3,
    defaultWarning: 6,
    defaultCritical: 10,
    defaultGoal: 'TARGET_RANGE',
  },
];

export const DIMENSION_OPTIONS = [
  'CompanyCode',
  'FiscalPeriod',
  'Plant',
  'Warehouse',
  'CustomerSegment',
  'CostCenter',
  'MaterialGroup',
  'SalesOrg',
];

export const DRILLDOWN_ROUTES = [
  { route: '/generalledger', label: 'General Ledger (FI-GL)' },
  { route: '/accountsreceivable', label: 'Accounts Receivable (FI-AR)' },
  { route: '/stockoverview', label: 'Stock Overview (MMBE)' },
  { route: '/purchaseorder', label: 'Purchase Order (ME21N)' },
  { route: '/salesorder', label: 'Sales Order (VA01)' },
  { route: '/productionorder', label: 'Production Order (CO01)' },
  { route: '/myinboxapproval', label: 'My Inbox Approval Center' },
];

export const CATALOG_OPTIONS = [
  'SAP_TC_FIN_EXEC_COMMON',
  'SAP_TC_MM_PURCHASING',
  'SAP_TC_WM_OPERATIONS',
  'SAP_TC_SD_ANALYTICS',
  'SAP_TC_PP_MANUFACTURING',
];

export function resolveLiveMeasureValue(summary: DashboardSummary | null, binding: MeasureBinding): number {
  if (!summary) return 0;
  switch (binding) {
    case 'cash_balance':
      return summary.cash_balance;
    case 'ar_balance':
      return summary.ar_balance;
    case 'inventory_value':
      return summary.inventory_value;
    case 'monthly_revenue':
      return summary.monthly_revenue;
    case 'pending_approvals':
      return summary.pending_approvals;
    case 'low_stock_count':
      return summary.low_stock_count;
    case 'open_work_orders':
      return summary.open_work_orders;
    default:
      return 0;
  }
}

export function evaluateKpiHealth(
  actual: number,
  kpi: Pick<KpiItem, 'goal_type' | 'target_value' | 'warning_threshold' | 'critical_threshold'>
): 'GREEN' | 'YELLOW' | 'RED' {
  if (kpi.goal_type === 'MAXIMIZING') {
    if (actual >= kpi.target_value) return 'GREEN';
    if (actual >= kpi.warning_threshold) return 'YELLOW';
    return 'RED';
  }
  if (kpi.goal_type === 'MINIMIZING') {
    if (actual <= kpi.target_value) return 'GREEN';
    if (actual <= kpi.warning_threshold) return 'YELLOW';
    return 'RED';
  }
  const diff = Math.abs(actual - kpi.target_value);
  const warnBand = Math.max(1, Math.abs(kpi.warning_threshold - kpi.target_value));
  const critBand = Math.max(warnBand + 1, Math.abs(kpi.critical_threshold - kpi.target_value));
  if (diff <= warnBand * 0.5) return 'GREEN';
  if (diff <= critBand * 0.85) return 'YELLOW';
  return 'RED';
}

export function formatKpiMetric(
  value: number,
  kpi: Pick<KpiItem, 'scaling_factor' | 'unit' | 'decimal_places'>
): string {
  const isCurrency = kpi.unit.toUpperCase() === 'IDR';
  const decimals = kpi.decimal_places;

  let scaled = value;
  let suffix = '';

  if (kpi.scaling_factor === 'B' || (kpi.scaling_factor === 'AUTO' && Math.abs(value) >= 1_000_000_000)) {
    scaled = value / 1_000_000_000;
    suffix = ' M';
  } else if (kpi.scaling_factor === 'M' && isCurrency && Math.abs(value) >= 1_000_000_000) {
    scaled = value / 1_000_000_000;
    suffix = ' M';
  } else if (kpi.scaling_factor === 'M' || (kpi.scaling_factor === 'AUTO' && Math.abs(value) >= 1_000_000)) {
    scaled = value / 1_000_000;
    suffix = ' Jt';
  } else if (kpi.scaling_factor === 'K' || (kpi.scaling_factor === 'AUTO' && Math.abs(value) >= 1_000)) {
    scaled = value / 1_000;
    suffix = ' Rb';
  }

  const formatted = scaled.toLocaleString('id-ID', {
    minimumFractionDigits: suffix ? decimals : 0,
    maximumFractionDigits: decimals,
  });

  return isCurrency ? `Rp ${formatted}${suffix}` : `${formatted}${suffix} ${kpi.unit}`.trim();
}
