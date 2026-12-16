import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '@/context/AuthContext';
import { useErpQuery } from '@/hooks/use-erp-query';
import { useUIStore } from '@/stores';
import { apiRequest, formatCompactIDR, formatIDR } from '@/lib/api';
import type { DashboardSummary } from '@/types/erp';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input, Label, Select } from '@/components/ui/form-controls';
import { haloToast } from '@/components/ui/halo-toast';
import { MorphButton, useMorphAction } from '@/components/ui/morph-button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';
import {
  CATALOG_OPTIONS,
  DATA_SOURCE_OPTIONS,
  DIMENSION_OPTIONS,
  DRILLDOWN_ROUTES,
  evaluateKpiHealth,
  formatKpiMetric,
  resolveLiveMeasureValue,
  type ChartType,
  type DataSourceType,
  type GoalType,
  type KpiItem,
  type KpiWorkspaceResponse,
  type RefreshInterval,
  type ScalingFactor,
  type TileType,
  type VisualizationType,
} from '../stores/kpiStore';

type DetailTab = 'definition' | 'evaluation' | 'drilldown' | 'tile';

export const DetailEditPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { token } = useAuth();
  const navigate = useNavigate();
  const theme = useUIStore((s) => s.theme);
  const isDark = theme === 'dark';

  const kpiQuery = useErpQuery<KpiWorkspaceResponse>('/api/kpi', 'Gagal memuat detail KPI dari Supabase');
  const summaryQuery = useErpQuery<DashboardSummary>('/api/dashboard', 'Gagal memuat data aktual KPI');

  const groups = kpiQuery.data?.groups || [];
  const kpis = kpiQuery.data?.kpis || [];
  const summary = summaryQuery.data;

  const current = useMemo(() => kpis.find((item) => item.id === id) || null, [kpis, id]);

  const [activeTab, setActiveTab] = useState<DetailTab>('definition');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<KpiItem | null>(current);
  const saveMorph = useMorphAction();

  useEffect(() => {
    setDraft(current);
    setEditing(false);
  }, [current]);

  const drillDownRows = useMemo(() => {
    if (!summary || !draft) return [];
    if (draft.measure_binding === 'inventory_value' || draft.measure_binding === 'low_stock_count') {
      return summary.low_stock_items.map((m) => ({
        key: m.material_code,
        dimension: `${m.material_code} (${m.warehouse})`,
        label: m.material_name,
        value: draft.measure_binding === 'low_stock_count' ? m.stock_qty : m.stock_qty * m.unit_cost,
        reference: `Min ${m.reorder_point} ${m.uom}`,
      }));
    }
    if (draft.measure_binding === 'ar_balance') {
      return summary.credit_alerts.map((c) => ({
        key: c.customer_code,
        dimension: `${c.customer_code} (${c.city})`,
        label: c.customer_name,
        value: c.ar_balance,
        reference: `Limit ${formatCompactIDR(c.credit_limit)}`,
      }));
    }
    return summary.recent_journals.slice(0, 6).map((j) => ({
      key: j.journal_no,
      dimension: j.posting_date.slice(0, 10),
      label: `${j.journal_no} - ${j.description}`,
      value: j.total_debit,
      reference: j.source_module,
    }));
  }, [summary, draft]);

  if (kpiQuery.loading && !kpiQuery.data) return <LoadingSkeleton rows={4} />;
  if (!kpiQuery.loading && kpiQuery.error && !kpiQuery.data) {
    return (
      <ErrorState
        title="Gagal Memuat Detail KPI dari Supabase"
        message={kpiQuery.error}
        onRetry={() => void kpiQuery.reload()}
      />
    );
  }
  if (!current || !draft) {
    return (
      <Card className="rounded-2xl p-6 space-y-4">
        <EmptyState
          title="Definisi KPI Tidak Ditemukan"
          description="Indikator KPI atau Report yang diminta tidak tersedia."
          action={
            <Button type="button" onClick={() => navigate('/managementkpi')}>
              Kembali ke Management KPI
            </Button>
          }
        />
      </Card>
    );
  }

  const groupName = groups.find((g) => g.id === draft.group_id)?.name || 'Unassigned';
  const liveActual = resolveLiveMeasureValue(summary, draft.measure_binding);
  const health = evaluateKpiHealth(liveActual, draft);

  const handleSave = async () => {
    try {
      const updated = await saveMorph.run(() =>
        apiRequest<KpiItem>(`/api/kpi/definitions/${encodeURIComponent(current.id)}`, token, {
          method: 'PATCH',
          body: JSON.stringify(draft),
        })
      );
      if (updated) {
        kpiQuery.invalidate(['/api/kpi']);
        await kpiQuery.reload();
        setEditing(false);
        haloToast.success(`Perubahan ${updated.code} Disimpan`, 'Data diperbarui di database Supabase.');
      }
    } catch (err) {
      haloToast.error('Gagal Menyimpan Perubahan', err instanceof Error ? err.message : 'Terjadi kesalahan.');
    }
  };

  const handleDuplicate = async () => {
    try {
      const copy = await apiRequest<KpiItem>(
        `/api/kpi/definitions/${encodeURIComponent(current.id)}/duplicate`,
        token,
        { method: 'POST' }
      );
      kpiQuery.invalidate(['/api/kpi']);
      await kpiQuery.reload();
      haloToast.success('Salinan Dibuat', `Membuka salinan ${copy.code} dari Supabase.`);
      navigate(`/managementkpi/${encodeURIComponent(copy.id)}`);
    } catch (err) {
      haloToast.error('Gagal Menyalin KPI', err instanceof Error ? err.message : 'Terjadi kesalahan.');
    }
  };

  const handleTransport = async () => {
    try {
      await apiRequest<KpiItem>(
        `/api/kpi/definitions/${encodeURIComponent(current.id)}/transport`,
        token,
        { method: 'POST' }
      );
      kpiQuery.invalidate(['/api/kpi']);
      await kpiQuery.reload();
      haloToast.info(`Transport ${draft.code}`, 'Status diperbarui ke TRANSPORTED di Supabase.');
    } catch (err) {
      haloToast.error('Gagal Transport KPI', err instanceof Error ? err.message : 'Terjadi kesalahan.');
    }
  };

  const handleDrillDownNavigate = () => {
    const query = draft.preserve_filter_context
      ? `?company=${encodeURIComponent(draft.default_filters.companyCode)}&fy=${encodeURIComponent(draft.default_filters.fiscalYear)}&plant=${encodeURIComponent(draft.default_filters.plant)}&period=${encodeURIComponent(draft.default_filters.period)}`
      : '';
    haloToast.info(
      'Navigasi Drill-Down',
      `Membuka ${draft.drill_down_route} dengan konteks filter ${draft.default_filters.companyCode}/${draft.default_filters.period}.`
    );
    navigate(`${draft.drill_down_route}${query}`);
  };

  const chartAxisColor = isDark ? '#A6AAB8' : '#525768';
  const chartGridColor = isDark ? '#36363D' : '#D5D7DD';
  const chartPrimaryColor = isDark ? '#E0EDFE' : '#09074F';
  const pieColors = isDark
    ? ['#E0EDFE', '#60A5FA', '#34D399', '#FBBF24', '#A78BFA']
    : ['#09074F', '#2563EB', '#146C43', '#B45309', '#6D28D9'];

  const ratioPct =
    draft.target_value > 0
      ? Math.min(100, Math.max(6, Math.round((liveActual / draft.target_value) * 100)))
      : health === 'GREEN'
        ? 100
        : health === 'YELLOW'
          ? 60
          : 25;

  return (
    <Card className="rounded-2xl p-6 space-y-6">
      {/* Header with Arrow Back + Status Badge right next to Title */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/managementkpi"
            aria-label="Kembali ke Management KPI"
            className="w-9 h-9 rounded-xl border border-border bg-background hover:bg-muted text-foreground inline-flex items-center justify-center shrink-0"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
              <path d="m12 19-7-7 7-7" />
              <path d="M19 12H5" />
            </svg>
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-semibold tracking-tight text-foreground m-0 truncate">
                {draft.title}
              </h1>
              <StatusBadge status={draft.status} />
              <Badge variant="secondary">{draft.kind}</Badge>
            </div>
            <p className="text-xs text-[var(--ink-secondary)] m-0">
              <span className="font-mono-num">{draft.code}</span> • Grup: {groupName} • Pemilik: {draft.owner}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button type="button" variant="outline" size="sm" onClick={() => void handleDuplicate()}>
            Salin
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => void handleTransport()}>
            Transport
          </Button>
          {editing ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setDraft(current);
                  setEditing(false);
                }}
              >
                Batal
              </Button>
              <MorphButton
                type="button"
                size="sm"
                status={saveMorph.status}
                onClick={() => void handleSave()}
                idleLabel="Simpan Perubahan"
                loadingLabel="Menyimpan..."
                successLabel="Tersimpan"
              />
            </>
          ) : (
            <Button type="button" size="sm" onClick={() => setEditing(true)}>
              Mode Ubah
            </Button>
          )}
        </div>
      </div>

      {/* 4 Structured Fiori Configuration Tabs */}
      <div className="overflow-x-auto pb-0.5">
        <div
          role="tablist"
          aria-label="Bagian Konfigurasi KPI"
          className="inline-flex items-center gap-1 rounded-xl bg-muted/60 border border-border/80 p-1 min-w-max"
        >
          {(
            [
              { key: 'definition', label: 'Definisi KPI' },
              { key: 'evaluation', label: 'Evaluations & Thresholds' },
              { key: 'drilldown', label: 'Reports & Drill-Down' },
              { key: 'tile', label: 'Applications / Launchpad Tile' },
            ] as Array<{ key: DetailTab; label: string }>
          ).map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.key)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'bg-transparent text-muted-foreground hover:text-foreground hover:bg-background/70'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: Definisi KPI */}
      {activeTab === 'definition' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="det-title">Judul Indikator</Label>
              <Input
                id="det-title"
                disabled={!editing}
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="det-group">Grup KPI</Label>
              <Select
                id="det-group"
                disabled={!editing}
                value={draft.group_id}
                onChange={(e) => setDraft({ ...draft, group_id: e.target.value })}
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.code} - {g.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="det-owner">Pemilik / Konteks</Label>
              <Input
                id="det-owner"
                disabled={!editing}
                value={draft.owner}
                onChange={(e) => setDraft({ ...draft, owner: e.target.value })}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="det-desc">Deskripsi Indikator</Label>
            <Input
              id="det-desc"
              disabled={!editing}
              value={draft.description}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="det-srctype">Tipe Data Source</Label>
              <Select
                id="det-srctype"
                disabled={!editing}
                value={draft.source_type}
                onChange={(e) => {
                  const next = e.target.value as DataSourceType;
                  setDraft({ ...draft, source_type: next, source_name: DATA_SOURCE_OPTIONS[next][0] });
                }}
              >
                <option value="CDS_VIEW">CDS View</option>
                <option value="ODATA_SERVICE">OData Service</option>
                <option value="ANALYTICS_QUERY">Custom Analytics Query</option>
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="det-srcname">CDS View / OData / Query</Label>
              <Select
                id="det-srcname"
                disabled={!editing}
                value={draft.source_name}
                onChange={(e) => setDraft({ ...draft, source_name: e.target.value })}
              >
                {DATA_SOURCE_OPTIONS[draft.source_type].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Measure Utama</Label>
              <div className="px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm font-medium">
                {draft.measure}
              </div>
            </div>
            <div>
              <Label>Dimensi Analisis Aktif</Label>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {DIMENSION_OPTIONS.map((dim) => {
                  const selected = draft.dimensions.includes(dim);
                  if (!editing && !selected) return null;
                  return (
                    <button
                      key={dim}
                      type="button"
                      disabled={!editing}
                      onClick={() => {
                        const next = selected
                          ? draft.dimensions.filter((d) => d !== dim)
                          : [...draft.dimensions, dim];
                        if (next.length > 0) setDraft({ ...draft, dimensions: next });
                      }}
                      className={`px-2.5 py-1 rounded-lg border text-xs font-mono-num ${selected
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-muted/60 text-muted-foreground border-border'
                        }`}
                    >
                      {dim}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
            <div>
              <Label>Company Code</Label>
              <Input
                disabled={!editing}
                value={draft.default_filters.companyCode}
                onChange={(e) =>
                  setDraft({ ...draft, default_filters: { ...draft.default_filters, companyCode: e.target.value } })
                }
                className="font-mono-num"
              />
            </div>
            <div>
              <Label>Fiscal Year</Label>
              <Input
                disabled={!editing}
                value={draft.default_filters.fiscalYear}
                onChange={(e) =>
                  setDraft({ ...draft, default_filters: { ...draft.default_filters, fiscalYear: e.target.value } })
                }
                className="font-mono-num"
              />
            </div>
            <div>
              <Label>Plant</Label>
              <Input
                disabled={!editing}
                value={draft.default_filters.plant}
                onChange={(e) =>
                  setDraft({ ...draft, default_filters: { ...draft.default_filters, plant: e.target.value } })
                }
                className="font-mono-num"
              />
            </div>
            <div>
              <Label>Period</Label>
              <Input
                disabled={!editing}
                value={draft.default_filters.period}
                onChange={(e) =>
                  setDraft({ ...draft, default_filters: { ...draft.default_filters, period: e.target.value } })
                }
                className="font-mono-num"
              />
            </div>
            <div>
              <Label>Semantic Object</Label>
              <Input
                disabled={!editing}
                value={draft.semantic_object}
                onChange={(e) => setDraft({ ...draft, semantic_object: e.target.value })}
                className="font-mono-num"
              />
            </div>
            <div>
              <Label>Semantic Action</Label>
              <Input
                disabled={!editing}
                value={draft.semantic_action}
                onChange={(e) => setDraft({ ...draft, semantic_action: e.target.value })}
                className="font-mono-num"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Evaluations & Thresholds */}
      {activeTab === 'evaluation' && (
        <div className="space-y-5">
          <div className="rounded-xl bg-muted/50 border border-border/70 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="text-xs text-muted-foreground">
                  Nilai Aktual Live ({draft.eval_region} • {draft.eval_period})
                </div>
                <div className="text-2xl font-semibold font-mono-num text-foreground mt-0.5">
                  {formatKpiMetric(liveActual, draft)}
                </div>
              </div>
              <Badge variant={health === 'GREEN' ? 'success' : health === 'YELLOW' ? 'warning' : 'destructive'}>
                {health === 'GREEN'
                  ? 'HIJAU - SESUAI TARGET'
                  : health === 'YELLOW'
                    ? 'KUNING - DALAM TOLERANSI'
                    : 'MERAH - DEVIASI KRITIS'}
              </Badge>
            </div>
            <div className="h-2.5 w-full rounded-full bg-border overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${health === 'GREEN'
                  ? 'bg-[var(--status-success-fg)]'
                  : health === 'YELLOW'
                    ? 'bg-[var(--status-warn-fg)]'
                    : 'bg-[var(--status-danger-fg)]'
                  }`}
                style={{ width: `${ratioPct}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <Label>Wilayah / Unit Evaluasi</Label>
              <Input
                disabled={!editing}
                value={draft.eval_region}
                onChange={(e) => setDraft({ ...draft, eval_region: e.target.value })}
              />
            </div>
            <div>
              <Label>Periode Evaluasi</Label>
              <Input
                disabled={!editing}
                value={draft.eval_period}
                onChange={(e) => setDraft({ ...draft, eval_period: e.target.value })}
              />
            </div>
            <div>
              <Label>Goal Type</Label>
              <Select
                disabled={!editing}
                value={draft.goal_type}
                onChange={(e) => setDraft({ ...draft, goal_type: e.target.value as GoalType })}
              >
                <option value="MAXIMIZING">Maximizing</option>
                <option value="MINIMIZING">Minimizing</option>
                <option value="TARGET_RANGE">Target Range</option>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <Label>Target (Hijau)</Label>
              <Input
                type="number"
                disabled={!editing}
                value={draft.target_value}
                onChange={(e) => setDraft({ ...draft, target_value: Number(e.target.value) || 0 })}
                className="font-mono-num"
              />
            </div>
            <div>
              <Label>Tolerance / Warning (Kuning)</Label>
              <Input
                type="number"
                disabled={!editing}
                value={draft.warning_threshold}
                onChange={(e) => setDraft({ ...draft, warning_threshold: Number(e.target.value) || 0 })}
                className="font-mono-num"
              />
            </div>
            <div>
              <Label>Deviation / Critical (Merah)</Label>
              <Input
                type="number"
                disabled={!editing}
                value={draft.critical_threshold}
                onChange={(e) => setDraft({ ...draft, critical_threshold: Number(e.target.value) || 0 })}
                className="font-mono-num"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <Label>Scaling Factor</Label>
              <Select
                disabled={!editing}
                value={draft.scaling_factor}
                onChange={(e) => setDraft({ ...draft, scaling_factor: e.target.value as ScalingFactor })}
              >
                <option value="AUTO">Auto</option>
                <option value="NONE">None</option>
                <option value="K">K (Ribuan)</option>
                <option value="M">M (Juta / Miliar)</option>
                <option value="B">B (Miliar)</option>
              </Select>
            </div>
            <div>
              <Label>Unit / UoM</Label>
              <Input
                disabled={!editing}
                value={draft.unit}
                onChange={(e) => setDraft({ ...draft, unit: e.target.value })}
                className="font-mono-num"
              />
            </div>
            <div>
              <Label>Format Desimal</Label>
              <Select
                disabled={!editing}
                value={String(draft.decimal_places)}
                onChange={(e) => setDraft({ ...draft, decimal_places: Number(e.target.value) as 0 | 1 | 2 })}
              >
                <option value="0">0 Desimal</option>
                <option value="1">1 Desimal</option>
                <option value="2">2 Desimal</option>
              </Select>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Reports & Drill-Down Visualization */}
      {activeTab === 'drilldown' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div>
              <Label>Mode Visualisasi</Label>
              <Select
                disabled={!editing}
                value={draft.visualization_type}
                onChange={(e) => setDraft({ ...draft, visualization_type: e.target.value as VisualizationType })}
              >
                <option value="CHART_TABLE">Kombinasi Grafik + Tabel</option>
                <option value="CHART_ONLY">Grafik Saja</option>
                <option value="TABLE_ONLY">Tabel Saja</option>
              </Select>
            </div>
            <div>
              <Label>Tipe Grafik</Label>
              <Select
                disabled={!editing}
                value={draft.chart_type}
                onChange={(e) => setDraft({ ...draft, chart_type: e.target.value as ChartType })}
              >
                <option value="BAR">Bar Chart</option>
                <option value="LINE">Line Chart</option>
                <option value="PIE">Pie Chart</option>
              </Select>
            </div>
            <div className="flex items-center justify-end">
              <Button type="button" onClick={handleDrillDownNavigate}>
                Buka Aplikasi Fiori (
                {DRILLDOWN_ROUTES.find((r) => r.route === draft.drill_down_route)?.label || draft.drill_down_route})
              </Button>
            </div>
          </div>

          {draft.visualization_type !== 'TABLE_ONLY' && (
            <div className="rounded-xl border border-border p-4 h-[260px]">
              {drillDownRows.length === 0 ? (
                <EmptyState
                  title="Belum ada data seri untuk grafik"
                  description="Lakukan transaksi operasional agar data drill-down muncul otomatis."
                />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  {draft.chart_type === 'LINE' ? (
                    <LineChart data={drillDownRows} margin={{ top: 8, right: 16, left: 4, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} vertical={false} />
                      <XAxis dataKey="dimension" tick={{ fill: chartAxisColor, fontSize: 11 }} />
                      <YAxis tickFormatter={(v: number) => formatCompactIDR(v)} tick={{ fill: chartAxisColor, fontSize: 11 }} width={80} />
                      <Tooltip formatter={(v: unknown) => formatIDR(Number(v) || 0)} />
                      <Line type="monotone" dataKey="value" stroke={chartPrimaryColor} strokeWidth={2.5} dot={{ r: 4 }} />
                    </LineChart>
                  ) : draft.chart_type === 'PIE' ? (
                    <PieChart>
                      <Pie data={drillDownRows} dataKey="value" nameKey="dimension" cx="50%" cy="50%" innerRadius={48} outerRadius={84}>
                        {drillDownRows.map((entry, idx) => (
                          <Cell key={entry.key} fill={pieColors[idx % pieColors.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v: unknown) => formatIDR(Number(v) || 0)} />
                    </PieChart>
                  ) : (
                    <BarChart data={drillDownRows} margin={{ top: 8, right: 16, left: 4, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} vertical={false} />
                      <XAxis dataKey="dimension" tick={{ fill: chartAxisColor, fontSize: 11 }} />
                      <YAxis tickFormatter={(v: number) => formatCompactIDR(v)} tick={{ fill: chartAxisColor, fontSize: 11 }} width={80} />
                      <Tooltip formatter={(v: unknown) => formatIDR(Number(v) || 0)} />
                      <Bar dataKey="value" fill={chartPrimaryColor} radius={[6, 6, 0, 0]} />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              )}
            </div>
          )}

          {draft.visualization_type !== 'CHART_ONLY' && (
            <div className="rounded-xl border border-border overflow-hidden">
              <Table paginate={false}>
                <TableHeader>
                  <tr>
                    <TableHead>Dimensi</TableHead>
                    <TableHead>Keterangan Objek</TableHead>
                    <TableHead>Konteks / Referensi</TableHead>
                    <TableHead className="text-right">Nilai Aktual</TableHead>
                  </tr>
                </TableHeader>
                <TableBody>
                  {drillDownRows.map((row) => (
                    <TableRow key={row.key}>
                      <TableCell className="font-mono-num text-xs font-semibold">{row.dimension}</TableCell>
                      <TableCell className="text-sm">{row.label}</TableCell>
                      <TableCell className="font-mono-num text-xs text-muted-foreground">{row.reference}</TableCell>
                      <TableCell className="text-right font-mono-num font-semibold">
                        {formatKpiMetric(row.value, draft)}
                      </TableCell>
                    </TableRow>
                  ))}
                  {drillDownRows.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-6 text-muted-foreground">
                        Tidak ada baris drill-down tersedia.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Applications / Launchpad Tiles & SAC */}
      {activeTab === 'tile' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Label>Tipe Tile</Label>
                <Select
                  disabled={!editing}
                  value={draft.tile_type}
                  onChange={(e) => setDraft({ ...draft, tile_type: e.target.value as TileType })}
                >
                  <option value="NUMERIC">Numeric Tile</option>
                  <option value="COMPARISON">Comparison Tile</option>
                  <option value="TREND">Trend Tile</option>
                  <option value="REPORT">Report-Based Tile</option>
                </Select>
              </div>
              <div>
                <Label>Catalog Tujuan</Label>
                <Select
                  disabled={!editing}
                  value={draft.target_catalog}
                  onChange={(e) => setDraft({ ...draft, target_catalog: e.target.value })}
                >
                  {CATALOG_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Frekuensi Refresh</Label>
                <Select
                  disabled={!editing}
                  value={draft.refresh_interval}
                  onChange={(e) => setDraft({ ...draft, refresh_interval: e.target.value as RefreshInterval })}
                >
                  <option value="REALTIME">Real-Time</option>
                  <option value="5M">Setiap 5 Menit</option>
                  <option value="15M">Setiap 15 Menit</option>
                  <option value="DAILY">Harian</option>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Judul Tile</Label>
                <Input
                  disabled={!editing}
                  value={draft.tile_title}
                  onChange={(e) => setDraft({ ...draft, tile_title: e.target.value })}
                />
              </div>
              <div>
                <Label>Sub-Header / Varian</Label>
                <Input
                  disabled={!editing}
                  value={draft.tile_subtitle}
                  onChange={(e) => setDraft({ ...draft, tile_subtitle: e.target.value })}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-5 pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-foreground">
                <input
                  type="checkbox"
                  disabled={!editing}
                  checked={draft.tile_published}
                  onChange={(e) => setDraft({ ...draft, tile_published: e.target.checked })}
                />
                Publikasikan ke Fiori Launchpad
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-foreground">
                <input
                  type="checkbox"
                  disabled={!editing}
                  checked={draft.sac_enabled}
                  onChange={(e) => setDraft({ ...draft, sac_enabled: e.target.checked })}
                />
                Integrasi SAP Analytics Cloud (SAC)
              </label>
            </div>

            {draft.sac_enabled && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <Label>SAC Story ID</Label>
                  <Input
                    disabled={!editing}
                    value={draft.sac_story_id}
                    onChange={(e) => setDraft({ ...draft, sac_story_id: e.target.value })}
                    className="font-mono-num"
                  />
                </div>
                <div>
                  <Label>SAC Tenant URL</Label>
                  <Input
                    disabled={!editing}
                    value={draft.sac_tenant_url}
                    onChange={(e) => setDraft({ ...draft, sac_tenant_url: e.target.value })}
                  />
                </div>
              </div>
            )}
          </div>

          <aside className="lg:col-span-4 rounded-xl bg-muted/50 border border-border/70 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-foreground">Live Tile Launchpad</span>
              <Badge variant={draft.tile_published ? 'success' : 'secondary'}>
                {draft.tile_published ? 'PUBLISHED' : 'UNPUBLISHED'}
              </Badge>
            </div>
            <div className="rounded-xl bg-card border border-border p-4 space-y-2.5">
              <div className="text-sm font-semibold text-foreground">{draft.tile_title}</div>
              <div className="text-xs text-muted-foreground">{draft.tile_subtitle}</div>
              <div
                className={`text-2xl font-semibold font-mono-num ${health === 'GREEN'
                  ? 'text-[var(--status-success-fg)]'
                  : health === 'YELLOW'
                    ? 'text-[var(--status-warn-fg)]'
                    : 'text-[var(--status-danger-fg)]'
                  }`}
              >
                {formatKpiMetric(liveActual, draft)}
              </div>
              <div className="text-xs font-mono-num text-muted-foreground flex justify-between">
                <span>
                  #{draft.semantic_object}-{draft.semantic_action}
                </span>
                <span>{draft.refresh_interval}</span>
              </div>
            </div>
            {draft.sac_enabled && (
              <div className="text-xs text-muted-foreground space-y-1">
                <div className="font-semibold text-foreground">SAP Analytics Cloud Story</div>
                <div className="font-mono-num">{draft.sac_story_id || '-'}</div>
              </div>
            )}
          </aside>
        </div>
      )}
    </Card>
  );
};

export default DetailEditPage;
