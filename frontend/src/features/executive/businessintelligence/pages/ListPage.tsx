import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '@/context/AuthContext';
import { useErpQuery } from '@/hooks/use-erp-query';
import { useUIStore } from '@/stores';
import { apiRequest, formatCompactIDR, formatIDR, formatTimestamp } from '@/lib/api';
import type { CostCenter, Employee, Material, Project, PurchaseOrder } from '@/types/erp';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Label, Select } from '@/components/ui/form-controls';
import { haloToast } from '@/components/ui/halo-toast';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';

export interface BIReportPrompts {
  companyCode: string;
  fiscalYear: string;
  projectCode: string;
  period: string;
}

export interface BIScheduledReport {
  id: string;
  report_code: string;
  title: string;
  category: string;
  format: 'PDF' | 'XLSX' | 'CSV' | 'WEBI';
  schedule: string;
  platform_source: string;
  owner: string;
  status: string;
  prompts: BIReportPrompts;
  last_run_at?: string;
  created_at?: string;
}

type BITab = 'cost' | 'network' | 'capacity' | 'risk' | 'external';

const TABS: Array<{ key: BITab; label: string }> = [
  { key: 'cost', label: 'Biaya, Anggaran & Komitmen' },
  { key: 'network', label: 'Progres & Jadwal Proyek' },
  { key: 'capacity', label: 'Kapasitas & Jam Kerja SDM' },
  { key: 'risk', label: 'Risiko & Variansi Portofolio' },
  { key: 'external', label: 'Dokumen Laporan Eksternal' },
];

