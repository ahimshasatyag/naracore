import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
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
import { apiRequest, formatCompactIDR, formatIDR, formatTimestamp } from '@/lib/api';
import type { DashboardSummary } from '@/types/erp';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { ModulePageMeta as MenuFolderMeta } from '@/features/types';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';
import { CalendarScheduleCard } from './CalendarScheduleCard';
import {
  AnimatedAlertIcon,
  AnimatedInboxIcon,
  AnimatedLineChartIcon,
  AnimatedPackageIcon,
  AnimatedPieChartIcon,
  AnimatedReceiptIcon,
  AnimatedTrendingUpIcon,
  AnimatedWalletIcon,
} from '@/components/animate-ui/AnimatedIcons';

type KpiCardKey = 'cash' | 'ar' | 'inv' | 'rev';

function formatTodayIndonesian(): string {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date());
}

function formatShortDate(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short' }).format(d);
}

export const DashboardPage: React.FC<{ focusApprovals?: boolean; meta?: MenuFolderMeta }> = ({
  focusApprovals = false,
  meta,
}) => {
  const effectiveFocusApprovals = focusApprovals || meta?.variant === 'approvals';
  const { token, user } = useAuth();
  const theme = useUIStore((s) => s.theme);
  const { data, loading, error, setError, reload } = useErpQuery<DashboardSummary>(
    '/api/dashboard',
    'Gagal memuat ringkasan eksekutif'
  );

  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);
  const [activeKpiModal, setActiveKpiModal] = useState<KpiCardKey | null>(null);

  const isDark = theme === 'dark';

  useEffect(() => {
    if (!activeKpiModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveKpiModal(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeKpiModal]);

  const handleDecision = async (id: string, decision: 'APPROVED' | 'REJECTED') => {
    setBusyId(id);
    setFeedback(null);
    try {
      const updated = await apiRequest<{ doc_no: string; status: string }>(
        `/api/approvals/${id}/decide`,
        token,
        { method: 'POST', body: JSON.stringify({ decision }) }
      );
      setFeedback(`Dokumen ${updated.doc_no} berhasil diubah menjadi ${updated.status}.`);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses persetujuan');
    } finally {
      setBusyId(null);
    }
  };

  const recentJournals = data?.recent_journals || [];

  // Line Chart data aggregated from real ERP journals by posting_date
  const lineChartData = useMemo(() => {
    const byDate = new Map<string, { date: string; label: string; volume: number; count: number }>();
    recentJournals.forEach((j) => {
      const key = (j.posting_date || j.created_at.slice(0, 10)).slice(0, 10);
      const prev = byDate.get(key) || { date: key, label: formatShortDate(key), volume: 0, count: 0 };
      prev.volume += j.total_debit;
      prev.count += 1;
      byDate.set(key, prev);
    });
    return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
  }, [recentJournals]);

  // Pie Chart data computed directly from live General Ledger KPIs
  const pieChartData = useMemo(() => {
    if (!data) return [];
    const slices = [
      {
        name: 'Kas & Bank',
        value: Math.max(0, data.cash_balance),
        color: isDark ? '#E0EDFE' : '#09074F',
      },
      {
        name: 'Piutang Usaha (AR)',
        value: Math.max(0, data.ar_balance),
        color: isDark ? '#60A5FA' : '#2563EB',
      },
      {
        name: 'Persediaan',
        value: Math.max(0, data.inventory_value),
        color: isDark ? '#34D399' : '#146C43',
      },
      {
        name: 'Pendapatan',
        value: Math.max(0, data.monthly_revenue),
        color: isDark ? '#FBBF24' : '#B45309',
      },
    ];
    const total = slices.reduce((acc, s) => acc + s.value, 0);
    return slices.map((s) => ({
      ...s,
      pct: total > 0 ? Math.round((s.value / total) * 100) : 0,
    }));
  }, [data, isDark]);

  const chartAxisColor = isDark ? '#A6AAB8' : '#525768';
  const chartGridColor = isDark ? '#36363D' : '#D5D7DD';
  const chartLineColor = isDark ? '#E0EDFE' : '#09074F';
  const tooltipStyle: React.CSSProperties = {
    backgroundColor: isDark ? '#252528' : '#FFFFFF',
    border: `1px solid ${isDark ? '#4D4D58' : '#C4C7CE'}`,
    borderRadius: '10px',
    color: isDark ? '#E0E0E0' : '#1C1C1C',
    fontSize: '12px',
  };

  const canApprove = user?.role === 'SYSADMIN' || user?.role === 'DIRECTOR' || user?.role === 'FINANCE';

  return (
    <div className="space-y-6">
      {feedback && <Alert variant="success">{feedback}</Alert>}
      {loading && <LoadingSkeleton rows={5} />}
      {!loading && error && <ErrorState message={error} onRetry={() => void reload()} />}

      {!loading && !error && data && (
        <>
          {!effectiveFocusApprovals && (
            <>
              {/* 4 Animated KPI Cards with Detail Modal Dialog */}
              <section aria-label="Ringkasan KPI Keuangan" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {(
                  [
                    {
                      key: 'cash' as KpiCardKey,
                      title: 'Kas & Bank (110100)',
                      compact: formatCompactIDR(data.cash_balance),
                      sub: formatIDR(data.cash_balance),
                      subMono: true,
                      primaryValue: false,
                      icon: <AnimatedWalletIcon animate={hoveredCard === 'cash'} className="w-4 h-4" />,
                    },
                    {
                      key: 'ar' as KpiCardKey,
                      title: 'Piutang Usaha AR (112000)',
                      compact: formatCompactIDR(data.ar_balance),
                      sub: `${data.credit_warning_count} pelanggan mendekati batas kredit`,
                      subMono: false,
                      primaryValue: false,
                      icon: <AnimatedReceiptIcon animate={hoveredCard === 'ar'} className="w-4 h-4" />,
                    },
                    {
                      key: 'inv' as KpiCardKey,
                      title: 'Nilai Persediaan (114000)',
                      compact: formatCompactIDR(data.inventory_value),
                      sub: `${data.low_stock_count} material di bawah reorder point`,
                      subMono: false,
                      primaryValue: false,
                      icon: <AnimatedPackageIcon animate={hoveredCard === 'inv'} className="w-4 h-4" />,
                    },
                    {
                      key: 'rev' as KpiCardKey,
                      title: 'Pendapatan Domestik (410100)',
                      compact: formatCompactIDR(data.monthly_revenue),
                      sub: `${data.pending_approvals} persetujuan menunggu, ${data.open_work_orders} WO aktif`,
                      subMono: false,
                      primaryValue: true,
                      icon: <AnimatedTrendingUpIcon animate={hoveredCard === 'rev'} className="w-4 h-4" />,
                    },
                  ]
                ).map((item, idx) => (
                  <motion.button
                    key={item.key}
                    type="button"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={{ y: -4, scale: 1.015 }}
                    whileTap={{ scale: 0.985 }}
                    transition={{
                      opacity: { duration: 0.26, delay: idx * 0.05 },
                      y: { type: 'spring', stiffness: 420, damping: 28 },
                      scale: { type: 'spring', stiffness: 420, damping: 28 },
                    }}
                    onMouseEnter={() => setHoveredCard(item.key)}
                    onMouseLeave={() => setHoveredCard(null)}
                    onClick={() => setActiveKpiModal(item.key)}
                    aria-label={`Lihat detail ${item.title}`}
                    className="w-full text-left rounded-xl border border-border bg-card text-card-foreground shadow-sm hover:shadow-md hover:border-primary/45 p-4 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-muted-foreground">{item.title}</span>
                      <span className="w-8 h-8 rounded-lg bg-accent text-accent-foreground flex items-center justify-center shrink-0">
                        {item.icon}
                      </span>
                    </div>
                    <div
                      className={`mt-2 text-xl font-semibold font-mono-num ${
                        item.primaryValue ? 'text-primary' : 'text-foreground'
                      }`}
                    >
                      {item.compact}
                    </div>
                    <div
                      className={`mt-1 text-xs text-[var(--ink-secondary)] ${
                        item.subMono ? 'font-mono-num' : ''
                      }`}
                    >
                      {item.sub}
                    </div>
                  </motion.button>
                ))}
              </section>

              {/* Analytics Charts (Line Chart + Pie Chart) */}
              <section aria-label="Analitik Keuangan" className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Line Chart (7 cols) */}
                <Card
                  className="lg:col-span-7 overflow-hidden"
                  onMouseEnter={() => setHoveredCard('line-chart')}
                  onMouseLeave={() => setHoveredCard(null)}
                >
                  <CardHeader>
                    <div className="flex items-center gap-2">
                      <AnimatedLineChartIcon animate={hoveredCard === 'line-chart'} className="w-4 h-4 text-primary" />
                      <div>
                        <CardTitle>Diagram Line: Tren Volume Jurnal Buku Besar</CardTitle>
                        <CardDescription>
                          Akumulasi nilai debit jurnal (manual & auto-journal) per tanggal posting
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <div className="p-4 h-[270px]">
                    {lineChartData.length === 0 ? (
                      <EmptyState
                        title="Belum ada transaksi jurnal"
                        description="Lakukan posting di WM (MIGO), SD Billing, atau FI (FB50) untuk menampilkan grafik."
                      />
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={lineChartData} margin={{ top: 8, right: 16, left: 4, bottom: 4 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} vertical={false} />
                          <XAxis
                            dataKey="label"
                            tick={{ fill: chartAxisColor, fontSize: 12 }}
                            axisLine={{ stroke: chartGridColor }}
                            tickLine={false}
                          />
                          <YAxis
                            tickFormatter={(v: number) => formatCompactIDR(v)}
                            tick={{ fill: chartAxisColor, fontSize: 12 }}
                            axisLine={false}
                            tickLine={false}
                            width={82}
                          />
                          <Tooltip
                            contentStyle={tooltipStyle}
                            formatter={(value: unknown) => [formatIDR(Number(value) || 0), 'Volume Jurnal']}
                          />
                          <Line
                            type="monotone"
                            dataKey="volume"
                            stroke={chartLineColor}
                            strokeWidth={2.5}
                            dot={{ r: 4, fill: chartLineColor, strokeWidth: 0 }}
                            activeDot={{ r: 6, fill: chartLineColor }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </Card>

                {/* Pie / Donut Chart (5 cols) */}
                <Card
                  className="lg:col-span-5 overflow-hidden"
                  onMouseEnter={() => setHoveredCard('pie-chart')}
                  onMouseLeave={() => setHoveredCard(null)}
                >
                  <CardHeader>
                    <div className="flex items-center gap-2">
                      <AnimatedPieChartIcon animate={hoveredCard === 'pie-chart'} className="w-4 h-4 text-primary" />
                      <div>
                        <CardTitle>Diagram Pie: Komposisi Akun Utama</CardTitle>
                        <CardDescription>Proporsi real-time Kas, AR, Persediaan, dan Pendapatan</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <div className="p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                    <div className="sm:col-span-6 h-[220px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={pieChartData}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={48}
                            outerRadius={78}
                            paddingAngle={2}
                          >
                            {pieChartData.map((entry) => (
                              <Cell key={entry.name} fill={entry.color} stroke="none" />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={tooltipStyle}
                            formatter={(value: unknown) => formatIDR(Number(value) || 0)}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <ul className="sm:col-span-6 list-none m-0 p-0 divide-y divide-border text-xs">
                      {pieChartData.map((slice) => (
                        <li key={slice.name} className="py-2 flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 min-w-0">
                            <span
                              aria-hidden="true"
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: slice.color }}
                            />
                            <span className="truncate font-medium text-foreground">{slice.name}</span>
                          </span>
                          <span className="font-mono-num text-right shrink-0">
                            <span className="font-semibold text-foreground">{slice.pct}%</span>
                            <span className="block text-muted-foreground">{formatCompactIDR(slice.value)}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </Card>
              </section>
            </>
          )}

          {/* My Inbox Approval Center */}
          <Card
            className="overflow-hidden"
            onMouseEnter={() => setHoveredCard('inbox')}
            onMouseLeave={() => setHoveredCard(null)}
          >
            <CardHeader>
              <div className="flex items-center gap-2">
                <AnimatedInboxIcon animate={hoveredCard === 'inbox'} className="w-4 h-4 text-primary" />
                <div>
                  <CardTitle>My Inbox Approval Center</CardTitle>
                  <CardDescription>Menunggu keputusan: {data.pending_approvals} dokumen</CardDescription>
                </div>
              </div>
              {!canApprove && (
                <span className="text-xs text-[var(--status-warn-fg)] bg-[var(--status-warn-bg)] px-2.5 py-1 rounded">
                  Mode baca saja untuk role {user?.role}
                </span>
              )}
            </CardHeader>

            {data.approvals.length === 0 ? (
              <div className="p-4">
                <EmptyState title="Tidak ada dokumen persetujuan" description="Semua pengajuan lintas modul telah diproses." />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <tr>
                    <TableHead>No. Dokumen</TableHead>
                    <TableHead>Modul & Jenis</TableHead>
                    <TableHead>Keterangan</TableHead>
                    <TableHead className="text-right">Nilai (IDR)</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </tr>
                </TableHeader>
                <TableBody>
                  {data.approvals.map((ap) => (
                    <TableRow key={ap.id_approval}>
                      <TableCell className="font-mono-num font-medium whitespace-nowrap">{ap.doc_no}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        <div className="font-medium text-foreground">{ap.doc_type}</div>
                        <div className="text-xs text-muted-foreground">
                          Modul {ap.module_code} (Level {ap.approval_level})
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>{ap.title}</div>
                        <div className="text-xs text-muted-foreground">Pemohon: {ap.requester}</div>
                      </TableCell>
                      <TableCell className="font-mono-num text-right whitespace-nowrap">
                        {formatIDR(ap.amount)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <StatusBadge status={ap.status} />
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        {ap.status === 'PENDING' ? (
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              size="sm"
                              disabled={!canApprove || busyId === ap.id_approval}
                              onClick={() => void handleDecision(ap.id_approval, 'APPROVED')}
                            >
                              Setujui
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              disabled={!canApprove || busyId === ap.id_approval}
                              onClick={() => void handleDecision(ap.id_approval, 'REJECTED')}
                            >
                              Tolak
                            </Button>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">Oleh {ap.decided_by || '-'}</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Card>

          {!effectiveFocusApprovals && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
              {/* Left 8 cols: Alerts & Recent Journals */}
              <div className="xl:col-span-8 space-y-4">
                <Card
                  className="overflow-hidden"
                  onMouseEnter={() => setHoveredCard('alerts')}
                  onMouseLeave={() => setHoveredCard(null)}
                >
                  <CardHeader>
                    <div className="flex items-center gap-2">
                      <AnimatedAlertIcon animate={hoveredCard === 'alerts'} className="w-4 h-4 text-[var(--status-warn-fg)]" />
                      <CardTitle>Peringatan Stok & Batas Kredit</CardTitle>
                    </div>
                    <Link to="/wm" className="text-xs font-semibold text-primary no-underline hover:underline">
                      Buka Gudang (MIGO)
                    </Link>
                  </CardHeader>

                  <div className="px-4 py-3">
                    <h3 className="text-xs font-semibold text-muted-foreground m-0 mb-2">Material di Bawah Reorder Point</h3>
                    {data.low_stock_items.length === 0 ? (
                      <p className="text-xs text-[var(--ink-secondary)]">Seluruh stok berada di atas batas minimum.</p>
                    ) : (
                      <ul className="list-none m-0 p-0 divide-y divide-border">
                        {data.low_stock_items.map((m) => (
                          <li key={m.material_code} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                            <div>
                              <div className="font-semibold text-foreground">{m.material_name}</div>
                              <div className="text-muted-foreground font-mono-num">
                                {m.material_code} ({m.warehouse})
                              </div>
                            </div>
                            <div className="text-right font-mono-num">
                              <span className="font-semibold text-[var(--status-danger-fg)]">
                                {m.stock_qty} {m.uom}
                              </span>
                              <div className="text-xs text-muted-foreground">Min: {m.reorder_point}</div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="px-4 py-3 border-t border-border">
                    <h3 className="text-xs font-semibold text-muted-foreground m-0 mb-2">Utilisasi Kredit Pelanggan (&ge; 80%)</h3>
                    {data.credit_alerts.length === 0 ? (
                      <p className="text-xs text-[var(--ink-secondary)]">Tidak ada pelanggan mendekati credit limit.</p>
                    ) : (
                      <ul className="list-none m-0 p-0 divide-y divide-border">
                        {data.credit_alerts.map((c) => {
                          const pct = Math.round((c.ar_balance / c.credit_limit) * 100);
                          return (
                            <li key={c.customer_code} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                              <div>
                                <div className="font-semibold text-foreground">{c.customer_name}</div>
                                <div className="text-muted-foreground">{c.segment} ({c.city})</div>
                              </div>
                              <div className="text-right font-mono-num">
                                <span className="font-semibold text-[var(--status-warn-fg)]">{pct}% terpakai</span>
                                <div className="text-xs text-muted-foreground">
                                  {formatCompactIDR(c.ar_balance)} / {formatCompactIDR(c.credit_limit)}
                                </div>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </Card>

                <Card className="overflow-hidden">
                  <CardHeader>
                    <CardTitle>Jurnal Buku Besar Terbaru (FI-GL)</CardTitle>
                    <Link to="/fi" className="text-xs font-semibold text-primary no-underline hover:underline">
                      Buka General Ledger (FB50)
                    </Link>
                  </CardHeader>
                  {recentJournals.length === 0 ? (
                    <div className="p-4">
                      <EmptyState
                        title="Belum ada jurnal terbaru"
                        description="Transaksi manual maupun auto-journal dari modul operasional akan tampil di sini."
                      />
                    </div>
                  ) : (
                    <ul className="list-none m-0 p-0 divide-y divide-border">
                      {recentJournals.map((j) => (
                        <li key={j.journal_no} className="px-4 py-3 text-xs space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono-num font-semibold text-foreground">
                              {j.journal_no} ({j.source_module})
                            </span>
                            <span className="font-mono-num font-semibold text-primary">
                              {formatIDR(j.total_debit)}
                            </span>
                          </div>
                          <div className="text-sm text-[var(--ink-secondary)]">{j.description}</div>
                          <div className="text-xs text-muted-foreground flex justify-between">
                            <span>Ref: {j.ref_doc || '-'}</span>
                            <span>{formatTimestamp(j.created_at)}</span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </div>

              {/* Right 4 cols: Interactive Monthly Calendar & Today's Schedule */}
              <div className="xl:col-span-4">
                <CalendarScheduleCard approvals={data.approvals} journals={recentJournals} />
              </div>
            </div>
          )}
        </>
      )}

      {/* Detail-Only Modal Dialog for KPI Cards */}
      {typeof document !== 'undefined' &&
        data &&
        createPortal(
          <AnimatePresence>
            {activeKpiModal && (
              <div
                className="fixed inset-0 z-[120] flex items-center justify-center p-4"
                role="dialog"
                aria-modal="true"
                aria-labelledby="kpi-detail-modal-title"
              >
                <motion.button
                  type="button"
                  aria-label="Tutup dialog detail"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  onClick={() => setActiveKpiModal(null)}
                  className="fixed inset-0 bg-black/55 backdrop-blur-[2px] border-0 cursor-pointer"
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 8 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                  className="relative z-10 w-full max-w-lg rounded-2xl border border-border bg-card text-card-foreground shadow-2xl p-6 space-y-5 max-h-[85vh] overflow-y-auto"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-10 h-10 rounded-xl bg-accent text-accent-foreground flex items-center justify-center shrink-0">
                        {activeKpiModal === 'cash' && <AnimatedWalletIcon animate className="w-5 h-5" />}
                        {activeKpiModal === 'ar' && <AnimatedReceiptIcon animate className="w-5 h-5" />}
                        {activeKpiModal === 'inv' && <AnimatedPackageIcon animate className="w-5 h-5" />}
                        {activeKpiModal === 'rev' && <AnimatedTrendingUpIcon animate className="w-5 h-5" />}
                      </span>
                      <div className="min-w-0">
                        <h2 id="kpi-detail-modal-title" className="text-base font-semibold text-foreground m-0 truncate">
                          {activeKpiModal === 'cash' && 'Kas & Bank (110100)'}
                          {activeKpiModal === 'ar' && 'Piutang Usaha AR (112000)'}
                          {activeKpiModal === 'inv' && 'Nilai Persediaan (114000)'}
                          {activeKpiModal === 'rev' && 'Pendapatan Domestik (410100)'}
                        </h2>
                        <p className="text-xs text-muted-foreground m-0 mt-0.5">
                          {activeKpiModal === 'cash' && 'Akun Aset Lancar • Buku Besar Keuangan (FI-GL)'}
                          {activeKpiModal === 'ar' && 'Akun Piutang Pelanggan • Sales & Receivables (SD / FI-AR)'}
                          {activeKpiModal === 'inv' && 'Valuasi Stok Gudang • Warehouse Management (WM)'}
                          {activeKpiModal === 'rev' && 'Akun Pendapatan Operasional • Controlling & Sales'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveKpiModal(null)}
                      aria-label="Tutup"
                      className="w-8 h-8 rounded-lg border border-border bg-muted/60 hover:bg-muted text-foreground inline-flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
                        <path d="M18 6 6 18" />
                        <path d="m6 6 12 12" />
                      </svg>
                    </button>
                  </div>

                  <div className="rounded-xl bg-muted/50 border border-border/70 p-4">
                    <div className="text-xs text-muted-foreground">Saldo / Nilai Tercatat</div>
                    <div className="mt-1 text-2xl font-semibold font-mono-num text-foreground">
                      {activeKpiModal === 'cash' && formatIDR(data.cash_balance)}
                      {activeKpiModal === 'ar' && formatIDR(data.ar_balance)}
                      {activeKpiModal === 'inv' && formatIDR(data.inventory_value)}
                      {activeKpiModal === 'rev' && formatIDR(data.monthly_revenue)}
                    </div>
                    <div className="mt-1 text-xs font-mono-num text-muted-foreground">
                      Ringkas:{' '}
                      {activeKpiModal === 'cash' && formatCompactIDR(data.cash_balance)}
                      {activeKpiModal === 'ar' && formatCompactIDR(data.ar_balance)}
                      {activeKpiModal === 'inv' && formatCompactIDR(data.inventory_value)}
                      {activeKpiModal === 'rev' && formatCompactIDR(data.monthly_revenue)}
                    </div>
                  </div>

                  {activeKpiModal === 'cash' && (
                    <div className="space-y-3 text-xs">
                      <dl className="grid grid-cols-2 gap-3 m-0">
                        <div className="rounded-xl border border-border/70 p-3">
                          <dt className="text-muted-foreground">Kode Akun GL</dt>
                          <dd className="mt-1 font-mono-num font-semibold text-foreground m-0">110100</dd>
                        </div>
                        <div className="rounded-xl border border-border/70 p-3">
                          <dt className="text-muted-foreground">Porsi Komposisi Akun</dt>
                          <dd className="mt-1 font-mono-num font-semibold text-foreground m-0">
                            {pieChartData.find((s) => s.name === 'Kas & Bank')?.pct ?? 0}%
                          </dd>
                        </div>
                      </dl>
                      <div className="space-y-2">
                        <div className="font-semibold text-foreground">Mutasi Jurnal Terbaru</div>
                        {recentJournals.length === 0 ? (
                          <p className="text-muted-foreground m-0">Belum ada transaksi jurnal tercatat.</p>
                        ) : (
                          <ul className="list-none m-0 p-0 divide-y divide-border rounded-xl border border-border/70">
                            {recentJournals.slice(0, 3).map((j) => (
                              <li key={j.journal_no} className="px-3 py-2.5 flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="font-mono-num font-semibold text-foreground">{j.journal_no}</div>
                                  <div className="text-muted-foreground truncate">{j.description}</div>
                                </div>
                                <span className="font-mono-num font-semibold text-foreground shrink-0">
                                  {formatIDR(j.total_debit)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  )}

                  {activeKpiModal === 'ar' && (
                    <div className="space-y-3 text-xs">
                      <dl className="grid grid-cols-2 gap-3 m-0">
                        <div className="rounded-xl border border-border/70 p-3">
                          <dt className="text-muted-foreground">Kode Akun GL</dt>
                          <dd className="mt-1 font-mono-num font-semibold text-foreground m-0">112000</dd>
                        </div>
                        <div className="rounded-xl border border-border/70 p-3">
                          <dt className="text-muted-foreground">Peringatan Kredit (&ge; 80%)</dt>
                          <dd className="mt-1 font-mono-num font-semibold text-foreground m-0">
                            {data.credit_warning_count} pelanggan
                          </dd>
                        </div>
                      </dl>
                      <div className="space-y-2">
                        <div className="font-semibold text-foreground">Detail Eksposur Kredit Pelanggan</div>
                        {data.credit_alerts.length === 0 ? (
                          <p className="text-muted-foreground m-0">Semua pelanggan berada dalam batas kredit aman.</p>
                        ) : (
                          <ul className="list-none m-0 p-0 divide-y divide-border rounded-xl border border-border/70">
                            {data.credit_alerts.map((c) => {
                              const pct = Math.round((c.ar_balance / Math.max(c.credit_limit, 1)) * 100);
                              return (
                                <li key={c.customer_code} className="px-3 py-2.5 flex items-center justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="font-semibold text-foreground truncate">{c.customer_name}</div>
                                    <div className="text-muted-foreground">{c.segment} • {c.city}</div>
                                  </div>
                                  <div className="text-right font-mono-num shrink-0">
                                    <div className="font-semibold text-[var(--status-warn-fg)]">{pct}%</div>
                                    <div className="text-muted-foreground">
                                      {formatCompactIDR(c.ar_balance)} / {formatCompactIDR(c.credit_limit)}
                                    </div>
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>
                    </div>
                  )}

                  {activeKpiModal === 'inv' && (
                    <div className="space-y-3 text-xs">
                      <dl className="grid grid-cols-2 gap-3 m-0">
                        <div className="rounded-xl border border-border/70 p-3">
                          <dt className="text-muted-foreground">Kode Akun GL</dt>
                          <dd className="mt-1 font-mono-num font-semibold text-foreground m-0">114000</dd>
                        </div>
                        <div className="rounded-xl border border-border/70 p-3">
                          <dt className="text-muted-foreground">Di Bawah Reorder Point</dt>
                          <dd className="mt-1 font-mono-num font-semibold text-foreground m-0">
                            {data.low_stock_count} material
                          </dd>
                        </div>
                      </dl>
                      <div className="space-y-2">
                        <div className="font-semibold text-foreground">Material Perlu Pengadaan Ulang</div>
                        {data.low_stock_items.length === 0 ? (
                          <p className="text-muted-foreground m-0">Seluruh stok material berada di atas batas minimum.</p>
                        ) : (
                          <ul className="list-none m-0 p-0 divide-y divide-border rounded-xl border border-border/70">
                            {data.low_stock_items.map((m) => (
                              <li key={m.material_code} className="px-3 py-2.5 flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="font-semibold text-foreground truncate">{m.material_name}</div>
                                  <div className="font-mono-num text-muted-foreground">
                                    {m.material_code} • {m.warehouse}
                                  </div>
                                </div>
                                <div className="text-right font-mono-num shrink-0">
                                  <div className="font-semibold text-[var(--status-danger-fg)]">
                                    {m.stock_qty} {m.uom}
                                  </div>
                                  <div className="text-muted-foreground">Min: {m.reorder_point}</div>
                                </div>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  )}

                  {activeKpiModal === 'rev' && (
                    <div className="space-y-3 text-xs">
                      <dl className="grid grid-cols-3 gap-3 m-0">
                        <div className="rounded-xl border border-border/70 p-3">
                          <dt className="text-muted-foreground">Kode Akun GL</dt>
                          <dd className="mt-1 font-mono-num font-semibold text-foreground m-0">410100</dd>
                        </div>
                        <div className="rounded-xl border border-border/70 p-3">
                          <dt className="text-muted-foreground">Approval Pending</dt>
                          <dd className="mt-1 font-mono-num font-semibold text-foreground m-0">
                            {data.pending_approvals} dok
                          </dd>
                        </div>
                        <div className="rounded-xl border border-border/70 p-3">
                          <dt className="text-muted-foreground">Work Order Aktif</dt>
                          <dd className="mt-1 font-mono-num font-semibold text-foreground m-0">
                            {data.open_work_orders} WO
                          </dd>
                        </div>
                      </dl>
                      <div className="space-y-2">
                        <div className="font-semibold text-foreground">Aktivitas Jurnal Terakhir</div>
                        {recentJournals.length === 0 ? (
                          <p className="text-muted-foreground m-0">Belum ada jurnal pendapatan terbaru.</p>
                        ) : (
                          <ul className="list-none m-0 p-0 divide-y divide-border rounded-xl border border-border/70">
                            {recentJournals.slice(0, 3).map((j) => (
                              <li key={j.journal_no} className="px-3 py-2.5 flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="font-mono-num font-semibold text-foreground">
                                    {j.journal_no} ({j.source_module})
                                  </div>
                                  <div className="text-muted-foreground truncate">{j.description}</div>
                                </div>
                                <span className="font-mono-num font-semibold text-primary shrink-0">
                                  {formatIDR(j.total_debit)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  )}
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
};

export default DashboardPage;
