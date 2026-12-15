import React, { useMemo } from 'react';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatCompactIDR, formatIDR } from '@/lib/api';
import type { COAAccount, CostCenter, Customer, Material } from '@/types/erp';
import { FioriWorkbench } from '@/components/fiori/FioriWorkbench';
import { FioriAnalyticsFloorplan } from '@/components/fiori/floorplans/FioriAnalyticsFloorplan';
import { FioriMasterDetailFloorplan } from '@/components/fiori/floorplans/FioriMasterDetailFloorplan';
import { FioriTreeCapacityFloorplan } from '@/components/fiori/floorplans/FioriTreeCapacityFloorplan';

export type COFioriVariant =
  | 'profitcenter'
  | 'costreposting'
  | 'internalorder'
  | 'materialcosting'
  | 'materialledger'
  | 'creditmanagement'
  | 'treasuryrisk';

export const COFioriView: React.FC<{ variant: COFioriVariant }> = ({ variant }) => {
  const co = useErpQuery<{ cost_centers: CostCenter[] }>('/api/co', 'Gagal memuat Controlling');
  const wm = useErpQuery<{ materials: Material[] }>('/api/wm', 'Gagal memuat material costing');
  const sd = useErpQuery<{ customers: Customer[] }>('/api/sd', 'Gagal memuat credit management');
  const fi = useErpQuery<{ coa: COAAccount[] }>('/api/fi', 'Gagal memuat treasury');

  const centers = co.data?.cost_centers || [];

  const profitCenters = useMemo(() => {
    const map = new Map<string, { profit_center: string; units: number; budget: number; actual: number }>();
    centers.forEach((c) => {
      const cur = map.get(c.profit_center) || { profit_center: c.profit_center, units: 0, budget: 0, actual: 0 };
      cur.units += 1;
      cur.budget += c.annual_budget;
      cur.actual += c.actual_spend;
      map.set(c.profit_center, cur);
    });
    return Array.from(map.values());
  }, [centers]);

  if (variant === 'profitcenter') {
    return (
      <FioriAnalyticsFloorplan
        title="Profit Center Accounting"
        subtitle="Analisis komparatif anggaran dan realisasi beban operasional yang diagregasi per Profit Center."
        tcode="KE51"
        barTitle="Realisasi vs Anggaran per Profit Center (IDR)"
        barData={profitCenters.map((p) => ({ name: p.profit_center, primary: p.actual, secondary: p.budget }))}
        barPrimaryName="Realisasi"
        barSecondaryName="Anggaran"
        pieTitle="Distribusi Pagu Anggaran Profit Center"
        pieData={profitCenters.map((p) => ({ name: p.profit_center, value: p.budget }))}
        gaugesTitle="Tingkat Serapan per Profit Center"
        gauges={profitCenters.map((p) => ({
          label: p.profit_center,
          sublabel: `${p.units} Cost Center`,
          actualLabel: formatCompactIDR(p.actual),
          targetLabel: formatCompactIDR(p.budget),
          pct: (p.actual / Math.max(p.budget, 1)) * 100,
        }))}
        loading={co.loading}
        error={co.error}
        onRetry={() => void co.reload()}
      />
    );
  }

  if (variant === 'materialcosting' || variant === 'materialledger') {
    const materials = wm.data?.materials || [];
    const isLedger = variant === 'materialledger';
    return (
      <FioriMasterDetailFloorplan
        title={isLedger ? 'Material Ledger Valuation' : 'Material Costing Estimate'}
        subtitle={
          isLedger
            ? 'Inspeksi metode valuasi (FIFO / Average) dan eksposur nilai persediaan setiap SKU.'
            : 'Kalkulasi harga pokok standar per unit material dan total nilai aset stok gudang.'
        }
        tcode={isLedger ? 'CKM3N' : 'CK11N'}
        activeRoute={isLedger ? '/materialledger' : '/materialcosting'}
        loading={wm.loading}
        error={wm.error}
        onRetry={() => void wm.reload()}
        searchPlaceholder="Cari kode atau nama material..."
        items={materials.map((m) => ({
          id: m.material_code,
          code: m.material_code,
          title: m.material_name,
          subtitle: `Gudang ${m.warehouse} | ${m.valuation_method}`,
          highlightValue: formatIDR(m.unit_cost),
          status: m.valuation_method,
          fields: [
            { label: 'Kode Material', value: m.material_code, mono: true },
            { label: 'Metode Valuasi', value: m.valuation_method, mono: true },
            { label: 'Harga Pokok / Unit', value: formatIDR(m.unit_cost), mono: true },
            { label: 'Stok Berjalan', value: `${m.stock_qty} ${m.uom}`, mono: true },
            { label: 'Total Nilai Valuasi', value: formatIDR(m.stock_qty * m.unit_cost), mono: true },
            { label: 'Titik Reorder', value: `${m.reorder_point} ${m.uom}`, mono: true },
          ],
        }))}
      />
    );
  }

  if (variant === 'creditmanagement') {
    const customers = sd.data?.customers || [];
    return (
      <FioriTreeCapacityFloorplan
        title="Enterprise Credit Management"
        subtitle="Profil eksposur risiko piutang dan tingkat utilisasi batas kredit seluruh pelanggan aktif."
        tcode="UKM_BP"
        loading={sd.loading}
        error={sd.error}
        onRetry={() => void sd.reload()}
        nodes={customers.map((c) => {
          const pct = (c.ar_balance / Math.max(c.credit_limit, 1)) * 100;
          return {
            id: c.customer_code,
            code: c.customer_code,
            title: c.customer_name,
            subtitle: `${c.segment} (${c.city})`,
            progressPct: pct,
            primaryMetric: formatIDR(c.ar_balance),
            secondaryMetric: `Pagu ${formatIDR(c.credit_limit)}`,
            status: pct >= 80 ? 'CREDIT_HOLD' : 'ACTIVE',
            children: [
              { label: 'Credit Limit', value: formatIDR(c.credit_limit), mono: true },
              { label: 'Saldo AR', value: formatIDR(c.ar_balance), mono: true },
              { label: 'Sisa Limit', value: formatIDR(Math.max(0, c.credit_limit - c.ar_balance)), mono: true },
            ],
          };
        })}
      />
    );
  }

  if (variant === 'treasuryrisk') {
    const coa = fi.data?.coa || [];
    const liquid = coa.filter((a) => a.account_type === 'ASSET' || a.account_type === 'LIABILITY');
    const totalAsset = liquid.filter((a) => a.account_type === 'ASSET').reduce((x, y) => x + y.balance, 0);
    return (
      <FioriAnalyticsFloorplan
        title="Treasury & Liquidity Risk Cockpit"
        subtitle="Pemetaan posisi likuiditas aset lancar terhadap kewajiban jangka pendek dari Buku Besar."
        tcode="FF7A"
        barTitle="Saldo Akun Aset & Liabilitas (IDR)"
        barData={liquid.map((a) => ({ name: a.account_code, primary: a.balance }))}
        barPrimaryName="Saldo Akun"
        pieTitle="Komposisi Posisi Likuiditas"
        pieData={liquid.map((a) => ({ name: a.account_name, value: Math.max(0, a.balance) }))}
        gaugesTitle="Proporsi Akun terhadap Total Aset"
        gauges={liquid.map((a) => ({
          label: `${a.account_code} - ${a.account_name}`,
          sublabel: a.account_type,
          actualLabel: formatIDR(a.balance),
          pct: totalAsset > 0 ? (a.balance / totalAsset) * 100 : 0,
        }))}
        loading={fi.loading}
        error={fi.error}
        onRetry={() => void fi.reload()}
      />
    );
  }

  const isInternal = variant === 'internalorder';
  const totalBudget = centers.reduce((a, b) => a + b.annual_budget, 0);
  const totalActual = centers.reduce((a, b) => a + b.actual_spend, 0);

  return (
    <FioriWorkbench
      title={isInternal ? 'Internal Order Controlling (KO01)' : 'Manual Cost Reposting (KB11N)'}
      subtitle={
        isInternal
          ? 'Pemantauan alokasi anggaran internal order per Cost Center dan sisa pagu berjalan.'
          : 'Daftar Cost Center untuk reposting beban antar unit kerja sesuai realisasi operasional.'
      }
      tcode={isInternal ? 'KO01' : 'KB11N'}
      activeRoute={isInternal ? '/internalorder' : '/costreposting'}
      loading={co.loading}
      error={co.error}
      onRetry={() => void co.reload()}
      metrics={[
        { label: 'Cost Center Aktif', value: String(centers.length), detail: 'Tabel co_cost_centers' },
        { label: 'Total Anggaran', value: formatCompactIDR(totalBudget), detail: 'Pagu tahunan' },
        { label: 'Realisasi', value: formatCompactIDR(totalActual), detail: `${totalBudget > 0 ? Math.round((totalActual / totalBudget) * 100) : 0}% terserap` },
        { label: 'Sisa Pagu', value: formatCompactIDR(totalBudget - totalActual), detail: 'Tersedia' },
      ]}
      rows={centers}
      rowKey={(r) => r.cc_code}
      columns={[
        { key: 'cc_code', header: 'Cost Center', mono: true, render: (r) => <span className="font-semibold">{r.cc_code}</span> },
        { key: 'cc_name', header: 'Unit / Departemen', render: (r) => r.cc_name },
        { key: 'profit_center', header: 'Profit Center', mono: true, render: (r) => r.profit_center },
        { key: 'annual_budget', header: 'Anggaran', align: 'right', mono: true, render: (r) => formatIDR(r.annual_budget) },
        { key: 'actual_spend', header: 'Realisasi', align: 'right', mono: true, render: (r) => formatIDR(r.actual_spend) },
        { key: 'remaining', header: 'Sisa Pagu', align: 'right', mono: true, render: (r) => formatIDR(r.annual_budget - r.actual_spend) },
      ]}
    />
  );
};