export const ListPage: React.FC = () => {
  const { token } = useAuth();
  const navigate = useNavigate();
  const theme = useUIStore((s) => s.theme);
  const isDark = theme === 'dark';

  const psQuery = useErpQuery<{ projects: Project[] }>('/api/ps', 'Gagal memuat data proyek (PS)');
  const mmQuery = useErpQuery<{ purchase_orders: PurchaseOrder[]; materials: Material[] }>(
    '/api/mm',
    'Gagal memuat komitmen PO & material'
  );
  const hcmQuery = useErpQuery<{ employees: Employee[] }>('/api/hcm', 'Gagal memuat kapasitas SDM (HCM)');
  const coQuery = useErpQuery<{ cost_centers: CostCenter[] }>('/api/co', 'Gagal memuat cost center (CO)');
  const biQuery = useErpQuery<{ reports: BIScheduledReport[] }>(
    '/api/bi/reports',
    'Gagal memuat dokumen laporan eksternal BI dari Supabase'
  );

  const [activeTab, setActiveTab] = useState<BITab>('cost');
  const [selectedProjectCode, setSelectedProjectCode] = useState<string>('');
  const [warnThresholdPct, setWarnThresholdPct] = useState<number>(10);
  const [critThresholdPct, setCritThresholdPct] = useState<number>(20);
  const [formatFilter, setFormatFilter] = useState<string>('ALL');
  const [reportSearch, setReportSearch] = useState<string>('');

  const projects = psQuery.data?.projects || [];
  const purchaseOrders = mmQuery.data?.purchase_orders || [];
  const materials = mmQuery.data?.materials || [];
  const employees = hcmQuery.data?.employees || [];
  const costCenters = coQuery.data?.cost_centers || [];
  const biReports = biQuery.data?.reports || [];

  const totalOpenCommitment = useMemo(
    () =>
      purchaseOrders
        .filter((po) => po.status === 'PENDING' || po.status === 'APPROVED')
        .reduce((acc, po) => acc + po.total_amount, 0),
    [purchaseOrders]
  );

  const totalInventoryValuation = useMemo(
    () => materials.reduce((acc, m) => acc + m.stock_qty * m.unit_cost, 0),
    [materials]
  );

  // 1. Project Cost Report rows (Plan, Actual, Allocated Commitment, Project Stock)
  const projectCostRows = useMemo(() => {
    const totalBudget = projects.reduce((acc, p) => acc + p.budget_rab, 0) || 1;
    return projects.map((p) => {
      const weight = p.budget_rab / totalBudget;
      const commitment = Math.round(totalOpenCommitment * weight);
      const stockAlloc = Math.round(totalInventoryValuation * weight * 0.25);
      const remaining = p.budget_rab - p.actual_cost - commitment;
      const absorptionPct = p.budget_rab > 0 ? Math.round(((p.actual_cost + commitment) / p.budget_rab) * 100) : 0;
      return {
        ...p,
        commitment,
        stockAlloc,
        remaining,
        absorptionPct,
      };
    });
  }, [projects, totalOpenCommitment, totalInventoryValuation]);

  // 2. Selected project for Project Network Graph
  const activeProject = useMemo(() => {
    if (projects.length === 0) return null;
    return projects.find((p) => p.project_code === selectedProjectCode) || projects[0];
  }, [projects, selectedProjectCode]);

  const networkStages = useMemo(() => {
    if (!activeProject) return [];
    const pct = activeProject.progress_pct;
    return [
      {
        code: `${activeProject.wbs_root}.1`,
        type: 'Fase',
        name: 'Inisiasi & Struktur WBS',
        state: pct >= 15 ? 'COMPLETED' : 'IN_PROGRESS',
      },
      {
        code: 'DP-01',
        type: 'Decision Point',
        name: 'Persetujuan Anggaran RAB',
        state: pct >= 30 ? 'COMPLETED' : pct >= 15 ? 'IN_PROGRESS' : 'PENDING',
      },
      {
        code: `${activeProject.wbs_root}.2`,
        type: 'Fase',
        name: 'Pengadaan & Eksekusi Lapangan',
        state: pct >= 70 ? 'COMPLETED' : pct >= 30 ? 'IN_PROGRESS' : 'PENDING',
      },
      {
        code: 'DP-02',
        type: 'Decision Point',
        name: 'Inspeksi Kualitas & Commissioning',
        state: pct >= 90 ? 'COMPLETED' : pct >= 70 ? 'IN_PROGRESS' : 'PENDING',
      },
      {
        code: 'MS-END',
        type: 'Milestone',
        name: 'Serah Terima & Billing Akhir',
        state: pct >= 100 ? 'COMPLETED' : pct >= 90 ? 'IN_PROGRESS' : 'PENDING',
      },
    ];
  }, [activeProject]);

  // 3. Capacity & Working Hours Roll-Up (CATS / HCM -> Portfolio)
  const capacityRows = useMemo(() => {
    const byDept = new Map<
      string,
      { department: string; headcount: number; capacityHours: number; loggedHours: number; monthlyPayroll: number }
    >();
    employees.forEach((emp) => {
      const dept = emp.department || 'General';
      const prev = byDept.get(dept) || {
        department: dept,
        headcount: 0,
        capacityHours: 0,
        loggedHours: 0,
        monthlyPayroll: 0,
      };
      const isActive = emp.status.toUpperCase() === 'ACTIVE';
      prev.headcount += 1;
      if (isActive) {
        prev.capacityHours += 160;
        prev.loggedHours += Math.round(160 * ((emp.attendance_pct || 0) / 100));
      }
      prev.monthlyPayroll += emp.base_salary;
      byDept.set(dept, prev);
    });
    return Array.from(byDept.values()).map((row) => ({
      ...row,
      utilPct: row.capacityHours > 0 ? Math.round((row.loggedHours / row.capacityHours) * 100) : 0,
    }));
  }, [employees]);

  // 4. Risk & Portfolio Variance against configurable thresholds
  const portfolioRisks = useMemo(() => {
    const items: Array<{
      id: string;
      objectType: 'PROYEK' | 'COST CENTER';
      code: string;
      name: string;
      plan: number;
      actual: number;
      variancePct: number;
      severity: 'HIGH' | 'MEDIUM' | 'LOW';
      note: string;
    }> = [];

    projects.forEach((p) => {
      const spendPct = p.budget_rab > 0 ? (p.actual_cost / p.budget_rab) * 100 : 0;
      const variancePct = Math.round(spendPct - p.progress_pct);
      const absVar = Math.abs(variancePct);
      const severity = absVar >= critThresholdPct ? 'HIGH' : absVar >= warnThresholdPct ? 'MEDIUM' : 'LOW';
      items.push({
        id: `ps-${p.project_code}`,
        objectType: 'PROYEK',
        code: p.project_code,
        name: p.project_name,
        plan: p.budget_rab,
        actual: p.actual_cost,
        variancePct,
        severity,
        note:
          variancePct > 0
            ? `Realisasi biaya ${Math.round(spendPct)}% melampaui progres fisik ${p.progress_pct}%`
            : `Serapan biaya ${Math.round(spendPct)}% terkendali terhadap progres ${p.progress_pct}%`,
      });
    });

    costCenters.forEach((cc) => {
      const variancePct = cc.annual_budget > 0 ? Math.round(((cc.actual_spend - cc.annual_budget) / cc.annual_budget) * 100) : 0;
      const severity =
        variancePct >= critThresholdPct ? 'HIGH' : variancePct >= warnThresholdPct ? 'MEDIUM' : 'LOW';
      items.push({
        id: `co-${cc.cc_code}`,
        objectType: 'COST CENTER',
        code: cc.cc_code,
        name: cc.cc_name,
        plan: cc.annual_budget,
        actual: cc.actual_spend,
        variancePct,
        severity,
        note: variancePct > 0 ? 'Realisasi beban melebihi anggaran tahunan' : 'Pengeluaran masih dalam batas anggaran',
      });
    });

    return items.sort((a, b) => Math.abs(b.variancePct) - Math.abs(a.variancePct));
  }, [projects, costCenters, warnThresholdPct, critThresholdPct]);

  // 5. Filtered External BI Reports
  const filteredBiReports = useMemo(() => {
    const q = reportSearch.trim().toLowerCase();
    return biReports.filter((r) => {
      if (formatFilter !== 'ALL' && r.format !== formatFilter) return false;
      if (!q) return true;
      return (
        r.report_code.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.owner.toLowerCase().includes(q) ||
        r.platform_source.toLowerCase().includes(q)
      );
    });
  }, [biReports, formatFilter, reportSearch]);

  const handleExportReportCsv = (rep: BIScheduledReport) => {
    const lines = [
      `# Report: ${rep.report_code} - ${rep.title}`,
      `# Prompts: Company=${rep.prompts.companyCode} | FY=${rep.prompts.fiscalYear} | Project=${rep.prompts.projectCode} | Period=${rep.prompts.period}`,
      'Kode Proyek,Nama Proyek,WBS Root,Plan RAB (IDR),Aktual (IDR),Komitmen PO (IDR),Progres (%)',
      ...projectCostRows
        .filter((p) => rep.prompts.projectCode === 'ALL' || p.project_code === rep.prompts.projectCode)
        .map(
          (p) =>
            `${p.project_code},"${p.project_name.replace(/"/g, '""')}",${p.wbs_root},${p.budget_rab},${p.actual_cost},${p.commitment},${p.progress_pct}`
        ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${rep.report_code.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    haloToast.success(`Unduh ${rep.report_code}`, `Data live diekspor sesuai parameter ${rep.prompts.companyCode}/${rep.prompts.period}.`);
  };

  const handleDeleteBiReport = async (id: string, code: string) => {
    try {
      await apiRequest(`/api/bi/reports/${encodeURIComponent(id)}`, token, { method: 'DELETE' });
      biQuery.invalidate(['/api/bi/reports']);
      await biQuery.reload();
      haloToast.info(`Dokumen ${code} Dihapus`, 'Jadwal laporan dihapus dari Supabase.');
    } catch (err) {
      haloToast.error('Gagal Menghapus Laporan', err instanceof Error ? err.message : 'Terjadi kesalahan.');
    }
  };

  const chartAxisColor = isDark ? '#A6AAB8' : '#525768';
  const chartGridColor = isDark ? '#36363D' : '#D5D7DD';
  const primaryBar = isDark ? '#E0EDFE' : '#09074F';
  const actualBar = isDark ? '#60A5FA' : '#2563EB';
  const commitBar = isDark ? '#FBBF24' : '#B45309';

  const coreLoading = psQuery.loading && !psQuery.data;
  const coreError = !psQuery.loading && psQuery.error && !psQuery.data;

  return (
    <Card className="rounded-2xl p-6 space-y-6">
      {/* Workspace Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground m-0">
            Business Intelligence &amp; Portfolio Analytics
          </h1>
          <p className="text-xs text-[var(--ink-secondary)] m-0 mt-1">
            Analisis biaya &amp; komitmen proyek, jaringan progres milestone, kapasitas jam kerja SDM, variansi risiko portofolio, serta dokumen BI eksternal.
          </p>
        </div>
        <Button type="button" size="sm" onClick={() => navigate('/businessintelligence/create?mode=schedule')}>
          + Jadwalkan Laporan BI
        </Button>
      </div>

      {/* Cohesive Segmented Tab Bar */}
      <div className="overflow-x-auto pb-0.5">
        <div
          role="tablist"
          aria-label="Domain Business Intelligence"
          className="inline-flex items-center gap-1 rounded-xl bg-muted/60 border border-border/80 p-1 min-w-max"
        >
          {TABS.map((t) => {
            const active = activeTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(t.key)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'bg-transparent text-muted-foreground hover:text-foreground hover:bg-background/70'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {coreLoading && <LoadingSkeleton rows={5} />}
      {coreError && (
        <ErrorState
          title="Gagal Memuat Data Proyek & Portofolio"
          message={psQuery.error || 'Tidak dapat terhubung ke server ERP.'}
          onRetry={() => void psQuery.reload()}
        />
      )}

      {!coreLoading && !coreError && (
        <>
          {/* TAB 1: Biaya, Anggaran & Komitmen (Project Cost Report) */}
          {activeTab === 'cost' && (
            <div className="space-y-6">
              <div className="space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-foreground m-0">
                      Perbandingan Plan (RAB), Aktual &amp; Komitmen PO per Proyek
                    </h2>
                    <p className="text-xs text-muted-foreground m-0 mt-0.5">
                      Realisasi biaya proyek terhadap anggaran rencana, komitmen pembelian terbuka, dan valuasi stok proyek.
                    </p>
                  </div>

                  {/* Ordered Inline Legend + Inventory Metric */}
                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-foreground">
                      <span className="w-2.5 h-2.5 rounded-xs shrink-0" style={{ backgroundColor: primaryBar }} aria-hidden="true" />
                      Plan (RAB)
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-foreground">
                      <span className="w-2.5 h-2.5 rounded-xs shrink-0" style={{ backgroundColor: actualBar }} aria-hidden="true" />
                      Aktual
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-foreground">
                      <span className="w-2.5 h-2.5 rounded-xs shrink-0" style={{ backgroundColor: commitBar }} aria-hidden="true" />
                      Komitmen PO
                    </span>
                    <span className="hidden sm:inline text-border">|</span>
                    <span className="font-mono-num text-muted-foreground">
                      Stok Inventori:{' '}
                      <strong className="text-foreground">{formatCompactIDR(totalInventoryValuation)}</strong>
                    </span>
                  </div>
                </div>

                {projectCostRows.length === 0 ? (
                  <EmptyState
                    title="Belum ada data proyek tercatat"
                    description="Tambahkan proyek di Project System (CJ20N) untuk menampilkan perbandingan anggaran dan komitmen."
                  />
                ) : (
                  <div className="h-[250px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={projectCostRows}
                        margin={{ top: 8, right: 16, left: 4, bottom: 4 }}
                        barGap={8}
                        barCategoryGap="28%"
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} vertical={false} />
                        <XAxis
                          dataKey="project_code"
                          tick={{ fill: chartAxisColor, fontSize: 12 }}
                          axisLine={{ stroke: chartGridColor }}
                          tickLine={false}
                        />
                        <YAxis
                          tickFormatter={(v: number) => formatCompactIDR(v)}
                          tick={{ fill: chartAxisColor, fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                          width={84}
                        />
                        <Tooltip
                          cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(9,7,79,0.04)' }}
                          contentStyle={{
                            backgroundColor: isDark ? '#252528' : '#FFFFFF',
                            border: `1px solid ${isDark ? '#4D4D58' : '#D5D7DD'}`,
                            borderRadius: '10px',
                            color: isDark ? '#E0E0E0' : '#1C1C1C',
                            fontSize: '12px',
                          }}
                          formatter={(v: unknown) => formatIDR(Number(v) || 0)}
                        />
                        <Bar dataKey="budget_rab" name="Plan (RAB)" fill={primaryBar} maxBarSize={44} radius={[6, 6, 0, 0]} />
                        <Bar dataKey="actual_cost" name="Aktual" fill={actualBar} maxBarSize={44} radius={[6, 6, 0, 0]} />
                        <Bar dataKey="commitment" name="Komitmen PO" fill={commitBar} maxBarSize={44} radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-border overflow-hidden">
                {projectCostRows.length === 0 ? (
                  <div className="p-6">
                    <EmptyState
                      title="Daftar WBS Project Cost kosong"
                      description="Belum ada proyek aktif yang dapat dihitung serapan anggarannya."
                    />
                  </div>
                ) : (
                  <Table pageSize={10}>
                    <TableHeader>
                      <tr>
                        <TableHead className="min-w-[240px]">Proyek &amp; WBS Root</TableHead>
                        <TableHead className="text-right">Plan (RAB)</TableHead>
                        <TableHead className="text-right">Aktual</TableHead>
                        <TableHead className="text-right">Komitmen PO</TableHead>
                        <TableHead className="text-right">Stok Proyek</TableHead>
                        <TableHead className="text-right">Sisa Anggaran</TableHead>
                        <TableHead>Status</TableHead>
                      </tr>
                    </TableHeader>
                    <TableBody>
                      {projectCostRows.map((row) => (
                        <TableRow
                          key={row.project_code}
                          role="button"
                          tabIndex={0}
                          onClick={() => navigate(`/businessintelligence/${encodeURIComponent(row.project_code)}`)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              navigate(`/businessintelligence/${encodeURIComponent(row.project_code)}`);
                            }
                          }}
                          className="cursor-pointer"
                        >
                          <TableCell className="min-w-[240px]">
                            <div className="font-mono-num text-xs font-semibold text-primary whitespace-nowrap">
                              {row.project_code} &middot; {row.wbs_root}
                            </div>
                            <div className="font-medium text-foreground mt-0.5">{row.project_name}</div>
                          </TableCell>
                          <TableCell className="text-right font-mono-num whitespace-nowrap">{formatIDR(row.budget_rab)}</TableCell>
                          <TableCell className="text-right font-mono-num whitespace-nowrap">{formatIDR(row.actual_cost)}</TableCell>
                          <TableCell className="text-right font-mono-num whitespace-nowrap">{formatIDR(row.commitment)}</TableCell>
                          <TableCell className="text-right font-mono-num whitespace-nowrap">{formatIDR(row.stockAlloc)}</TableCell>
                          <TableCell
                            className={`text-right font-mono-num font-semibold whitespace-nowrap ${
                              row.remaining < 0 ? 'text-[var(--status-danger-fg)]' : 'text-[var(--status-success-fg)]'
                            }`}
                          >
                            {formatIDR(row.remaining)}
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={row.status} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: Progres & Jadwal Proyek (Project Network Graph) */}
          {activeTab === 'network' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-foreground m-0">
                    Project Network Graph &amp; Decision Points
                  </h2>
                  <p className="text-xs text-muted-foreground m-0 mt-0.5">
                    Visualisasi jaringan fase proyek, decision point, dan milestone berdasarkan progres aktual proyek.
                  </p>
                </div>
                {projects.length > 0 && (
                  <div className="w-full sm:w-64 shrink-0">
                    <Select
                      aria-label="Pilih Proyek"
                      value={activeProject?.project_code || ''}
                      onChange={(e) => setSelectedProjectCode(e.target.value)}
                      className="font-mono-num text-xs"
                    >
                      {projects.map((p) => (
                        <option key={p.project_code} value={p.project_code}>
                          {p.project_code} - {p.project_name} ({p.progress_pct}%)
                        </option>
                      ))}
                    </Select>
                  </div>
                )}
              </div>

              {!activeProject ? (
                <EmptyState
                  title="Belum ada proyek untuk dipetakan"
                  description="Buat proyek pada modul Project System agar jaringan WBS dan milestone tampil di sini."
                />
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted/45 border border-border/70 px-4 py-3 text-xs">
                    <div>
                      <span className="font-mono-num font-semibold text-primary">{activeProject.project_code}</span>
                      <span className="mx-2 text-muted-foreground">•</span>
                      <span className="font-semibold text-foreground">{activeProject.project_name}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono-num text-muted-foreground">
                        WBS Root: <strong className="text-foreground">{activeProject.wbs_root}</strong>
                      </span>
                      <Badge variant={activeProject.progress_pct >= 80 ? 'success' : 'info'}>
                        Progres {activeProject.progress_pct}%
                      </Badge>
                    </div>
                  </div>

                  {/* Connected Project Network Graph */}
                  <div className="overflow-x-auto pb-2">
                    <div className="flex items-stretch gap-3 min-w-[760px]">
                      {networkStages.map((node, idx) => (
                        <React.Fragment key={node.code}>
                          <div className="flex-1 rounded-xl border border-border bg-background p-4 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono-num text-[11px] font-semibold text-muted-foreground">
                                {node.code}
                              </span>
                              <StatusBadge status={node.state} />
                            </div>
                            <div className="text-xs font-semibold text-foreground">{node.name}</div>
                            <div className="text-[11px] text-muted-foreground">{node.type}</div>
                          </div>
                          {idx < networkStages.length - 1 && (
                            <div className="flex items-center text-muted-foreground shrink-0" aria-hidden="true">
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className="w-5 h-5">
                                <path d="M5 12h14" />
                                <path d="m13 6 6 6-6 6" />
                              </svg>
                            </div>
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 3: Kapasitas & Jam Kerja Sumber Daya (CATS / HCM) */}
          {activeTab === 'capacity' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-foreground m-0">
                    Alokasi Peran &amp; Jam Kerja Sumber Daya (CATS / HCM Roll-Up)
                  </h2>
                  <p className="text-xs text-muted-foreground m-0 mt-0.5">
                    Agregasi kapasitas bulanan (160 jam/karyawan aktif), jam tercatat, dan beban SDM per departemen.
                  </p>
                </div>
                <span className="text-xs font-mono-num text-muted-foreground">
                  Total Personel: <strong className="text-foreground">{employees.length} orang</strong>
                </span>
              </div>

              <div className="rounded-xl border border-border overflow-hidden">
                {capacityRows.length === 0 ? (
                  <div className="p-6">
                    <EmptyState
                      title="Belum ada data karyawan aktif (HCM)"
                      description="Tambahkan data personel pada modul HCM untuk menghitung kapasitas jam kerja proyek."
                    />
                  </div>
                ) : (
                  <Table pageSize={10}>
                    <TableHeader>
                      <tr>
                        <TableHead>Departemen / Peran Portofolio</TableHead>
                        <TableHead className="text-right">Jumlah Personel</TableHead>
                        <TableHead className="text-right">Kapasitas (Jam/Bln)</TableHead>
                        <TableHead className="text-right">Jam Tercatat (CATS)</TableHead>
                        <TableHead className="text-right">Utilisasi</TableHead>
                        <TableHead className="text-right">Beban SDM Bulanan</TableHead>
                      </tr>
                    </TableHeader>
                    <TableBody>
                      {capacityRows.map((row) => (
                        <TableRow key={row.department}>
                          <TableCell className="font-medium text-foreground">{row.department}</TableCell>
                          <TableCell className="text-right font-mono-num">{row.headcount} org</TableCell>
                          <TableCell className="text-right font-mono-num">{row.capacityHours} jam</TableCell>
                          <TableCell className="text-right font-mono-num font-semibold">{row.loggedHours} jam</TableCell>
                          <TableCell className="text-right font-mono-num">
                            <Badge variant={row.utilPct >= 85 ? 'success' : 'warning'}>{row.utilPct}%</Badge>
                          </TableCell>
                          <TableCell className="text-right font-mono-num">{formatIDR(row.monthlyPayroll)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: Risiko & Variansi Portofolio (Threshold Variance) */}
          {activeTab === 'risk' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h2 className="text-sm font-semibold text-foreground m-0">
                    Pemantauan Deviasi Biaya/Jadwal &amp; Risiko Portofolio
                  </h2>
                  <p className="text-xs text-muted-foreground m-0 mt-0.5">
                    Sesuaikan ambang batas variansi untuk mendeteksi proyek atau cost center yang berisiko over-budget.
                  </p>
                </div>
                <div className="flex items-end gap-3 shrink-0">
                  <div className="w-32">
                    <Label htmlFor="bi-warn-pct">Warning (%)</Label>
                    <Input
                      id="bi-warn-pct"
                      type="number"
                      min={1}
                      max={100}
                      value={warnThresholdPct}
                      onChange={(e) => setWarnThresholdPct(Math.max(1, Number(e.target.value) || 10))}
                      className="font-mono-num"
                    />
                  </div>
                  <div className="w-32">
                    <Label htmlFor="bi-crit-pct">Critical (%)</Label>
                    <Input
                      id="bi-crit-pct"
                      type="number"
                      min={1}
                      max={100}
                      value={critThresholdPct}
                      onChange={(e) => setCritThresholdPct(Math.max(warnThresholdPct + 1, Number(e.target.value) || 20))}
                      className="font-mono-num"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-border overflow-hidden">
                {portfolioRisks.length === 0 ? (
                  <div className="p-6">
                    <EmptyState
                      title="Belum ada objek portofolio untuk dievaluasi"
                      description="Tambahkan proyek atau cost center untuk memantau variansi biaya."
                    />
                  </div>
                ) : (
                  <Table pageSize={10}>
                    <TableHeader>
                      <tr>
                        <TableHead>Objek Portofolio</TableHead>
                        <TableHead>Tipe</TableHead>
                        <TableHead className="text-right">Anggaran (Plan)</TableHead>
                        <TableHead className="text-right">Aktual</TableHead>
                        <TableHead className="text-right">Variansi (%)</TableHead>
                        <TableHead>Risiko</TableHead>
                        <TableHead>Catatan Analisis</TableHead>
                      </tr>
                    </TableHeader>
                    <TableBody>
                      {portfolioRisks.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell>
                            <div className="font-mono-num text-xs font-semibold text-primary">{item.code}</div>
                            <div className="font-medium text-foreground">{item.name}</div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary">{item.objectType}</Badge>
                          </TableCell>
                          <TableCell className="text-right font-mono-num whitespace-nowrap">{formatIDR(item.plan)}</TableCell>
                          <TableCell className="text-right font-mono-num whitespace-nowrap">{formatIDR(item.actual)}</TableCell>
                          <TableCell className="text-right font-mono-num font-semibold whitespace-nowrap">
                            {item.variancePct > 0 ? `+${item.variancePct}%` : `${item.variancePct}%`}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                item.severity === 'HIGH'
                                  ? 'destructive'
                                  : item.severity === 'MEDIUM'
                                    ? 'warning'
                                    : 'success'
                              }
                            >
                              {item.severity}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">{item.note}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: Dokumen Laporan Eksternal (BI Platform - Supabase Backed) */}
          {activeTab === 'external' && (
            <div className="space-y-4">
              {biQuery.loading && !biQuery.data && <LoadingSkeleton rows={4} />}
              {!biQuery.loading && biQuery.error && !biQuery.data && (
                <ErrorState
                  title="Gagal Memuat Dokumen BI Eksternal dari Supabase"
                  message={biQuery.error}
                  onRetry={() => void biQuery.reload()}
                />
              )}

              {(!biQuery.loading || biQuery.data) && !biQuery.error && (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Input
                        value={reportSearch}
                        onChange={(e) => setReportSearch(e.target.value)}
                        placeholder="Cari kode dokumen, judul, atau BI platform..."
                        className="w-64"
                      />
                      <Select
                        aria-label="Filter Format Dokumen"
                        value={formatFilter}
                        onChange={(e) => setFormatFilter(e.target.value)}
                        className="w-36"
                      >
                        <option value="ALL">Semua Format</option>
                        <option value="PDF">PDF</option>
                        <option value="XLSX">XLSX</option>
                        <option value="CSV">CSV</option>
                        <option value="WEBI">Web Intelligence</option>
                      </Select>
                    </div>
                    <Button type="button" size="sm" onClick={() => navigate('/businessintelligence/create?mode=external')}>
                      + Tambah Dokumen Eksternal
                    </Button>
                  </div>

                  <div className="rounded-xl border border-border overflow-hidden">
                    {filteredBiReports.length === 0 ? (
                      <div className="p-6">
                        <EmptyState
                          title="Belum ada dokumen laporan BI terjadwal di Supabase"
                          description="Buat jadwal laporan PDF, XLSX, CSV, atau SAP Web Intelligence lengkap dengan filter prompts."
                          action={
                            <Button type="button" size="sm" onClick={() => navigate('/businessintelligence/create?mode=external')}>
                              + Tambah Dokumen Eksternal
                            </Button>
                          }
                        />
                      </div>
                    ) : (
                      <Table pageSize={10}>
                        <TableHeader>
                          <tr>
                            <TableHead>Kode &amp; Judul Dokumen</TableHead>
                            <TableHead>Format &amp; Platform</TableHead>
                            <TableHead>Parameter Prompts</TableHead>
                            <TableHead>Jadwal &amp; Eksekusi</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Aksi</TableHead>
                          </tr>
                        </TableHeader>
                        <TableBody>
                          {filteredBiReports.map((rep) => (
                            <TableRow key={rep.id}>
                              <TableCell>
                                <div className="font-mono-num text-xs font-semibold text-primary">{rep.report_code}</div>
                                <div className="font-medium text-foreground">{rep.title}</div>
                              </TableCell>
                              <TableCell>
                                <Badge variant="info">{rep.format}</Badge>
                                <div className="text-xs text-muted-foreground mt-1">{rep.platform_source}</div>
                              </TableCell>
                              <TableCell className="font-mono-num text-xs text-muted-foreground whitespace-nowrap">
                                Co {rep.prompts.companyCode} • FY {rep.prompts.fiscalYear} • {rep.prompts.projectCode} • {rep.prompts.period}
                              </TableCell>
                              <TableCell className="text-xs whitespace-nowrap">
                                <div className="font-medium text-foreground">{rep.schedule}</div>
                                <div className="font-mono-num text-muted-foreground">
                                  {rep.last_run_at ? formatTimestamp(rep.last_run_at) : '-'}
                                </div>
                              </TableCell>
                              <TableCell>
                                <StatusBadge status={rep.status} />
                              </TableCell>
                              <TableCell className="text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleExportReportCsv(rep)}
                                  >
                                    Unduh
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="destructive"
                                    onClick={() => void handleDeleteBiReport(rep.id, rep.report_code)}
                                  >
                                    Hapus
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </>
      )}
    </Card>
  );
};

export default ListPage;
