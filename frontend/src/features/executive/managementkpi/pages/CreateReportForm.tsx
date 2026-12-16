import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { apiRequest } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input, Label, Select } from '@/components/ui/form-controls';
import { haloToast } from '@/components/ui/halo-toast';
import { MorphButton, useMorphAction } from '@/components/ui/morph-button';
import { EmptyState } from '@/components/UiStates';
import {
  CATALOG_OPTIONS,
  DATA_SOURCE_OPTIONS,
  DIMENSION_OPTIONS,
  DRILLDOWN_ROUTES,
  MEASURE_OPTIONS,
  type ChartType,
  type DataSourceType,
  type KpiGroup,
  type KpiItem,
  type KpiStatus,
  type MeasureBinding,
  type RefreshInterval,
  type VisualizationType,
} from '../stores/kpiStore';

interface CreateReportFormProps {
  groups: KpiGroup[];
  initialGroupId: string;
  onCreated: () => void;
}

const VIZ_LABEL: Record<VisualizationType, string> = {
  CHART_TABLE: 'Grafik + Tabel',
  CHART_ONLY: 'Grafik Saja',
  TABLE_ONLY: 'Tabel Saja',
};

const CHART_LABEL: Record<ChartType, string> = {
  BAR: 'Bar Chart',
  LINE: 'Line Chart',
  PIE: 'Pie Chart',
};

