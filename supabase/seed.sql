-- ============================================================================
-- Naracore ERP - Initial Master Menu, RBAC, and Corporate Reference Seed
-- ============================================================================

INSERT INTO public.m_menu (id_menu, nm_menu, id_parent, no_urut, nm_folder, nm_icon, tcode) VALUES
  -- Level 1 Modules (101 - 112)
  ('101', 'Executive Dashboard',       '0', 1,  '#', 'fa-gauge-high',      NULL),
  ('102', 'Materials Management (MM)', '0', 2,  '#', 'fa-boxes-packing',   NULL),
  ('103', 'Warehouse Management (WM)', '0', 3,  '#', 'fa-warehouse',       NULL),
  ('104', 'Sales & Distribution (SD)', '0', 4,  '#', 'fa-truck-fast',      NULL),
  ('105', 'Production Planning (PP)',  '0', 5,  '#', 'fa-industry',        NULL),
  ('106', 'Quality Management (QM)',   '0', 6,  '#', 'fa-clipboard-check', NULL),
  ('107', 'Plant Maintenance (PM/CS)', '0', 7,  '#', 'fa-screwdriver-wrench', NULL),
  ('108', 'Project System (PS)',       '0', 8,  '#', 'fa-diagram-project', NULL),
  ('109', 'Financial Accounting (FI)', '0', 9,  '#', 'fa-landmark',        NULL),
  ('110', 'Controlling & Treasury (CO)','0', 10,'#', 'fa-chart-pie',       NULL),
  ('111', 'Human Capital (HCM)',       '0', 11, '#', 'fa-users-gear',      NULL),
  ('112', 'Basis & Administration',    '0', 12, '#', 'fa-terminal',        NULL),

  -- Level 2 Submenus
  ('10101', 'KPI Overview & Alerts',      '101', 1, '/dashboard',          NULL, 'EXEC01'),
  ('10102', 'My Inbox Approval Center',   '101', 2, '/dashboard/approvals',NULL, 'SBWP'),

  ('10201', 'Master Material & Vendor',   '102', 1, '/mm',                 NULL, 'MM01'),
  ('10202', 'Purchase Orders & 3-Way Match','102', 2, '/mm/po',            NULL, 'ME21N'),

  ('10301', 'Goods Movement (GR / GI)',   '103', 1, '/wm',                 NULL, 'MIGO'),
  ('10302', 'Stock Valuation & Batch',    '103', 2, '/wm/stock',           NULL, 'MMBE'),

  ('10401', 'Sales Orders & Credit Check','104', 1, '/sd',                 NULL, 'VA01'),
  ('10402', 'Outbound Delivery & Billing','104', 2, '/sd/billing',         NULL, 'VL01N'),

  ('10501', 'BOM, Routing & Work Orders', '105', 1, '/pp',                 NULL, 'CO01'),
  ('10601', 'Inspection Lots & NCR',      '106', 1, '/qm',                 NULL, 'QA32'),
  ('10701', 'Equipment & Service Tickets','107', 1, '/pm',                 NULL, 'IW31'),
  ('10801', 'Project Builder & WBS RAB',  '108', 1, '/ps',                 NULL, 'CJ20N'),

  ('10901', 'General Ledger & Journal',   '109', 1, '/fi',                 NULL, 'FB50'),
  ('10902', 'Chart of Accounts (COA)',    '109', 2, '/fi/coa',             NULL, 'FBL3N'),

  ('11001', 'Cost & Profit Centers',      '110', 1, '/co',                 NULL, 'KS01'),
  ('11101', 'Employees & Payroll Run',    '111', 1, '/hcm',                NULL, 'PA30'),

  ('11201', 'User & Role Matrix (RBAC)',  '112', 1, '/basis/rbac',         NULL, 'SU01'),
  ('11202', 'Terminal Audit Logs',        '112', 2, '/basis/audit',        NULL, 'SM20'),
  ('11209', 'System Terminal CMD',        '112', 9, '/basis/terminal',     NULL, 'NARA_CMD')
ON CONFLICT (id_menu) DO NOTHING;

