import React from 'react';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatIDR } from '@/lib/api';
import type { PurchaseOrder, Vendor } from '@/types/erp';
import { FioriMasterDetailFloorplan } from '@/components/fiori/floorplans/FioriMasterDetailFloorplan';

interface MMResponse {
  vendors: Vendor[];
  purchase_orders: PurchaseOrder[];
}

export const ListPage: React.FC = () => {
  const { data, loading, error, reload } = useErpQuery<MMResponse>(
    '/api/mm',
    'Gagal memuat Source List'
  );
  const vendors = data?.vendors || [];
  const pos = data?.purchase_orders || [];

  const items = vendors.map((v) => {
    const vendorPos = pos.filter((p) => p.vendor_name === v.vendor_name);
    const totalSpend = vendorPos.reduce((a, b) => a + b.total_amount, 0);
    return {
      id: v.vendor_code,
      code: v.vendor_code,
      title: v.vendor_name,
      subtitle: `${v.category} (${v.city})`,
      highlightValue: v.payment_term,
      status: 'ACTIVE',
      nextAction: { label: 'Bandingkan RFQ', route: '/quotationcomparison' },
      fields: [
        { label: 'Kode Vendor', value: v.vendor_code, mono: true },
        { label: 'Kategori Pasokan', value: v.category },
        { label: 'Kota / Wilayah', value: v.city },
        { label: 'Termin Pembayaran', value: v.payment_term, mono: true },
        { label: 'Jumlah PO Tercatat', value: `${vendorPos.length} dokumen`, mono: true },
        { label: 'Total Nilai Transaksi', value: formatIDR(totalSpend), mono: true },
      ],
    };
  });

  return (
    <FioriMasterDetailFloorplan
      title="Source List & Approved Vendors"
      subtitle="Daftar pemasok terverifikasi beserta kategori pasokan dan total transaksi PO."
      tcode="ME01"
      activeRoute="/sourcelist"
      items={items}
      loading={loading}
      error={error}
      onRetry={() => void reload()}
    />
  );
};

export default ListPage;
