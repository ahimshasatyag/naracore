import React, { useMemo } from 'react';
import { useErpQuery } from '@/hooks/use-erp-query';
import type { Material, StockMovement } from '@/types/erp';
import { FioriAnalyticsFloorplan } from '@/components/fiori/floorplans/FioriAnalyticsFloorplan';

interface WMResponse {
  materials: Material[];
  movements: StockMovement[];
}

export const MonitorPage: React.FC = () => {
  const { data, loading, error, reload } = useErpQuery<WMResponse>('/api/wm', 'Gagal memuat Warehouse Stock Monitor');
  const materials = data?.materials || [];

  const warehouseGroups = useMemo(() => {
    const map = new Map<string, number>();
    materials.forEach((m) => {
      map.set(m.warehouse, (map.get(m.warehouse) || 0) + m.stock_qty * m.unit_cost);
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [materials]);

  return (
    <FioriAnalyticsFloorplan
      title="Warehouse Stock Monitor"
      subtitle="Analisis visual nilai persediaan per material, distribusi aset per gudang, dan rasio kecukupan stok."
      tcode="LX02"
      barTitle="Valuasi Persediaan per SKU Material (IDR)"
      barData={materials.map((m) => ({ name: m.material_code, primary: m.stock_qty * m.unit_cost }))}
      barPrimaryName="Nilai Stok"
      pieTitle="Distribusi Valuasi per Gudang"
      pieData={warehouseGroups}
      gaugesTitle="Tingkat Kecukupan Stok terhadap Reorder Point"
      gauges={materials.map((m) => ({
        label: `${m.material_code} - ${m.material_name}`,
        sublabel: m.warehouse,
        actualLabel: `${m.stock_qty} ${m.uom}`,
        targetLabel: `Min ${m.reorder_point} ${m.uom}`,
        pct: Math.min(100, (m.stock_qty / Math.max(m.reorder_point * 2, 1)) * 100),
      }))}
      loading={loading}
      error={error}
      onRetry={() => void reload()}
    />
  );
};

export default MonitorPage;
