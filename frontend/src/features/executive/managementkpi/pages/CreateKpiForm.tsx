import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { apiRequest } from '@/lib/api';
import type { DashboardSummary } from '@/types/erp';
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
  evaluateKpiHealth,
  formatKpiMetric,
  MEASURE_OPTIONS,
  resolveLiveMeasureValue,
  type DataSourceType,
  type GoalType,
  type KpiGroup,
  type KpiItem,
  type KpiStatus,
  type MeasureBinding,
  type RefreshInterval,
  type ScalingFactor,
  type TileType,
} from '../stores/kpiStore';

interface CreateKpiFormProps {
  groups: KpiGroup[];
  initialGroupId: string;
  summary: DashboardSummary | null;
  onCreated: () => void;
}

export const CreateKpiForm: React.FC<CreateKpiFormProps> = ({
  groups,
  initialGroupId,
  summary,
  onCreated,
}) => {
  const { token } = useAuth();
  const navigate = useNavigate();
  const submitMorph = useMorphAction();

  // Header KPI
  const [groupId, setGroupId] = useState(initialGroupId || groups[0]?.id || '');
  const [status, setStatus] = useState<KpiStatus>('ACTIVE');
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [owner, setOwner] = useState('');

  // Data Source & Measure Tunggal
  const [sourceType, setSourceType] = useState<DataSourceType>('CDS_VIEW');
  const [sourceName, setSourceName] = useState(DATA_SOURCE_OPTIONS.CDS_VIEW[0]);
  const [measureBinding, setMeasureBinding] = useState<MeasureBinding>('monthly_revenue');
  const [semanticObject, setSemanticObject] = useState('FinancialKPI');
  const [semanticAction, setSemanticAction] = useState('analyze');

  // Evaluations & Thresholds
  const [evalRegion, setEvalRegion] = useState('Indonesia');
  const [evalPeriod, setEvalPeriod] = useState('Q4 2026');
  const [goalType, setGoalType] = useState<GoalType>('MAXIMIZING');
  const [targetValue, setTargetValue] = useState('5000000000');
  const [warningThreshold, setWarningThreshold] = useState('4200000000');
  const [criticalThreshold, setCriticalThreshold] = useState('3500000000');
  const [scalingFactor, setScalingFactor] = useState<ScalingFactor>('M');
  const [unit, setUnit] = useState('IDR');
  const [decimalPlaces, setDecimalPlaces] = useState<0 | 1 | 2>(2);

  // KPI Tile Launchpad
  const [tileType, setTileType] = useState<Exclude<TileType, 'REPORT'>>('NUMERIC');
  const [tileTitle, setTileTitle] = useState('');
  const [tileSubtitle, setTileSubtitle] = useState('');
  const [targetCatalog, setTargetCatalog] = useState(CATALOG_OPTIONS[0]);
  const [refreshInterval, setRefreshInterval] = useState<RefreshInterval>('5M');
  const [tilePublished, setTilePublished] = useState(true);

  useEffect(() => {
    if (!groupId && groups.length > 0) setGroupId(groups[0].id);
  }, [groupId, groups]);

  const selectedMeasure = useMemo(
    () => MEASURE_OPTIONS.find((m) => m.binding === measureBinding) || MEASURE_OPTIONS[0],
    [measureBinding]
  );

  const handleMeasureChange = (binding: MeasureBinding) => {
    setMeasureBinding(binding);
    const meta = MEASURE_OPTIONS.find((m) => m.binding === binding);
    if (meta) {
      setUnit(meta.unit);
      setGoalType(meta.defaultGoal);
      setTargetValue(String(meta.defaultTarget));
      setWarningThreshold(String(meta.defaultWarning));
      setCriticalThreshold(String(meta.defaultCritical));
      setScalingFactor(meta.unit === 'IDR' ? 'M' : 'NONE');
      setDecimalPlaces(meta.unit === 'IDR' ? 2 : 0);
    }
  };

  const liveActual = resolveLiveMeasureValue(summary, measureBinding);
  const previewHealth = evaluateKpiHealth(liveActual, {
    goal_type: goalType,
    target_value: Number(targetValue) || 0,
    warning_threshold: Number(warningThreshold) || 0,
    critical_threshold: Number(criticalThreshold) || 0,
  });

  const targetNum = Number(targetValue) || 0;
  const gaugePct =
    targetNum > 0
      ? Math.min(100, Math.max(8, Math.round((liveActual / targetNum) * 100)))
      : previewHealth === 'GREEN'
        ? 100
        : previewHealth === 'YELLOW'
          ? 60
          : 25;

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
            kind: 'KPI',
            status,
            group_id: groupId,
            owner: owner.trim() || 'Executive Owner',
            source_type: sourceType,
            source_name: sourceName,
            measure: selectedMeasure.label,
            measure_binding: measureBinding,
            dimensions: ['CompanyCode', 'FiscalPeriod'],
            default_filters: { companyCode: '1000', fiscalYear: '2026', plant: 'JKT1', period: evalPeriod },
            semantic_object: semanticObject.trim() || 'FinancialKPI',
            semantic_action: semanticAction.trim() || 'analyze',
            eval_region: evalRegion,
            eval_period: evalPeriod,
            goal_type: goalType,
            target_value: Number(targetValue) || 0,
            warning_threshold: Number(warningThreshold) || 0,
            critical_threshold: Number(criticalThreshold) || 0,
            scaling_factor: scalingFactor,
            unit,
            decimal_places: decimalPlaces,
            visualization_type: 'CHART_ONLY',
            chart_type: 'LINE',
            drill_down_route: '/generalledger',
            preserve_filter_context: true,
            tile_type: tileType,
            tile_title: tileTitle.trim() || title.trim(),
            tile_subtitle: tileSubtitle.trim() || evalPeriod,
            target_catalog: targetCatalog,
            refresh_interval: refreshInterval,
            tile_published: tilePublished,
            sac_enabled: false,
            sac_story_id: '',
            sac_tenant_url: '',
          }),
        })
      );
      if (created) {
        onCreated();
        haloToast.success(`KPI ${created.code} Disimpan ke Supabase`, `Terikat ke catalog ${created.target_catalog}.`);
        navigate(`/managementkpi/${encodeURIComponent(created.id)}`);
      }
    } catch (err) {
      haloToast.error('Gagal Menyimpan KPI', err instanceof Error ? err.message : 'Terjadi kesalahan Supabase.');
    }
  };

  return (
    <Card className="rounded-2xl p-6 space-y-6">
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
                Create KPI Indicator
              </h1>
              <Badge variant="info">KPI</Badge>
              <Badge variant={status === 'ACTIVE' ? 'success' : 'warning'}>{status}</Badge>
            </div>
            <p className="text-xs text-[var(--ink-secondary)] m-0 mt-0.5">
              Definisi metrik tunggal, ambang batas evaluasi (Hijau / Kuning / Merah), dan publikasi KPI Tile ke Launchpad.
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => navigate(`/managementkpi/create?kind=REPORT&group=${encodeURIComponent(groupId)}`)}
        >
          Beralih ke Create Report
        </Button>
      </div>

      {groups.length === 0 ? (
        <EmptyState
          title="Belum ada Grup KPI aktif di Supabase"
          description="Buat minimal satu grup KPI terlebih dahulu di halaman utama Management KPI."
          action={
            <Button type="button" onClick={() => navigate('/managementkpi')}>
              Kembali ke Daftar Grup
            </Button>
          }
        />
      ) : (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
          <div className="xl:col-span-8 space-y-8">
            {/* Informasi Dasar KPI */}
            <section className="space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-foreground m-0">Informasi Dasar KPI</h2>
                <p className="text-xs text-muted-foreground m-0 mt-0.5">
                  Kaitkan indikator ke grup aktif beserta kode, judul, dan pemiliknya.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="kpi-group">Grup KPI Aktif</Label>
                  <Select id="kpi-group" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
                    {groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.code} - {g.name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="kpi-code">Kode KPI</Label>
                  <Input
                    id="kpi-code"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="KPI-FIN-001"
                    className="font-mono-num"
                  />
                </div>
                <div>
                  <Label htmlFor="kpi-status">Status Header</Label>
                  <Select id="kpi-status" value={status} onChange={(e) => setStatus(e.target.value as KpiStatus)}>
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="DRAFT">DRAFT</option>
                    <option value="TRANSPORTED">TRANSPORTED</option>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <Label htmlFor="kpi-title">Judul KPI</Label>
                  <Input
                    id="kpi-title"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Pencapaian Pendapatan Domestik Bulanan"
                  />
                </div>
                <div>
                  <Label htmlFor="kpi-owner">Pemilik KPI</Label>
                  <Input
                    id="kpi-owner"
                    value={owner}
                    onChange={(e) => setOwner(e.target.value)}
                    placeholder="Divisi / PIC"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="kpi-desc">Deskripsi Indikator</Label>
                <Input
                  id="kpi-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Rumus bisnis dan tujuan pengukuran KPI"
                />
              </div>
            </section>

            {/* Data Source & Measure */}
            <section className="space-y-4 border-t border-border/60 pt-6">
              <div>
                <h2 className="text-sm font-semibold text-foreground m-0">Data Source, Measure &amp; Semantic Intent</h2>
                <p className="text-xs text-muted-foreground m-0 mt-0.5">
                  Sumber data CDS/OData dan metrik utama yang dihitung secara real-time.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="kpi-src-type">Tipe Data Source</Label>
                  <Select
                    id="kpi-src-type"
                    value={sourceType}
                    onChange={(e) => {
                      const next = e.target.value as DataSourceType;
                      setSourceType(next);
                      setSourceName(DATA_SOURCE_OPTIONS[next][0]);
                    }}
                  >
                    <option value="CDS_VIEW">CDS View</option>
                    <option value="ODATA_SERVICE">OData Service</option>
                    <option value="ANALYTICS_QUERY">Custom Analytics Query</option>
                  </Select>
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="kpi-src-name">Nama Sumber Data</Label>
                  <Select id="kpi-src-name" value={sourceName} onChange={(e) => setSourceName(e.target.value)}>
                    {DATA_SOURCE_OPTIONS[sourceType].map((src) => (
                      <option key={src} value={src}>
                        {src}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="kpi-measure">Measure Utama (Live ERP)</Label>
                  <Select
                    id="kpi-measure"
                    value={measureBinding}
                    onChange={(e) => handleMeasureChange(e.target.value as MeasureBinding)}
                  >
                    {MEASURE_OPTIONS.map((m) => (
                      <option key={m.binding} value={m.binding}>
                        {m.label}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="kpi-sem-obj">Semantic Object</Label>
                  <Input
                    id="kpi-sem-obj"
                    value={semanticObject}
                    onChange={(e) => setSemanticObject(e.target.value)}
                    className="font-mono-num"
                  />
                </div>
                <div>
                  <Label htmlFor="kpi-sem-act">Semantic Action</Label>
                  <Input
                    id="kpi-sem-act"
                    value={semanticAction}
                    onChange={(e) => setSemanticAction(e.target.value)}
                    className="font-mono-num"
                  />
                </div>
              </div>
            </section>

            {/* Evaluations & Thresholds */}
            <section className="space-y-4 border-t border-border/60 pt-6">
              <div>
                <h2 className="text-sm font-semibold text-foreground m-0">Evaluations (Target, Tolerance &amp; Deviation)</h2>
                <p className="text-xs text-muted-foreground m-0 mt-0.5">
                  Tentukan ambang batas untuk warna status Hijau, Kuning, dan Merah.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="ev-region">Wilayah / Unit Evaluasi</Label>
                  <Input id="ev-region" value={evalRegion} onChange={(e) => setEvalRegion(e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="ev-period">Periode Evaluasi</Label>
                  <Input id="ev-period" value={evalPeriod} onChange={(e) => setEvalPeriod(e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="ev-goal">Goal Type</Label>
                  <Select id="ev-goal" value={goalType} onChange={(e) => setGoalType(e.target.value as GoalType)}>
                    <option value="MAXIMIZING">Maximizing (Tinggi = Baik)</option>
                    <option value="MINIMIZING">Minimizing (Rendah = Baik)</option>
                    <option value="TARGET_RANGE">Target Range</option>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="ev-target">Target (Hijau)</Label>
                  <Input id="ev-target" type="number" value={targetValue} onChange={(e) => setTargetValue(e.target.value)} className="font-mono-num" />
                </div>
                <div>
                  <Label htmlFor="ev-warn">Tolerance / Warning (Kuning)</Label>
                  <Input id="ev-warn" type="number" value={warningThreshold} onChange={(e) => setWarningThreshold(e.target.value)} className="font-mono-num" />
                </div>
                <div>
                  <Label htmlFor="ev-crit">Deviation / Critical (Merah)</Label>
                  <Input id="ev-crit" type="number" value={criticalThreshold} onChange={(e) => setCriticalThreshold(e.target.value)} className="font-mono-num" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="ev-scale">Scaling Factor</Label>
                  <Select id="ev-scale" value={scalingFactor} onChange={(e) => setScalingFactor(e.target.value as ScalingFactor)}>
                    <option value="AUTO">Auto</option>
                    <option value="NONE">None</option>
                    <option value="K">K (Ribuan)</option>
                    <option value="M">M (Juta / Miliar)</option>
                    <option value="B">B (Miliar)</option>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="ev-uom">Unit / UoM</Label>
                  <Input id="ev-uom" value={unit} onChange={(e) => setUnit(e.target.value)} className="font-mono-num" />
                </div>
                <div>
                  <Label htmlFor="ev-dec">Format Desimal</Label>
                  <Select
                    id="ev-dec"
                    value={String(decimalPlaces)}
                    onChange={(e) => setDecimalPlaces(Number(e.target.value) as 0 | 1 | 2)}
                  >
                    <option value="0">0 Desimal</option>
                    <option value="1">1 Desimal</option>
                    <option value="2">2 Desimal</option>
                  </Select>
                </div>
              </div>
            </section>

            {/* Launchpad KPI Tile */}
            <section className="space-y-4 border-t border-border/60 pt-6">
              <div>
                <h2 className="text-sm font-semibold text-foreground m-0">Publikasi KPI Tile ke Fiori Launchpad</h2>
                <p className="text-xs text-muted-foreground m-0 mt-0.5">
                  Pilih tipe tile, catalog tujuan, dan frekuensi pembaruan nilai.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="kpi-tile-type">Tipe KPI Tile</Label>
                  <Select
                    id="kpi-tile-type"
                    value={tileType}
                    onChange={(e) => setTileType(e.target.value as Exclude<TileType, 'REPORT'>)}
                  >
                    <option value="NUMERIC">Numeric Tile</option>
                    <option value="COMPARISON">Comparison Tile</option>
                    <option value="TREND">Trend Tile</option>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="kpi-tile-cat">Catalog Tujuan</Label>
                  <Select id="kpi-tile-cat" value={targetCatalog} onChange={(e) => setTargetCatalog(e.target.value)}>
                    {CATALOG_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="kpi-tile-ref">Frekuensi Refresh</Label>
                  <Select
                    id="kpi-tile-ref"
                    value={refreshInterval}
                    onChange={(e) => setRefreshInterval(e.target.value as RefreshInterval)}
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
                  <Label htmlFor="kpi-tile-title">Judul Tile</Label>
                  <Input
                    id="kpi-tile-title"
                    value={tileTitle}
                    onChange={(e) => setTileTitle(e.target.value)}
                    placeholder="Otomatis mengikuti Judul KPI"
                  />
                </div>
                <div>
                  <Label htmlFor="kpi-tile-sub">Sub-Header / Varian</Label>
                  <Input
                    id="kpi-tile-sub"
                    value={tileSubtitle}
                    onChange={(e) => setTileSubtitle(e.target.value)}
                    placeholder="Realisasi vs Target Q4"
                  />
                </div>
              </div>

              <label className="flex items-center gap-3 rounded-xl border border-border/70 bg-muted/30 px-3.5 py-2.5 text-xs text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={tilePublished}
                  onChange={(e) => setTilePublished(e.target.checked)}
                  className="w-4 h-4 accent-primary rounded"
                />
                <span>Publikasikan KPI Tile langsung ke Fiori Launchpad ({targetCatalog})</span>
              </label>

              <div className="flex items-center justify-end gap-2.5 border-t border-border/60 pt-5">
                <Button type="button" variant="outline" onClick={() => navigate('/managementkpi')}>
                  Batal
                </Button>
                <MorphButton
                  type="submit"
                  status={submitMorph.status}
                  idleLabel="Simpan KPI ke Supabase"
                  loadingLabel="Menyimpan KPI..."
                  successLabel="KPI Tersimpan"
                />
              </div>
            </section>
          </div>

          {/* Right 4 cols: Single flat sticky live evaluation panel (no nested cards) */}
          <aside className="xl:col-span-4 xl:sticky xl:top-24 rounded-xl bg-muted/45 border border-border/70 p-5 space-y-5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-foreground truncate">
                  {tileTitle || title || 'Ringkasan KPI Indicator'}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5 truncate">
                  {tileSubtitle || evalPeriod}
                </div>
              </div>
              <Badge variant="info">{tileType}</Badge>
            </div>

            <div className="border-t border-border/60 pt-4 space-y-2.5">
              <div className="text-xs text-muted-foreground">Nilai Aktual Live ERP</div>
              <div className="flex items-baseline justify-between gap-2">
                <span
                  className={`text-2xl font-semibold font-mono-num ${
                    previewHealth === 'GREEN'
                      ? 'text-[var(--status-success-fg)]'
                      : previewHealth === 'YELLOW'
                        ? 'text-[var(--status-warn-fg)]'
                        : 'text-[var(--status-danger-fg)]'
                  }`}
                >
                  {formatKpiMetric(liveActual, {
                    scaling_factor: scalingFactor,
                    unit,
                    decimal_places: decimalPlaces,
                  })}
                </span>
                <span className="text-xs font-mono-num text-muted-foreground">{refreshInterval}</span>
              </div>

              <div className="h-2 w-full rounded-full bg-border overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    previewHealth === 'GREEN'
                      ? 'bg-[var(--status-success-fg)]'
                      : previewHealth === 'YELLOW'
                        ? 'bg-[var(--status-warn-fg)]'
                        : 'bg-[var(--status-danger-fg)]'
                  }`}
                  style={{ width: `${gaugePct}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] font-mono-num text-muted-foreground">
                <span>Aktual</span>
                <span>
                  Target:{' '}
                  {formatKpiMetric(targetNum, {
                    scaling_factor: scalingFactor,
                    unit,
                    decimal_places: decimalPlaces,
                  })}
                </span>
              </div>
            </div>

            <dl className="space-y-3 text-xs m-0 border-t border-border/60 pt-4">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Status Ambang Batas</dt>
                <dd className="font-semibold text-foreground m-0 text-right">
                  {previewHealth === 'GREEN'
                    ? 'Hijau (Sesuai Target)'
                    : previewHealth === 'YELLOW'
                      ? 'Kuning (Toleransi)'
                      : 'Merah (Deviasi Kritis)'}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Goal Type</dt>
                <dd className="font-mono-num text-foreground m-0 text-right">{goalType}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Sumber Data</dt>
                <dd className="font-mono-num text-foreground m-0 text-right truncate">{sourceName}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Semantic Intent</dt>
                <dd className="font-mono-num text-foreground m-0 text-right truncate">
                  #{semanticObject}-{semanticAction}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Catalog Launchpad</dt>
                <dd className="font-mono-num text-foreground m-0 text-right truncate">{targetCatalog}</dd>
              </div>
            </dl>
          </aside>
        </form>
      )}
    </Card>
  );
};
