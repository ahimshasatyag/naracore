import React from 'react';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatCompactIDR, formatIDR } from '@/lib/api';
import type { Project } from '@/types/erp';
import { FioriWorkbench, StatusBadge } from '@/components/fiori/FioriWorkbench';
import { FioriAnalyticsFloorplan } from '@/components/fiori/floorplans/FioriAnalyticsFloorplan';
import { FioriTreeCapacityFloorplan } from '@/components/fiori/floorplans/FioriTreeCapacityFloorplan';

export type PSFioriVariant = 'wbsstructure' | 'projectcostplanning' | 'projectactualcost';

export const PSFioriView: React.FC<{ variant: PSFioriVariant }> = ({ variant }) => {
  const { data, loading, error, reload } = useErpQuery<{ projects: Project[] }>(
    '/api/ps',
    'Gagal memuat Project System'
  );
  const projects = data?.projects || [];

  if (variant === 'wbsstructure') {
    const nodes = projects.map((p) => ({
      id: p.project_code,
      code: `${p.project_code} / ${p.wbs_root}`,
      title: p.project_name,
      subtitle: `WBS Root ${p.wbs_root}`,
      progressPct: p.progress_pct,
      primaryMetric: `${p.progress_pct}% Selesai`,
      secondaryMetric: `RAB ${formatCompactIDR(p.budget_rab)}`,
      status: p.status,
      children: [
        { label: 'Anggaran RAB', value: formatIDR(p.budget_rab), mono: true },
        { label: 'Realisasi Biaya', value: formatIDR(p.actual_cost), mono: true },
        { label: 'Termin Tertagih', value: formatIDR(p.billed_amount), mono: true },
      ],
    }));

    return (
      <FioriTreeCapacityFloorplan
        title="WBS Structure & Physical Progress"
        subtitle="Hierarki Work Breakdown System (WBS) lengkap dengan progres fisik, realisasi biaya, dan penagihan termin."
        tcode="CJ02"
        nodes={nodes}
        loading={loading}
        error={error}
        onRetry={() => void reload()}
      />
    );
  }

  if (variant === 'projectcostplanning') {
    return (
      <FioriAnalyticsFloorplan
        title="Project Cost Planning & RAB Variance"
        subtitle="Analisis komparatif anggaran RAB terhadap realisasi biaya aktual untuk setiap proyek aktif."
        tcode="CJ40"
        barTitle="Realisasi Biaya vs Anggaran RAB per Proyek (IDR)"
        barData={projects.map((p) => ({
          name: p.project_code,
          primary: p.actual_cost,
          secondary: p.budget_rab,
        }))}
        barPrimaryName="Realisasi Biaya"
        barSecondaryName="Anggaran RAB"
        pieTitle="Distribusi Anggaran Proyek"
        pieData={projects.map((p) => ({ name: p.project_code, value: p.budget_rab }))}
        gaugesTitle="Serapan Anggaran per Proyek"
        gauges={projects.map((p) => ({
          label: `${p.project_code} - ${p.project_name}`,
          sublabel: p.wbs_root,
          actualLabel: formatCompactIDR(p.actual_cost),
          targetLabel: formatCompactIDR(p.budget_rab),
          pct: (p.actual_cost / Math.max(p.budget_rab, 1)) * 100,
        }))}
        loading={loading}
        error={error}
        onRetry={() => void reload()}
      />
    );
  }

  const totalBudget = projects.reduce((a, b) => a + b.budget_rab, 0);
  const totalActual = projects.reduce((a, b) => a + b.actual_cost, 0);
  const totalBilled = projects.reduce((a, b) => a + b.billed_amount, 0);

  return (
    <FioriWorkbench
      title="Project Actual Cost & Billing Ledger (CJI3)"
      subtitle="Rincian biaya aktual proyek, termin tertagih, serta selisih pagu RAB dari tabel ps_projects."
      tcode="CJI3"
      activeRoute="/projectactualcost"
      loading={loading}
      error={error}
      onRetry={() => void reload()}
      metrics={[
        { label: 'Total Anggaran RAB', value: formatCompactIDR(totalBudget), detail: `${projects.length} proyek` },
        { label: 'Total Biaya Aktual', value: formatCompactIDR(totalActual), detail: 'Realisasi berjalan' },
        { label: 'Total Termin Tertagih', value: formatCompactIDR(totalBilled), detail: 'Penagihan progres' },
        { label: 'Sisa Pagu RAB', value: formatCompactIDR(totalBudget - totalActual), detail: 'Margin anggaran' },
      ]}
      rows={projects}
      rowKey={(r) => r.project_code}
      statusAccessor={(r) => r.status}
      columns={[
        { key: 'project_code', header: 'Kode Proyek', mono: true, render: (r) => <span className="font-semibold">{r.project_code}</span> },
        { key: 'project_name', header: 'Nama Proyek', render: (r) => r.project_name },
        { key: 'budget_rab', header: 'RAB', align: 'right', mono: true, render: (r) => formatIDR(r.budget_rab) },
        { key: 'actual_cost', header: 'Actual Cost', align: 'right', mono: true, render: (r) => formatIDR(r.actual_cost) },
        { key: 'billed_amount', header: 'Tertagih', align: 'right', mono: true, render: (r) => formatIDR(r.billed_amount) },
        { key: 'progress_pct', header: 'Progres', align: 'right', mono: true, render: (r) => `${r.progress_pct}%` },
        { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]}
    />
  );
};