export const CreateReportForm: React.FC<CreateReportFormProps> = ({
  groups,
  initialGroupId,
  onCreated,
}) => {
  const { token } = useAuth();
  const navigate = useNavigate();
  const submitMorph = useMorphAction();

  // Identitas Laporan
  const [groupId, setGroupId] = useState(initialGroupId || groups[0]?.id || '');
  const [status, setStatus] = useState<KpiStatus>('ACTIVE');
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [owner, setOwner] = useState('');

  // Query Sumber, Multi-Dimensi & Filter Bawaan
  const [sourceType, setSourceType] = useState<DataSourceType>('ANALYTICS_QUERY');
  const [sourceName, setSourceName] = useState(DATA_SOURCE_OPTIONS.ANALYTICS_QUERY[0]);
  const [measureBinding, setMeasureBinding] = useState<MeasureBinding>('ar_balance');
  const [dimensions, setDimensions] = useState<string[]>(['CompanyCode', 'CustomerSegment', 'FiscalPeriod']);
  const [companyCode, setCompanyCode] = useState('1000');
  const [fiscalYear, setFiscalYear] = useState('2026');
  const [plant, setPlant] = useState('ALL');
  const [period, setPeriod] = useState('Q4-2026');

  // Visualisasi & Drill-Down Fiori
  const [visualizationType, setVisualizationType] = useState<VisualizationType>('CHART_TABLE');
  const [chartType, setChartType] = useState<ChartType>('BAR');
  const [drillDownRoute, setDrillDownRoute] = useState(DRILLDOWN_ROUTES[1].route);
  const [preserveFilterContext, setPreserveFilterContext] = useState(true);

  // Publikasi Tile & SAP Analytics Cloud (SAC)
  const [tileTitle, setTileTitle] = useState('');
  const [tileSubtitle, setTileSubtitle] = useState('');
  const [targetCatalog, setTargetCatalog] = useState(CATALOG_OPTIONS[3]);
  const [refreshInterval, setRefreshInterval] = useState<RefreshInterval>('15M');
  const [semanticObject, setSemanticObject] = useState('AnalyticalReport');
  const [semanticAction, setSemanticAction] = useState('display');
  const [tilePublished, setTilePublished] = useState(true);
  const [sacEnabled, setSacEnabled] = useState(false);
  const [sacStoryId, setSacStoryId] = useState('');
  const [sacTenantUrl, setSacTenantUrl] = useState('');

  useEffect(() => {
    if (!groupId && groups.length > 0) setGroupId(groups[0].id);
  }, [groupId, groups]);

  const selectedMeasure = useMemo(
    () => MEASURE_OPTIONS.find((m) => m.binding === measureBinding) || MEASURE_OPTIONS[0],
    [measureBinding]
  );

  const selectedGroup = useMemo(
    () => groups.find((g) => g.id === groupId) || null,
    [groups, groupId]
  );

  const toggleDimension = (dim: string) => {
    setDimensions((prev) =>
      prev.includes(dim) ? (prev.length > 1 ? prev.filter((d) => d !== dim) : prev) : [...prev, dim]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !groupId) return;
    try {
      const created = await submitMorph.run(() =>
        apiRequest<KpiItem>('/api/kpi/definitions', token, {
          method: 'POST',
          body: JSON.stringify({
            code: code.trim().toUpperCase(),
            title: title.trim(),
            description: description.trim(),
            kind: 'REPORT',
            status,
            group_id: groupId,
            owner: owner.trim() || 'Analytics Team',
            source_type: sourceType,
            source_name: sourceName,
            measure: selectedMeasure.label,
            measure_binding: measureBinding,
            dimensions,
            default_filters: { companyCode, fiscalYear, plant, period },
            semantic_object: semanticObject.trim() || 'AnalyticalReport',
            semantic_action: semanticAction.trim() || 'display',
            eval_region: plant === 'ALL' ? 'Seluruh Plant' : plant,
            eval_period: period,
            goal_type: selectedMeasure.defaultGoal,
            target_value: selectedMeasure.defaultTarget,
            warning_threshold: selectedMeasure.defaultWarning,
            critical_threshold: selectedMeasure.defaultCritical,
            scaling_factor: selectedMeasure.unit === 'IDR' ? 'M' : 'NONE',
            unit: selectedMeasure.unit,
            decimal_places: selectedMeasure.unit === 'IDR' ? 2 : 0,
            visualization_type: visualizationType,
            chart_type: chartType,
            drill_down_route: drillDownRoute,
            preserve_filter_context: preserveFilterContext,
            tile_type: 'REPORT',
            tile_title: tileTitle.trim() || title.trim(),
            tile_subtitle: tileSubtitle.trim() || `${dimensions.length} dimensi aktif`,
            target_catalog: targetCatalog,
            refresh_interval: refreshInterval,
            tile_published: tilePublished,
            sac_enabled: sacEnabled,
            sac_story_id: sacStoryId.trim(),
            sac_tenant_url: sacTenantUrl.trim(),
          }),
        })
      );
      if (created) {
        onCreated();
        haloToast.success(
          `Report ${created.code} Disimpan ke Supabase`,
          `Visualisasi ${VIZ_LABEL[created.visualization_type]} siap dibuka dengan drill-down ke ${created.drill_down_route}.`
        );
        navigate(`/managementkpi/${encodeURIComponent(created.id)}`);
      }
    } catch (err) {
      haloToast.error('Gagal Menyimpan Report', err instanceof Error ? err.message : 'Terjadi kesalahan Supabase.');
    }
  };

  const drillTargetLabel =
    DRILLDOWN_ROUTES.find((r) => r.route === drillDownRoute)?.label || drillDownRoute;

  return (
    <Card className="rounded-2xl p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/managementkpi"
            aria-label="Kembali ke Management KPI"
            className="w-9 h-9 rounded-xl border border-border bg-background hover:bg-muted text-foreground inline-flex items-center justify-center shrink-0 transition-colors"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
              <path d="m12 19-7-7 7-7" />
              <path d="M19 12H5" />
            </svg>
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-semibold tracking-tight text-foreground m-0">
                Create Analytical Report
              </h1>
              <Badge variant="secondary">REPORT</Badge>
              <Badge variant={status === 'ACTIVE' ? 'success' : 'warning'}>{status}</Badge>
            </div>
            <p className="text-xs text-[var(--ink-secondary)] m-0 mt-0.5">
              Konfigurasi laporan multi-dimensi, visualisasi drill-down lintas aplikasi Fiori, dan integrasi SAP Analytics Cloud.
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => navigate(`/managementkpi/create?kind=KPI&group=${encodeURIComponent(groupId)}`)}
        >
          Beralih ke Create KPI
        </Button>
      </div>

      {groups.length === 0 ? (
        <EmptyState
          title="Belum ada Grup KPI aktif di Supabase"
          description="Buat minimal satu grup terlebih dahulu di halaman utama Management KPI."
          action={
            <Button type="button" onClick={() => navigate('/managementkpi')}>
              Kembali ke Daftar Grup
            </Button>
          }
        />
      ) : (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
          {/* Left 8 cols: Clean structured form sections */}
          <div className="xl:col-span-8 space-y-8">
            {/* Identitas Laporan */}
            <section className="space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-foreground m-0">Identitas Laporan Analitik</h2>
                <p className="text-xs text-muted-foreground m-0 mt-0.5">
                  Tentukan grup domain, kode dokumen, judul, dan pemilik laporan.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="rep-group">Grup Laporan</Label>
                  <Select id="rep-group" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
                    {groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.code} - {g.name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="rep-code">Kode Report</Label>
                  <Input
                    id="rep-code"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="REP-AR-001"
                    className="font-mono-num"
                  />
                </div>
                <div>
                  <Label htmlFor="rep-status">Status</Label>
                  <Select id="rep-status" value={status} onChange={(e) => setStatus(e.target.value as KpiStatus)}>
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="DRAFT">DRAFT</option>
                    <option value="TRANSPORTED">TRANSPORTED</option>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <Label htmlFor="rep-title">Judul Laporan</Label>
                  <Input
                    id="rep-title"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Laporan Aging & Eksposur Piutang per Segmen"
                  />
                </div>
                <div>
                  <Label htmlFor="rep-owner">Pemilik Laporan</Label>
                  <Input
                    id="rep-owner"
                    value={owner}
                    onChange={(e) => setOwner(e.target.value)}
                    placeholder="Divisi / PIC"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="rep-desc">Deskripsi &amp; Cakupan Analisis</Label>
                <Input
                  id="rep-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Pertanyaan bisnis dan cakupan data yang dijawab oleh laporan ini"
                />
              </div>
            </section>

            {/* Query Sumber, Multi-Dimensi & Filter */}
            <section className="space-y-4 border-t border-border/60 pt-6">
              <div>
                <h2 className="text-sm font-semibold text-foreground m-0">Query Analitik, Multi-Dimensi &amp; Filter Bawaan</h2>
                <p className="text-xs text-muted-foreground m-0 mt-0.5">
                  Pilih sumber query, metrik utama, dimensi pemecah, dan filter konteks default.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="rep-src-type">Jenis Query Sumber</Label>
                  <Select
                    id="rep-src-type"
                    value={sourceType}
                    onChange={(e) => {
                      const next = e.target.value as DataSourceType;
                      setSourceType(next);
                      setSourceName(DATA_SOURCE_OPTIONS[next][0]);
                    }}
                  >
                    <option value="ANALYTICS_QUERY">Custom Analytics Query</option>
                    <option value="CDS_VIEW">CDS View</option>
                    <option value="ODATA_SERVICE">OData Service</option>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="rep-src-name">Nama Query / View</Label>
                  <Select id="rep-src-name" value={sourceName} onChange={(e) => setSourceName(e.target.value)}>
                    {DATA_SOURCE_OPTIONS[sourceType].map((src) => (
                      <option key={src} value={src}>
                        {src}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="rep-measure">Measure Analisis</Label>
                  <Select
                    id="rep-measure"
                    value={measureBinding}
                    onChange={(e) => setMeasureBinding(e.target.value as MeasureBinding)}
                  >
                    {MEASURE_OPTIONS.map((m) => (
                      <option key={m.binding} value={m.binding}>
                        {m.label}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div>
                <Label>Dimensi Pemecah Laporan</Label>
                <div className="flex flex-wrap gap-2 mt-1.5">
                  {DIMENSION_OPTIONS.map((dim) => {
                    const active = dimensions.includes(dim);
                    return (
                      <button
                        key={dim}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleDimension(dim)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-mono-num transition-colors cursor-pointer ${
                          active
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'bg-background text-foreground border-border hover:bg-muted'
                        }`}
                      >
                        {dim}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <Label htmlFor="rep-co">Company Code</Label>
                  <Input id="rep-co" value={companyCode} onChange={(e) => setCompanyCode(e.target.value)} className="font-mono-num" />
                </div>
                <div>
                  <Label htmlFor="rep-fy">Fiscal Year</Label>
                  <Input id="rep-fy" value={fiscalYear} onChange={(e) => setFiscalYear(e.target.value)} className="font-mono-num" />
                </div>
                <div>
                  <Label htmlFor="rep-plant">Plant</Label>
                  <Input id="rep-plant" value={plant} onChange={(e) => setPlant(e.target.value)} className="font-mono-num" />
                </div>
                <div>
                  <Label htmlFor="rep-period">Periode Default</Label>
                  <Input id="rep-period" value={period} onChange={(e) => setPeriod(e.target.value)} className="font-mono-num" />
                </div>
              </div>
            </section>

            {/* Visualisasi & Drill-Down */}
            <section className="space-y-4 border-t border-border/60 pt-6">
              <div>
                <h2 className="text-sm font-semibold text-foreground m-0">Visualisasi &amp; Drill-Down Fiori</h2>
                <p className="text-xs text-muted-foreground m-0 mt-0.5">
                  Atur tampilan grafik/tabel serta aplikasi tujuan saat pengguna mengeklik baris laporan.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="rep-viz">Layout Visualisasi</Label>
                  <Select
                    id="rep-viz"
                    value={visualizationType}
                    onChange={(e) => setVisualizationType(e.target.value as VisualizationType)}
                  >
                    <option value="CHART_TABLE">Kombinasi Grafik + Tabel</option>
                    <option value="CHART_ONLY">Grafik Saja</option>
                    <option value="TABLE_ONLY">Tabel Drill-Down Saja</option>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="rep-chart">Jenis Grafik Utama</Label>
                  <Select
                    id="rep-chart"
                    disabled={visualizationType === 'TABLE_ONLY'}
                    value={chartType}
                    onChange={(e) => setChartType(e.target.value as ChartType)}
                  >
                    <option value="BAR">Bar Chart</option>
                    <option value="LINE">Line Trend Chart</option>
                    <option value="PIE">Pie / Donut Chart</option>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="rep-route">Target Aplikasi Fiori</Label>
                  <Select id="rep-route" value={drillDownRoute} onChange={(e) => setDrillDownRoute(e.target.value)}>
                    {DRILLDOWN_ROUTES.map((r) => (
                      <option key={r.route} value={r.route}>
                        {r.label}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <label className="flex items-center gap-3 rounded-xl border border-border/70 bg-muted/30 px-3.5 py-2.5 text-xs text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={preserveFilterContext}
                  onChange={(e) => setPreserveFilterContext(e.target.checked)}
                  className="w-4 h-4 accent-primary rounded"
                />
                <span>
                  Pertahankan konteks filter (<span className="font-mono-num">{companyCode} / {fiscalYear} / {period}</span>) saat navigasi drill-down ke {drillTargetLabel}
                </span>
              </label>
            </section>

            {/* Report Application Tile & SAC */}
            <section className="space-y-4 border-t border-border/60 pt-6">
              <div>
                <h2 className="text-sm font-semibold text-foreground m-0">Publikasi Launchpad &amp; SAP Analytics Cloud</h2>
                <p className="text-xs text-muted-foreground m-0 mt-0.5">
                  Penempatan catalog Launchpad, semantic navigation, dan koneksi opsional SAC Story.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="rep-cat">Catalog Tujuan</Label>
                  <Select id="rep-cat" value={targetCatalog} onChange={(e) => setTargetCatalog(e.target.value)}>
                    {CATALOG_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="rep-ref">Jadwal Refresh</Label>
                  <Select
                    id="rep-ref"
                    value={refreshInterval}
                    onChange={(e) => setRefreshInterval(e.target.value as RefreshInterval)}
                  >
                    <option value="REALTIME">Real-Time</option>
                    <option value="5M">Setiap 5 Menit</option>
                    <option value="15M">Setiap 15 Menit</option>
                    <option value="DAILY">Harian (Batch)</option>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="rep-sem-obj">Semantic Object</Label>
                  <Input
                    id="rep-sem-obj"
                    value={semanticObject}
                    onChange={(e) => setSemanticObject(e.target.value)}
                    className="font-mono-num"
                  />
                </div>
                <div>
                  <Label htmlFor="rep-sem-act">Semantic Action</Label>
                  <Input
                    id="rep-sem-act"
                    value={semanticAction}
                    onChange={(e) => setSemanticAction(e.target.value)}
                    className="font-mono-num"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="rep-tile-title">Judul Report Tile</Label>
                  <Input
                    id="rep-tile-title"
                    value={tileTitle}
                    onChange={(e) => setTileTitle(e.target.value)}
                    placeholder="Otomatis mengikuti Judul Laporan"
                  />
                </div>
                <div>
                  <Label htmlFor="rep-tile-sub">Sub-Header / Varian</Label>
                  <Input
                    id="rep-tile-sub"
                    value={tileSubtitle}
                    onChange={(e) => setTileSubtitle(e.target.value)}
                    placeholder="Breakdown Multi-Dimensi"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex items-center gap-3 rounded-xl border border-border/70 bg-muted/30 px-3.5 py-2.5 text-xs text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tilePublished}
                    onChange={(e) => setTilePublished(e.target.checked)}
                    className="w-4 h-4 accent-primary rounded"
                  />
                  <span>Publikasikan Report Tile ke Fiori Launchpad</span>
                </label>
                <label className="flex items-center gap-3 rounded-xl border border-border/70 bg-muted/30 px-3.5 py-2.5 text-xs text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sacEnabled}
                    onChange={(e) => setSacEnabled(e.target.checked)}
                    className="w-4 h-4 accent-primary rounded"
                  />
                  <span>Hubungkan ke SAP Analytics Cloud (SAC)</span>
                </label>
              </div>

              {sacEnabled && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="rep-sac-id">SAC Story ID</Label>
                    <Input
                      id="rep-sac-id"
                      value={sacStoryId}
                      onChange={(e) => setSacStoryId(e.target.value)}
                      placeholder="SAC-STORY-AR-2026"
                      className="font-mono-num"
                    />
                  </div>
                  <div>
                    <Label htmlFor="rep-sac-url">SAC Tenant URL</Label>
                    <Input
                      id="rep-sac-url"
                      value={sacTenantUrl}
                      onChange={(e) => setSacTenantUrl(e.target.value)}
                      placeholder="https://tenant.sapanalytics.cloud/stories/..."
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 border-t border-border/60 pt-5">
                <Button type="button" variant="outline" onClick={() => navigate('/managementkpi')}>
                  Batal
                </Button>
                <MorphButton
                  type="submit"
                  status={submitMorph.status}
                  idleLabel="Simpan Report ke Supabase"
                  loadingLabel="Menyimpan Report..."
                  successLabel="Report Tersimpan"
                />
              </div>
            </section>
          </div>

          {/* Right 4 cols: Single flat sticky summary panel (no nested cards, no fake wireframe rows) */}
          <aside className="xl:col-span-4 xl:sticky xl:top-24 rounded-xl bg-muted/45 border border-border/70 p-5 space-y-5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-foreground truncate">
                  {tileTitle || title || 'Ringkasan Laporan'}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5 truncate">
                  {selectedGroup ? `${selectedGroup.code} • ${selectedGroup.name}` : 'Belum pilih grup'}
                </div>
              </div>
              <Badge variant={tilePublished ? 'success' : 'secondary'}>
                {tilePublished ? 'PUBLISH' : 'INTERNAL'}
              </Badge>
            </div>

            <dl className="space-y-3 text-xs m-0 border-t border-border/60 pt-4">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Query Sumber</dt>
                <dd className="font-mono-num text-foreground m-0 text-right truncate">{sourceName}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Measure Utama</dt>
                <dd className="text-foreground font-medium m-0 text-right truncate">{selectedMeasure.label}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Mode Visualisasi</dt>
                <dd className="text-foreground font-medium m-0 text-right">
                  {VIZ_LABEL[visualizationType]}
                  {visualizationType !== 'TABLE_ONLY' ? ` (${CHART_LABEL[chartType]})` : ''}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Target Drill-Down</dt>
                <dd className="text-foreground font-medium m-0 text-right">{drillTargetLabel}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Filter Bawaan</dt>
                <dd className="font-mono-num text-foreground m-0 text-right">
                  {preserveFilterContext ? `${companyCode} / ${fiscalYear} / ${period}` : 'Tidak diteruskan'}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Semantic Intent</dt>
                <dd className="font-mono-num text-foreground m-0 text-right truncate">
                  #{semanticObject}-{semanticAction}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Catalog &amp; Refresh</dt>
                <dd className="font-mono-num text-foreground m-0 text-right truncate">
                  {targetCatalog} ({refreshInterval})
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">SAP Analytics Cloud</dt>
                <dd className="text-foreground font-medium m-0 text-right">
                  {sacEnabled ? sacStoryId || 'Aktif (ID belum diisi)' : 'Tidak Aktif'}
                </dd>
              </div>
            </dl>

            <div className="border-t border-border/60 pt-4 space-y-2">
              <div className="text-xs text-muted-foreground">Dimensi Aktif ({dimensions.length})</div>
              <div className="flex flex-wrap gap-1.5">
                {dimensions.map((dim) => (
                  <span
                    key={dim}
                    className="px-2 py-0.5 rounded-md bg-background border border-border text-[11px] font-mono-num text-foreground"
                  >
                    {dim}
                  </span>
                ))}
              </div>
            </div>
          </aside>
        </form>
      )}
    </Card>
  );
};
