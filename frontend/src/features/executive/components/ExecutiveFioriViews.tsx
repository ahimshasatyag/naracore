import React, { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useErpQuery } from '@/hooks/use-erp-query';
import { useUIStore } from '@/stores';
import { formatCompactIDR, formatIDR } from '@/lib/api';
import type { COAAccount, CostCenter, DashboardSummary, JournalEntry } from '@/types/erp';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { FioriWorkbench, StatusBadge } from '@/components/fiori/FioriWorkbench';
import { FioriAnalyticsFloorplan } from '@/components/fiori/floorplans/FioriAnalyticsFloorplan';

interface FIResponse {
  coa: COAAccount[];
  journals: JournalEntry[];
}

export const ManagementKPIView: React.FC = () => {
  const dash = useErpQuery<DashboardSummary>('/api/dashboard', 'Gagal memuat Management KPI');
  const co = useErpQuery<{ cost_centers: CostCenter[] }>('/api/co', 'Gagal memuat Cost Center');

  const centers = co.data?.cost_centers || [];
  const d = dash.data;

  const barData = centers.map((c) => ({
    name: c.cc_code,
    primary: c.actual_spend,
    secondary: c.annual_budget,
  }));

  const pieData = d
    ? [
        { name: 'Kas & Bank', value: Math.max(0, d.cash_balance) },
        { name: 'Piutang AR', value: Math.max(0, d.ar_balance) },
        { name: 'Persediaan', value: Math.max(0, d.inventory_value) },
        { name: 'Pendapatan', value: Math.max(0, d.monthly_revenue) },
      ]
    : [];

  const gauges = centers.map((c) => ({
    label: `${c.cc_code} - ${c.cc_name}`,
    sublabel: c.profit_center,
    actualLabel: formatCompactIDR(c.actual_spend),
    targetLabel: formatCompactIDR(c.annual_budget),
    pct: (c.actual_spend / Math.max(c.annual_budget, 1)) * 100,
  }));

  return (
    <FioriAnalyticsFloorplan
      title="Management KPI Cockpit"
      subtitle="Visualisasi realisasi anggaran per Cost Center, komposisi aset operasional, dan rasio serapan anggaran langsung dari Supabase."
      tcode="KPI01"
      barTitle="Realisasi vs Anggaran Tahunan per Cost Center (IDR)"
      barData={barData}
      barPrimaryName="Realisasi"
      barSecondaryName="Anggaran"
      pieTitle="Komposisi Posisi Keuangan Live"
      pieData={pieData}
      gaugesTitle="Tingkat Serapan Anggaran Unit Kerja"
      gauges={gauges}
      loading={dash.loading || co.loading}
      error={dash.error || co.error}
      onRetry={() => {
        void dash.reload();
        void co.reload();
      }}
    />
  );
};

export const BusinessIntelligenceView: React.FC = () => {
  const theme = useUIStore((s) => s.theme);
  const fi = useErpQuery<FIResponse>('/api/fi', 'Gagal memuat Business Intelligence');
  const isDark = theme === 'dark';

  const coa = fi.data?.coa || [];
  const journals = fi.data?.journals || [];

  const moduleBreakdown = useMemo(() => {
    const map = new Map<string, { module: string; count: number; volume: number }>();
    journals.forEach((j) => {
      const cur = map.get(j.source_module) || { module: j.source_module, count: 0, volume: 0 };
      cur.count += 1;
      cur.volume += j.total_debit;
      map.set(j.source_module, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.volume - a.volume);
  }, [journals]);

  const totalVolume = moduleBreakdown.reduce((acc, m) => acc + m.volume, 0);

  return (
    <FioriWorkbench
      title="Business Intelligence & Ledger Analytics"
      subtitle="Analisis volume transaksi jurnal per modul sumber dan distribusi saldo Chart of Accounts dari data live Supabase."
      tcode="BI01"
      activeRoute="/businessintelligence"
      loading={fi.loading}
      error={fi.error}
      onRetry={() => void fi.reload()}
      metrics={[
        { label: 'Total Volume Jurnal', value: formatCompactIDR(totalVolume), detail: `${journals.length} dokumen jurnal` },
        { label: 'Modul Aktif', value: String(moduleBreakdown.length), detail: 'Sumber auto-journal' },
        { label: 'Akun COA Aktif', value: String(coa.length), detail: 'Tabel fi_coa' },
        {
          label: 'Rata-rata Jurnal',
          value: formatCompactIDR(journals.length > 0 ? totalVolume / journals.length : 0),
          detail: 'Per transaksi GL',
        },
      ]}
      topSection={
        moduleBreakdown.length > 0 ? (
          <Card className="p-4">
            <CardHeader className="px-0 pt-0 pb-3 border-0">
              <CardTitle>Volume Transaksi Jurnal per Modul Sumber (IDR)</CardTitle>
            </CardHeader>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={moduleBreakdown} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(224,237,254,0.12)' : 'rgba(9,7,79,0.1)'} />
                  <XAxis dataKey="module" tick={{ fontSize: 12, fill: isDark ? '#E0E0E0' : '#1C1C1C' }} />
                  <YAxis
                    tickFormatter={(v: number) => formatCompactIDR(v)}
                    tick={{ fontSize: 11, fill: isDark ? '#A3A3A3' : '#525252' }}
                    width={86}
                  />
                  <Tooltip formatter={(value) => formatIDR(Number(value ?? 0))} />
                  <Bar dataKey="volume" fill={isDark ? '#E0EDFE' : '#09074F'} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        ) : null
      }
      rows={moduleBreakdown}
      rowKey={(r) => r.module}
      columns={[
        { key: 'module', header: 'Modul Sumber', render: (r) => <StatusBadge status={r.module} /> },
        { key: 'count', header: 'Jumlah Jurnal', align: 'right', mono: true, render: (r) => r.count },
        { key: 'volume', header: 'Total Nilai Debit (IDR)', align: 'right', mono: true, render: (r) => formatIDR(r.volume) },
        {
          key: 'share',
          header: 'Kontribusi',
          align: 'right',
          mono: true,
          render: (r) => `${totalVolume > 0 ? ((r.volume / totalVolume) * 100).toFixed(1) : '0.0'}%`,
          csvValue: (r) => (totalVolume > 0 ? Number(((r.volume / totalVolume) * 100).toFixed(1)) : 0),
        },
      ]}
    />
  );
};