-- Roles
INSERT INTO public.m_roles (id_role, nm_role, description) VALUES
  ('SYSADMIN',  'System Administrator / IT Basis', 'Full ERP access including System Terminal CMD (11209) and RBAC configuration'),
  ('DIRECTOR',  'Direksi / C-Level',               'Executive KPIs, multi-module Approval Center, and financial reporting'),
  ('OPS_STAFF', 'Operational Staff',               'Purchasing (MM), Warehouse (WM), Sales (SD), Production (PP), QM, PM'),
  ('FINANCE',   'Finance, Accounting & Tax',       'Financial Accounting (FI), Controlling (CO), Payroll Journal (HCM), Approval Inbox')
ON CONFLICT (id_role) DO NOTHING;

-- Grant SYSADMIN all menus
INSERT INTO public.m_role_menus (id_role, id_menu, can_read, can_write, can_approve)
SELECT 'SYSADMIN', id_menu, true, true, true FROM public.m_menu
ON CONFLICT (id_role, id_menu) DO NOTHING;

-- Grant DIRECTOR executive, finance, controlling, project overview (no 11209 terminal)
INSERT INTO public.m_role_menus (id_role, id_menu, can_read, can_write, can_approve)
SELECT 'DIRECTOR', id_menu, true, false, true FROM public.m_menu
WHERE id_menu IN ('101','10101','10102','108','10801','109','10901','10902','110','11001')
ON CONFLICT (id_role, id_menu) DO NOTHING;

-- Grant OPS_STAFF operational modules (no 11209 terminal)
INSERT INTO public.m_role_menus (id_role, id_menu, can_read, can_write, can_approve)
SELECT 'OPS_STAFF', id_menu, true, true, false FROM public.m_menu
WHERE id_menu LIKE '101%' OR id_menu LIKE '102%' OR id_menu LIKE '103%' OR id_menu LIKE '104%' OR id_menu LIKE '105%' OR id_menu LIKE '106%' OR id_menu LIKE '107%'
ON CONFLICT (id_role, id_menu) DO NOTHING;

-- Grant FINANCE accounting, controlling, payroll, approvals (no 11209 terminal)
INSERT INTO public.m_role_menus (id_role, id_menu, can_read, can_write, can_approve)
SELECT 'FINANCE', id_menu, true, true, true FROM public.m_menu
WHERE id_menu LIKE '101%' OR id_menu LIKE '109%' OR id_menu LIKE '110%' OR id_menu LIKE '111%'
ON CONFLICT (id_role, id_menu) DO NOTHING;

-- Chart of Accounts (FI)
INSERT INTO public.fi_coa (account_code, account_name, account_type, normal_side, balance) VALUES
  ('110100', 'Kas & Bank Operasional (IDR)',    'ASSET',     'DEBIT',  4850000000),
  ('112000', 'Piutang Usaha (AR)',              'ASSET',     'DEBIT',  1620000000),
  ('114000', 'Persediaan Bahan & Barang Jadi',  'ASSET',     'DEBIT',  2940000000),
  ('121000', 'Aset Tetap Mesin & Pabrik',       'ASSET',     'DEBIT',  8400000000),
  ('210100', 'Hutang Usaha (AP) / GR-IR',       'LIABILITY', 'CREDIT', 1380000000),
  ('212000', 'Hutang Pajak PPh 21 & BPJS',      'LIABILITY', 'CREDIT',  195000000),
  ('310000', 'Modal Disetor Korporasi',         'EQUITY',    'CREDIT',12500000000),
  ('410100', 'Pendapatan Penjualan Domestik',   'REVENUE',   'CREDIT', 5210000000),
  ('510100', 'Harga Pokok Penjualan (COGS)',    'EXPENSE',   'DEBIT',  2480000000),
  ('610100', 'Beban Gaji & Tunjangan Karyawan', 'EXPENSE',   'DEBIT',   890000000),
  ('620100', 'Beban Pemeliharaan & Operasional','EXPENSE',   'DEBIT',   345000000)
ON CONFLICT (account_code) DO NOTHING;
