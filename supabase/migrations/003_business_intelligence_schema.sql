-- ============================================================================
-- Naracore ERP - Business Intelligence External Scheduled Reports Schema
-- Run in Supabase SQL Editor: https://supabase.com/dashboard/project/ousxanowtylvnruirsjo/sql
-- ============================================================================

create table if not exists public.bi_scheduled_reports (
  id text primary key default ('bi-' || substr(md5(random()::text || clock_timestamp()::text), 1, 10)),
  report_code varchar(40) not null unique,
  title varchar(160) not null,
  category varchar(40) not null default 'PROJECT_COST',
  format varchar(20) not null default 'PDF',
  schedule varchar(30) not null default 'WEEKLY',
  platform_source varchar(80) not null default 'SAP BusinessObjects BI',
  owner varchar(120) not null default 'BI Analytics Team',
  status varchar(20) not null default 'SCHEDULED',
  prompts jsonb not null default '{"companyCode":"1000","fiscalYear":"2026","projectCode":"ALL","period":"Q4-2026"}'::jsonb,
  last_run_at timestamptz null,
  created_at timestamptz not null default now()
);

create index if not exists idx_bi_scheduled_reports_format on public.bi_scheduled_reports (format);
create index if not exists idx_bi_scheduled_reports_category on public.bi_scheduled_reports (category);
