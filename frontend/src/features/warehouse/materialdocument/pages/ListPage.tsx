import React from 'react';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatCompactIDR, formatIDR, formatTimestamp } from '@/lib/api';
import type { Material, StockMovement } from '@/types/erp';
import { FioriWorkbench, StatusBadge } from '@/components/fiori/FioriWorkbench';

interface WMResponse {
  materials: Material[];
  movements: StockMovement[];
}

export const ListPage: React.FC = () => {
  const { data, loading, error, reload } = useErpQuery<WMResponse>('/api/wm', 'Gagal memuat Material Document');
  const movements = data?.movements || [];

  return (
    <FioriWorkbench
      title="Material Document List (MB51)"
      subtitle="Buku besar seluruh pergerakan barang masuk, keluar, dan transfer antar gudang dari tabel wm_stock_movements."
      tcode="MB51"
      activeRoute="/materialdocument"
      loading={loading}
      error={error}
      onRetry={() => void reload()}
      metrics={[
        { label: 'Total Dokumen Material', value: String(movements.length), detail: 'Tabel wm_stock_movements' },
        { label: 'Goods Receipt (GR)', value: String(movements.filter((m) => m.movement_type === 'GR').length), detail: 'Penerimaan masuk' },
        { label: 'Goods Issue (GI)', value: String(movements.filter((m) => m.movement_type === 'GI').length), detail: 'Pengeluaran keluar' },
        { label: 'Total Nilai Mutasi', value: formatCompactIDR(movements.reduce((a, b) => a + b.total_value, 0)), detail: 'Akumulasi IDR' },
      ]}
      rows={movements}
      rowKey={(r) => r.doc_no}
      statusAccessor={(r) => r.movement_type}
      columns={[
        { key: 'doc_no', header: 'Dokumen', mono: true, render: (r) => <span className="font-semibold">{r.doc_no}</span> },
        { key: 'posted_at', header: 'Waktu Posting', mono: true, render: (r) => formatTimestamp(r.posted_at) },
        { key: 'movement_type', header: 'Tipe', render: (r) => <StatusBadge status={r.movement_type} /> },
        { key: 'material_name', header: 'Material', render: (r) => r.material_name },
        { key: 'batch_no', header: 'Batch', mono: true, render: (r) => r.batch_no || '-' },
        { key: 'qty', header: 'Qty', align: 'right', mono: true, render: (r) => r.qty },
        { key: 'total_value', header: 'Nilai (IDR)', align: 'right', mono: true, render: (r) => formatIDR(r.total_value) },
      ]}
    />
  );
};

export default ListPage;
