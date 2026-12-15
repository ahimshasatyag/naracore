-- ============================================================================
-- Naracore ERP & Integrated Core Terminal - Core PostgreSQL Schema (Supabase)
-- Version: 1.0
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. MASTER MENU (PRD Section 7.1)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.m_menu (
  id_menu   VARCHAR(30)  PRIMARY KEY,
  nm_menu   VARCHAR(100) NOT NULL,
  id_parent VARCHAR(30)  NOT NULL DEFAULT '0',
  no_urut   INT          NOT NULL DEFAULT 1,
  nm_folder VARCHAR(100),
  nm_icon   VARCHAR(100),
  tcode     VARCHAR(20)
);

CREATE INDEX IF NOT EXISTS idx_m_menu_parent_urut ON public.m_menu (id_parent, no_urut);

-- ============================================================================
-- 2. RBAC & USER PROFILES (PRD Section 6.3 & Module 112)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.m_roles (
  id_role     VARCHAR(30)  PRIMARY KEY,
  nm_role     VARCHAR(100) NOT NULL,
  description TEXT,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.m_user_profiles (
  user_id     UUID         PRIMARY KEY,
  email       VARCHAR(150) NOT NULL UNIQUE,
  full_name   VARCHAR(120) NOT NULL,
  department  VARCHAR(80),
  branch_code VARCHAR(20)  NOT NULL DEFAULT 'HQ-JKT',
  is_active   BOOLEAN      NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.m_user_roles (
  user_id     UUID         NOT NULL REFERENCES public.m_user_profiles(user_id) ON DELETE CASCADE,
  id_role     VARCHAR(30)  NOT NULL REFERENCES public.m_roles(id_role) ON DELETE CASCADE,
  assigned_at TIMESTAMPTZ  NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id_role)
);

CREATE TABLE IF NOT EXISTS public.m_role_menus (
  id_role    VARCHAR(30) NOT NULL REFERENCES public.m_roles(id_role) ON DELETE CASCADE,
  id_menu    VARCHAR(30) NOT NULL REFERENCES public.m_menu(id_menu) ON DELETE CASCADE,
  can_read   BOOLEAN     NOT NULL DEFAULT true,
  can_write  BOOLEAN     NOT NULL DEFAULT false,
  can_approve BOOLEAN    NOT NULL DEFAULT false,
  PRIMARY KEY (id_role, id_menu)
);

-- ============================================================================
-- 3. TERMINAL AUDIT LOGS (PRD Section 7.2)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.t_terminal_logs (
  id_log       UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID         NOT NULL,
  user_email   VARCHAR(150),
  session_id   VARCHAR(64)  NOT NULL,
  command_text TEXT         NOT NULL,
  client_ip    VARCHAR(45),
  executed_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_terminal_logs_executed_at ON public.t_terminal_logs (executed_at DESC);
CREATE INDEX IF NOT EXISTS idx_terminal_logs_user_id ON public.t_terminal_logs (user_id);

-- ============================================================================
-- 4. CROSS-MODULE APPROVAL CENTER (Module 101)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.t_approvals (
  id_approval    UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
  doc_no         VARCHAR(40)    NOT NULL UNIQUE,
  module_code    VARCHAR(10)    NOT NULL,
  doc_type       VARCHAR(50)    NOT NULL,
  title          VARCHAR(180)   NOT NULL,
  requester      VARCHAR(120)   NOT NULL,
  amount         NUMERIC(18, 2) NOT NULL DEFAULT 0,
  currency       VARCHAR(10)    NOT NULL DEFAULT 'IDR',
  approval_level INT            NOT NULL DEFAULT 1,
  status         VARCHAR(20)    NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
  decided_by     VARCHAR(150),
  decided_at     TIMESTAMPTZ,
  created_at     TIMESTAMPTZ    NOT NULL DEFAULT now()
);

-- ============================================================================
-- 5. MATERIALS MANAGEMENT & WAREHOUSE (Modules 102 & 103)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.mm_vendors (
  vendor_code VARCHAR(20)  PRIMARY KEY,
  vendor_name VARCHAR(150) NOT NULL,
  category    VARCHAR(60)  NOT NULL,
  city        VARCHAR(80),
  payment_term VARCHAR(30) NOT NULL DEFAULT 'NET 30',
  rating      NUMERIC(3,1) NOT NULL DEFAULT 4.5,
  is_active   BOOLEAN      NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS public.mm_materials (
  material_code VARCHAR(30)    PRIMARY KEY,
  material_name VARCHAR(150)   NOT NULL,
  uom           VARCHAR(15)    NOT NULL DEFAULT 'PCS',
  warehouse     VARCHAR(30)    NOT NULL DEFAULT 'WH-MAIN',
  stock_qty     NUMERIC(18, 3) NOT NULL DEFAULT 0,
  reorder_point NUMERIC(18, 3) NOT NULL DEFAULT 10,
  unit_cost     NUMERIC(18, 2) NOT NULL DEFAULT 0,
  valuation_method VARCHAR(10) NOT NULL DEFAULT 'AVERAGE' CHECK (valuation_method IN ('AVERAGE', 'FIFO')),
  batch_managed BOOLEAN        NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS public.mm_purchase_orders (
  po_no         VARCHAR(30)    PRIMARY KEY,
  vendor_code   VARCHAR(20)    NOT NULL REFERENCES public.mm_vendors(vendor_code),
  material_code VARCHAR(30)    NOT NULL REFERENCES public.mm_materials(material_code),
  qty           NUMERIC(18, 3) NOT NULL CHECK (qty > 0),
  unit_price    NUMERIC(18, 2) NOT NULL CHECK (unit_price >= 0),
  total_amount  NUMERIC(18, 2) NOT NULL,
  status        VARCHAR(20)    NOT NULL DEFAULT 'OPEN' CHECK (status IN ('DRAFT', 'OPEN', 'APPROVED', 'RECEIVED', 'INVOICED', 'CANCELLED')),
  created_by    VARCHAR(150),
  created_at    TIMESTAMPTZ    NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.wm_stock_movements (
  doc_no        VARCHAR(30)    PRIMARY KEY,
  movement_type VARCHAR(20)    NOT NULL CHECK (movement_type IN ('GR', 'GI', 'TRANSFER', 'OPNAME')),
  material_code VARCHAR(30)    NOT NULL REFERENCES public.mm_materials(material_code),
  warehouse_from VARCHAR(30),
  warehouse_to  VARCHAR(30),
  batch_no      VARCHAR(40),
  qty           NUMERIC(18, 3) NOT NULL,
  unit_cost     NUMERIC(18, 2) NOT NULL DEFAULT 0,
  total_value   NUMERIC(18, 2) NOT NULL DEFAULT 0,
  ref_doc       VARCHAR(40),
  posted_by     VARCHAR(150),
  posted_at     TIMESTAMPTZ    NOT NULL DEFAULT now()
);

-- ============================================================================
-- 6. SALES & DISTRIBUTION (Module 104)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.sd_customers (
  customer_code VARCHAR(20)    PRIMARY KEY,
  customer_name VARCHAR(150)   NOT NULL,
  segment       VARCHAR(60)    NOT NULL,
  credit_limit  NUMERIC(18, 2) NOT NULL DEFAULT 0,
  ar_balance    NUMERIC(18, 2) NOT NULL DEFAULT 0,
  city          VARCHAR(80)
);

CREATE TABLE IF NOT EXISTS public.sd_sales_orders (
  so_no         VARCHAR(30)    PRIMARY KEY,
  customer_code VARCHAR(20)    NOT NULL REFERENCES public.sd_customers(customer_code),
  material_code VARCHAR(30)    NOT NULL REFERENCES public.mm_materials(material_code),
  qty           NUMERIC(18, 3) NOT NULL CHECK (qty > 0),
  unit_price    NUMERIC(18, 2) NOT NULL CHECK (unit_price >= 0),
  total_amount  NUMERIC(18, 2) NOT NULL,
  status        VARCHAR(20)    NOT NULL DEFAULT 'CONFIRMED' CHECK (status IN ('QUOTATION', 'CONFIRMED', 'DELIVERED', 'BILLED', 'CREDIT_HOLD', 'CANCELLED')),
  created_at    TIMESTAMPTZ    NOT NULL DEFAULT now()
);

-- ============================================================================
-- 7. PRODUCTION, QUALITY, MAINTENANCE, PROJECTS (Modules 105, 106, 107, 108)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.pp_work_orders (
  wo_no          VARCHAR(30)    PRIMARY KEY,
  product_name   VARCHAR(150)   NOT NULL,
  work_center    VARCHAR(60)    NOT NULL,
  planned_qty    NUMERIC(18, 2) NOT NULL,
  completed_qty  NUMERIC(18, 2) NOT NULL DEFAULT 0,
  est_cogm       NUMERIC(18, 2) NOT NULL DEFAULT 0,
  status         VARCHAR(20)    NOT NULL DEFAULT 'RELEASED' CHECK (status IN ('PLANNED', 'RELEASED', 'IN_PROGRESS', 'COMPLETED')),
  due_date       DATE           NOT NULL
);

CREATE TABLE IF NOT EXISTS public.qm_inspections (
  insp_no       VARCHAR(30)  PRIMARY KEY,
  stage         VARCHAR(10)  NOT NULL CHECK (stage IN ('IQC', 'IPQC', 'OQC')),
  ref_doc       VARCHAR(40)  NOT NULL,
  material_name VARCHAR(150) NOT NULL,
  sample_size   INT          NOT NULL DEFAULT 10,
  defect_count  INT          NOT NULL DEFAULT 0,
  decision      VARCHAR(20)  NOT NULL DEFAULT 'PENDING' CHECK (decision IN ('PENDING', 'RELEASED', 'NCR_HOLD')),
  inspected_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pm_tickets (
  ticket_no     VARCHAR(30)  PRIMARY KEY,
  equipment_id  VARCHAR(40)  NOT NULL,
  equipment_name VARCHAR(150) NOT NULL,
  location      VARCHAR(80)  NOT NULL,
  maint_type    VARCHAR(20)  NOT NULL CHECK (maint_type IN ('PREVENTIVE', 'CORRECTIVE', 'WARRANTY')),
  technician    VARCHAR(100),
  status        VARCHAR(20)  NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'ASSIGNED', 'IN_PROGRESS', 'CLOSED')),
  scheduled_date DATE        NOT NULL
);

CREATE TABLE IF NOT EXISTS public.ps_projects (
  project_code  VARCHAR(30)    PRIMARY KEY,
  project_name  VARCHAR(160)   NOT NULL,
  wbs_root      VARCHAR(40)    NOT NULL,
  budget_rab    NUMERIC(18, 2) NOT NULL DEFAULT 0,
  actual_cost   NUMERIC(18, 2) NOT NULL DEFAULT 0,
  billed_amount NUMERIC(18, 2) NOT NULL DEFAULT 0,
  progress_pct  INT            NOT NULL DEFAULT 0 CHECK (progress_pct BETWEEN 0 AND 100),
  status        VARCHAR(20)    NOT NULL DEFAULT 'ACTIVE'
);

-- ============================================================================
-- 8. FINANCIAL ACCOUNTING & CONTROLLING (Modules 109 & 110)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.fi_coa (
  account_code VARCHAR(20)    PRIMARY KEY,
  account_name VARCHAR(140)   NOT NULL,
  account_type VARCHAR(20)    NOT NULL CHECK (account_type IN ('ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE')),
  normal_side  VARCHAR(10)    NOT NULL CHECK (normal_side IN ('DEBIT', 'CREDIT')),
  balance      NUMERIC(18, 2) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.fi_journal_headers (
  journal_no    VARCHAR(30)  PRIMARY KEY,
  posting_date  DATE         NOT NULL DEFAULT CURRENT_DATE,
  source_module VARCHAR(10)  NOT NULL DEFAULT 'FI',
  ref_doc       VARCHAR(40),
  description   TEXT         NOT NULL,
  posted_by     VARCHAR(150) NOT NULL,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.fi_journal_lines (
  id_line      UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
  journal_no   VARCHAR(30)    NOT NULL REFERENCES public.fi_journal_headers(journal_no) ON DELETE CASCADE,
  account_code VARCHAR(20)    NOT NULL REFERENCES public.fi_coa(account_code),
  debit        NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (debit >= 0),
  credit       NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (credit >= 0),
  cost_center  VARCHAR(20)
);

CREATE TABLE IF NOT EXISTS public.co_cost_centers (
  cc_code       VARCHAR(20)    PRIMARY KEY,
  cc_name       VARCHAR(120)   NOT NULL,
  profit_center VARCHAR(20)    NOT NULL,
  annual_budget NUMERIC(18, 2) NOT NULL DEFAULT 0,
  actual_spend  NUMERIC(18, 2) NOT NULL DEFAULT 0
);

-- ============================================================================
-- 9. HUMAN CAPITAL MANAGEMENT (Module 111)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.hcm_employees (
  emp_id        VARCHAR(20)    PRIMARY KEY,
  full_name     VARCHAR(120)   NOT NULL,
  department    VARCHAR(80)    NOT NULL,
  position      VARCHAR(80)    NOT NULL,
  shift_group   VARCHAR(30)    NOT NULL DEFAULT 'SHIFT-A',
  base_salary   NUMERIC(18, 2) NOT NULL DEFAULT 0,
  attendance_pct NUMERIC(5,2)  NOT NULL DEFAULT 100.00,
  status        VARCHAR(20)    NOT NULL DEFAULT 'ACTIVE'
);

-- ============================================================================
-- 10. ACID JOURNAL POSTING FUNCTION (PRD Section 8)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.post_balanced_journal(
  p_journal_no VARCHAR,
  p_source_module VARCHAR,
  p_ref_doc VARCHAR,
  p_description TEXT,
  p_posted_by VARCHAR,
  p_lines JSONB
) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_total_debit NUMERIC(18,2) := 0;
  v_total_credit NUMERIC(18,2) := 0;
  v_line JSONB;
  v_acct VARCHAR(20);
  v_debit NUMERIC(18,2);
  v_credit NUMERIC(18,2);
  v_side VARCHAR(10);
BEGIN
  SELECT COALESCE(SUM((elem->>'debit')::NUMERIC), 0),
         COALESCE(SUM((elem->>'credit')::NUMERIC), 0)
  INTO v_total_debit, v_total_credit
  FROM jsonb_array_elements(p_lines) AS elem;

  IF v_total_debit <= 0 OR v_total_debit <> v_total_credit THEN
    RAISE EXCEPTION 'Unbalanced journal entry: debit (%) != credit (%)', v_total_debit, v_total_credit;
  END IF;

  INSERT INTO public.fi_journal_headers(journal_no, source_module, ref_doc, description, posted_by)
  VALUES (p_journal_no, p_source_module, p_ref_doc, p_description, p_posted_by);

  FOR v_line IN SELECT * FROM jsonb_array_elements(p_lines)
  LOOP
    v_acct := v_line->>'account_code';
    v_debit := COALESCE((v_line->>'debit')::NUMERIC, 0);
    v_credit := COALESCE((v_line->>'credit')::NUMERIC, 0);

    INSERT INTO public.fi_journal_lines(journal_no, account_code, debit, credit, cost_center)
    VALUES (p_journal_no, v_acct, v_debit, v_credit, v_line->>'cost_center');

    SELECT normal_side INTO v_side FROM public.fi_coa WHERE account_code = v_acct;
    IF v_side = 'DEBIT' THEN
      UPDATE public.fi_coa SET balance = balance + (v_debit - v_credit) WHERE account_code = v_acct;
    ELSE
      UPDATE public.fi_coa SET balance = balance + (v_credit - v_debit) WHERE account_code = v_acct;
    END IF;
  END LOOP;
END;
$$;

-- ============================================================================
-- 11. ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.m_menu ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.t_terminal_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.m_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.m_role_menus ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users read menus" ON public.m_menu;
CREATE POLICY "Authenticated users read menus"
  ON public.m_menu FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins read terminal logs" ON public.t_terminal_logs;
CREATE POLICY "Admins read terminal logs"
  ON public.t_terminal_logs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.m_user_roles ur
      JOIN public.m_role_menus rm ON ur.id_role = rm.id_role
      WHERE ur.user_id = auth.uid()
        AND rm.id_menu = '11209'
        AND rm.can_read = true
    )
  );
