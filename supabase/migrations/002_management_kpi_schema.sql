-- ============================================================================
-- Naracore ERP - Management KPI & Reports Schema (SAP Fiori Manage KPIs)
-- Run in Supabase SQL Editor: https://supabase.com/dashboard/project/ousxanowtylvnruirsjo/sql
-- ============================================================================

create table if not exists public.exec_kpi_groups (
  id text primary key default ('grp-' || substr(md5(random()::text || clock_timestamp()::text), 1, 10)),
  code varchar(30) not null unique,
  name varchar(120) not null,
  business_unit varchar(120) not null,
  owner varchar(120) not null default 'Executive Owner',
  status varchar(20) not null default 'ACTIVE',
  description text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.exec_kpi_definitions (
  id text primary key default ('kpi-' || substr(md5(random()::text || clock_timestamp()::text), 1, 10)),
  code varchar(40) not null unique,
  title varchar(160) not null,
  description text not null default '',
  kind varchar(20) not null default 'KPI',
  status varchar(20) not null default 'DRAFT',
  group_id text not null references public.exec_kpi_groups(id) on delete restrict,
  owner varchar(120) not null default 'Executive Owner',

  -- Definisi KPI: Data Source, Measure & Dimension, Filter & Semantic
  source_type varchar(30) not null default 'CDS_VIEW',
  source_name varchar(160) not null,
  measure varchar(160) not null,
  measure_binding varchar(60) not null,
  dimensions jsonb not null default '["CompanyCode","FiscalPeriod"]'::jsonb,
  default_filters jsonb not null default '{"companyCode":"1000","fiscalYear":"2026","plant":"JKT1","period":"Q4-2026"}'::jsonb,
  semantic_object varchar(80) not null default 'FinancialKPI',
  semantic_action varchar(80) not null default 'analyze',

  -- Evaluations: Parameter, Goal Type & Thresholds
  eval_region varchar(120) not null default 'Indonesia',
  eval_period varchar(80) not null default '2026',
  goal_type varchar(20) not null default 'MAXIMIZING',
  target_value numeric(20,2) not null default 0,
  warning_threshold numeric(20,2) not null default 0,
  critical_threshold numeric(20,2) not null default 0,
  scaling_factor varchar(10) not null default 'AUTO',
  unit varchar(20) not null default 'IDR',
  decimal_places integer not null default 2,

  -- Reports & Drill-Down Visualization
  visualization_type varchar(20) not null default 'CHART_TABLE',
  chart_type varchar(20) not null default 'BAR',
  drill_down_route varchar(120) not null default '/generalledger',
  preserve_filter_context boolean not null default true,

  -- Applications / Tiles (Fiori Launchpad + SAP Analytics Cloud)
  tile_type varchar(20) not null default 'NUMERIC',
  tile_title varchar(160) not null,
  tile_subtitle varchar(160) not null default '',
  target_catalog varchar(120) not null default 'SAP_TC_FIN_EXEC_COMMON',
  refresh_interval varchar(20) not null default '5M',
  tile_published boolean not null default false,
  sac_enabled boolean not null default false,
  sac_story_id varchar(120) not null default '',
  sac_tenant_url text not null default '',

  updated_at timestamptz not null default now()
);

create index if not exists idx_exec_kpi_definitions_group on public.exec_kpi_definitions (group_id);
create index if not exists idx_exec_kpi_definitions_status on public.exec_kpi_definitions (status);
