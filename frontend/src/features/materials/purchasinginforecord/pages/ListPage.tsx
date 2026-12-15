import React from 'react';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatIDR } from '@/lib/api';
import type { Material, Vendor } from '@/types/erp';
import { FioriMasterDetailFloorplan } from '@/components/fiori/floorplans/FioriMasterDetailFloorplan';

interface MMResponse {
  vendors: Vendor[];
  materials: Material[];
}

export const ListPage: React.FC = () => {
  const { data, loading, error, reload } = useErpQuery<MMResponse>(
    '/api/mm',
    'Gagal memuat Purchasing Info Record'
  );
  const vendors = data?.vendors || [];
  const materials = data?.materials || [];

  const items = materials.map((m, idx) => {
    const v = vendors[idx % Math.max(vendors.length, 1)];
    return {
      id: m.material_code,
      code: `PIR-${m.material_code}`,
      title: m.material_name,
      subtitle: v ? `${v.vendor_code} - ${v.vendor_name}` : 'Belum ada vendor',
      highlightValue: formatIDR(m.unit_cost),
      status: m.stock_qty <= m.reorder_point ? 'OPEN' : 'ACTIVE',
      nextAction: { label: 'Buat PO (ME21N)', route: '/purchaseorder/create' },
      fields: [
        { label: 'Kode Material', value: m.material_code, mono: true },
        { label: 'Vendor Terkait', value: v?.vendor_name || '-' },
        { label: 'Harga Beli Satuan', value: formatIDR(m.unit_cost), mono: true },
        { label: 'Termin Pembayaran', value: v?.payment_term || 'NET30', mono: true },
        { label: 'Gudang Penerima', value: m.warehouse, mono: true },
        { label: 'Metode Valuasi', value: m.valuation_method, mono: true },
      ],
      notes: `Stok saat ini ${m.stock_qty} ${m.uom} dengan titik reorder ${m.reorder_point} ${m.uom}.`,
    };
  });

  return (
    <FioriMasterDetailFloorplan
      title="Purchasing Info Record"
      subtitle="Master harga beli per kombinasi Material dan Vendor."
      tcode="ME11"
      activeRoute="/purchasinginforecord"
      items={items}
      loading={loading}
      error={error}
      onRetry={() => void reload()}
    />
  );
};

export default ListPage;
