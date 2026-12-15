import React, { useMemo } from 'react';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatCompactIDR, formatIDR } from '@/lib/api';
import type { Material, WorkOrder } from '@/types/erp';
import { FioriWorkbench, StatusBadge } from '@/components/fiori/FioriWorkbench';
import { FioriAnalyticsFloorplan } from '@/components/fiori/floorplans/FioriAnalyticsFloorplan';
import { FioriKanbanFloorplan } from '@/components/fiori/floorplans/FioriKanbanFloorplan';
import { FioriMasterDetailFloorplan } from '@/components/fiori/floorplans/FioriMasterDetailFloorplan';
import { FioriTreeCapacityFloorplan } from '@/components/fiori/floorplans/FioriTreeCapacityFloorplan';
import PPWorkspace from '@/features/production/components/PPWorkspace';

export type PPFioriVariant =
  | 'workcenter'
  | 'productionrouting'
  | 'demandmanagement'
  | 'mrpliverun'
  | 'stockrequirements'
  | 'productionorder'
  | 'orderconfirmation';

export const PPFioriView: React.FC<{ variant: PPFioriVariant }> = ({ variant }) => {
  const pp = useErpQuery<{ work_orders: WorkOrder[] }>('/api/pp', 'Gagal memuat Production Planning');
  const wm = useErpQuery<{ materials: Material[] }>('/api/wm', 'Gagal memuat material MRP');

  const workOrders = pp.data?.work_orders || [];
  const materials = wm.data?.materials || [];

  const workCenters = useMemo(() => {
    const map = new Map<string, { workCenter: string; orders: number; planned: number; completed: number; cogm: number }>();
    workOrders.forEach((wo) => {
      const cur = map.get(wo.work_center) || { workCenter: wo.work_center, orders: 0, planned: 0, completed: 0, cogm: 0 };
      cur.orders += 1;
      cur.planned += wo.planned_qty;
      cur.completed += wo.completed_qty;
      cur.cogm += wo.est_cogm;
      map.set(wo.work_center, cur);
    });
    return Array.from(map.values());
  }, [workOrders]);

  if (variant === 'orderconfirmation') {
    return <PPWorkspace />;
  }

  if (variant === 'workcenter') {
    const nodes = workCenters.map((wc) => ({
      id: wc.workCenter,
      code: 'WC',
      title: wc.workCenter,
      subtitle: `${wc.orders} Work Order terjadwal`,
      progressPct: wc.planned > 0 ? (wc.completed / wc.planned) * 100 : 0,
      primaryMetric: `${wc.completed} / ${wc.planned} unit`,
      secondaryMetric: `COGM ${formatCompactIDR(wc.cogm)}`,
      status: wc.completed >= wc.planned ? 'COMPLETED' : 'IN_PROGRESS',
      children: [
        { label: 'Jumlah WO', value: String(wc.orders), mono: true },
        { label: 'Sisa Target', value: `${Math.max(0, wc.planned - wc.completed)} unit`, mono: true },
        { label: 'Total Estimasi COGM', value: formatIDR(wc.cogm), mono: true },
      ],
    }));

    return (
      <FioriTreeCapacityFloorplan
        title="Work Center Capacity & Load"
        subtitle="Utilisasi kapasitas setiap lini manufaktur berdasarkan rasio output selesai terhadap target produksi."
        tcode="CR01"
        nodes={nodes}
        loading={pp.loading}
        error={pp.error}
        onRetry={() => void pp.reload()}
      />
    );
  }

  if (variant === 'productionrouting') {
    const items = workOrders.map((wo) => ({
      id: wo.wo_no,
      code: wo.wo_no,
      title: wo.product_name,
      subtitle: wo.work_center,
      highlightValue: `${wo.completed_qty}/${wo.planned_qty}`,
      status: wo.status,
      nextAction: { label: 'Konfirmasi Output (CO11N)', route: '/orderconfirmation' },
      fields: [
        { label: 'Nomor Work Order', value: wo.wo_no, mono: true },
        { label: 'Produk Manufaktur', value: wo.product_name },
        { label: 'Work Center Utama', value: wo.work_center },
        { label: 'Target Penyelesaian', value: wo.due_date, mono: true },
        { label: 'Progres Output', value: `${wo.completed_qty} / ${wo.planned_qty} unit`, mono: true },
        { label: 'Estimasi COGM', value: formatIDR(wo.est_cogm), mono: true },
      ],
      notes: 'Routing produksi menghubungkan kebutuhan bahan baku (BOM) dengan kapasitas work center dan konfirmasi hasil.',
    }));

    return (
      <FioriMasterDetailFloorplan
        title="Production Routing & Work Center Operations"
        subtitle="Inspeksi detail urutan operasi, alokasi work center, dan estimasi COGM per Work Order."
        tcode="CA01"
        activeRoute="/productionrouting"
        items={items}
        loading={pp.loading}
        error={pp.error}
        onRetry={() => void pp.reload()}
        searchPlaceholder="Cari nomor WO, produk, atau work center..."
      />
    );
  }

  if (variant === 'demandmanagement') {
    return (
      <FioriKanbanFloorplan
        title="Demand & Production Schedule Board"
        subtitle="Papan pemantauan jadwal produksi dari tahap perencanaan, eksekusi lini, hingga selesai."
        tcode="MD61"
        loading={pp.loading}
        error={pp.error}
        onRetry={() => void pp.reload()}
        primaryLink={{ label: 'Konfirmasi Output (CO11N)', route: '/orderconfirmation' }}
        columns={[
          {
            key: 'planned',
            title: 'Planned / Open',
            items: workOrders
              .filter((w) => w.status === 'OPEN' || w.status === 'PLANNED')
              .map((w) => ({
                id: w.wo_no,
                code: w.wo_no,
                title: w.product_name,
                subtitle: w.work_center,
                amountLabel: formatCompactIDR(w.est_cogm),
                metaText: `Target ${w.due_date}`,
                status: w.status,
                actionRoute: '/orderconfirmation',
                actionLabel: 'Mulai Konfirmasi',
              })),
          },
          {
            key: 'progress',
            title: 'In Progress',
            items: workOrders
              .filter((w) => w.status === 'IN_PROGRESS' || w.status === 'RELEASED')
              .map((w) => ({
                id: w.wo_no,
                code: w.wo_no,
                title: w.product_name,
                subtitle: w.work_center,
                amountLabel: `${w.completed_qty} / ${w.planned_qty} unit`,
                metaText: `Target ${w.due_date}`,
                status: w.status,
                actionRoute: '/orderconfirmation',
                actionLabel: 'Tambah Output',
              })),
          },
          {
            key: 'done',
            title: 'Completed',
            items: workOrders
              .filter((w) => w.status === 'COMPLETED')
              .map((w) => ({
                id: w.wo_no,
                code: w.wo_no,
                title: w.product_name,
                subtitle: w.work_center,
                amountLabel: `${w.completed_qty} unit`,
                metaText: formatCompactIDR(w.est_cogm),
                status: w.status,
              })),
          },
        ]}
      />
    );
  }

  if (variant === 'mrpliverun') {
    const barData = materials.map((m) => ({
      name: m.material_code,
      primary: m.stock_qty * m.unit_cost,
      secondary: m.reorder_point * m.unit_cost,
    }));
    const pieData = materials.map((m) => ({
      name: m.material_code,
      value: Math.max(1, m.stock_qty * m.unit_cost),
    }));
    const gauges = materials.map((m) => ({
      label: `${m.material_code} - ${m.material_name}`,
      sublabel: m.stock_qty <= m.reorder_point ? 'Perlu Planned Order' : 'Stok Aman',
      actualLabel: `${m.stock_qty} ${m.uom}`,
      targetLabel: `Reorder ${m.reorder_point}`,
      pct: Math.min(100, (m.stock_qty / Math.max(m.reorder_point * 2, 1)) * 100),
    }));

    return (
      <FioriAnalyticsFloorplan
        title="MRP Live Run Analytics"
        subtitle="Simulasi kebutuhan bersih material (Net Requirements) membandingkan nilai stok saat ini terhadap batas pengaman."
        tcode="MD01N"
        barTitle="Nilai Stok Aktual vs Batas Reorder per Material (IDR)"
        barData={barData}
        barPrimaryName="Nilai Stok Aktual"
        barSecondaryName="Batas Reorder"
        pieTitle="Komposisi Nilai Persediaan MRP"
        pieData={pieData}
        gaugesTitle="Status Kecukupan Material Hasil MRP"
        gauges={gauges}
        loading={wm.loading}
        error={wm.error}
        onRetry={() => void wm.reload()}
      />
    );
  }

  if (variant === 'stockrequirements') {
    const mrpRows = materials.map((m) => {
      const shortage = Math.max(0, m.reorder_point - m.stock_qty);
      return { ...m, plannedReceipt: shortage > 0 ? shortage + m.reorder_point : 0, status: shortage > 0 ? 'OPEN' : 'ACTIVE' };
    });

    return (
      <FioriWorkbench
        title="Stock / Requirements List (MD04)"
        subtitle="Daftar saldo persediaan, titik reorder, dan usulan Planned Order dari tabel mm_materials."
        tcode="MD04"
        activeRoute="/stockrequirements"
        loading={wm.loading}
        error={wm.error}
        onRetry={() => void wm.reload()}
        metrics={[
          { label: 'SKU Dipantau', value: String(mrpRows.length), detail: 'Tabel mm_materials' },
          { label: 'Perlu Pengadaan', value: String(mrpRows.filter((r) => r.plannedReceipt > 0).length), detail: 'Stok <= Reorder' },
          { label: 'Total Planned Order', value: `${mrpRows.reduce((a, b) => a + b.plannedReceipt, 0)} unit`, detail: 'Usulan MRP' },
          { label: 'Estimasi Nilai', value: formatCompactIDR(mrpRows.reduce((a, b) => a + b.plannedReceipt * b.unit_cost, 0)), detail: 'Kebutuhan dana' },
        ]}
        rows={mrpRows}
        rowKey={(r) => r.material_code}
        statusAccessor={(r) => r.status}
        columns={[
          { key: 'material_code', header: 'Material', mono: true, render: (r) => <span className="font-semibold">{r.material_code}</span> },
          { key: 'material_name', header: 'Deskripsi', render: (r) => r.material_name },
          { key: 'stock_qty', header: 'Stok Tersedia', align: 'right', mono: true, render: (r) => `${r.stock_qty} ${r.uom}` },
          { key: 'reorder_point', header: 'Reorder Point', align: 'right', mono: true, render: (r) => r.reorder_point },
          { key: 'plannedReceipt', header: 'Planned Receipt', align: 'right', mono: true, render: (r) => r.plannedReceipt },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        ]}
      />
    );
  }

  return (
    <FioriWorkbench
      title="Production Order List (CO01)"
      subtitle="Daftar seluruh Production Order (WO) beserta jadwal penyelesaian dan estimasi COGM."
      tcode="CO01"
      activeRoute="/productionorder"
      loading={pp.loading}
      error={pp.error}
      onRetry={() => void pp.reload()}
      metrics={[
        { label: 'Total Work Order', value: String(workOrders.length), detail: 'Tabel pp_work_orders' },
        { label: 'Target Output', value: `${workOrders.reduce((a, b) => a + b.planned_qty, 0)} unit`, detail: 'Planned qty' },
        { label: 'Output Selesai', value: `${workOrders.reduce((a, b) => a + b.completed_qty, 0)} unit`, detail: 'Actual qty' },
        { label: 'Total COGM', value: formatCompactIDR(workOrders.reduce((a, b) => a + b.est_cogm, 0)), detail: 'Estimasi biaya' },
      ]}
      rows={workOrders}
      rowKey={(r) => r.wo_no}
      statusAccessor={(r) => r.status}
      columns={[
        { key: 'wo_no', header: 'No. WO', mono: true, render: (r) => <span className="font-semibold">{r.wo_no}</span> },
        { key: 'product_name', header: 'Produk', render: (r) => r.product_name },
        { key: 'work_center', header: 'Work Center', render: (r) => r.work_center },
        { key: 'due_date', header: 'Target', mono: true, render: (r) => r.due_date },
        { key: 'progress', header: 'Progres', align: 'right', mono: true, render: (r) => `${r.completed_qty} / ${r.planned_qty}` },
        { key: 'est_cogm', header: 'COGM', align: 'right', mono: true, render: (r) => formatIDR(r.est_cogm) },
        { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]}
    />
  );
};
