import React from 'react';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatIDR, formatTimestamp } from '@/lib/api';
import type { Material, StockMovement } from '@/types/erp';
import { FioriMasterDetailFloorplan } from '@/components/fiori/floorplans/FioriMasterDetailFloorplan';

interface WMResponse {
  materials: Material[];
  movements: StockMovement[];
}

export const ListPage: React.FC = () => {
  const { data, loading, error, reload } = useErpQuery<WMResponse>('/api/wm', 'Gagal memuat Handling Unit');
  const movements = data?.movements || [];

  const items = movements.map((mv) => ({
    id: mv.doc_no,
    code: mv.batch_no || mv.doc_no,
    title: mv.material_name,
    subtitle: `${mv.doc_no} (${formatTimestamp(mv.posted_at)})`,
    highlightValue: `${mv.qty} unit`,
    status: mv.movement_type,
    nextAction: { label: 'Lihat Material Document', route: '/materialdocument' },
    fields: [
      { label: 'Nomor Dokumen', value: mv.doc_no, mono: true },
      { label: 'Nomor Batch / HU', value: mv.batch_no || '-', mono: true },
      { label: 'Tipe Pergerakan', value: mv.movement_type, mono: true },
      { label: 'Kuantitas', value: String(mv.qty), mono: true },
      { label: 'Total Nilai', value: formatIDR(mv.total_value), mono: true },
      { label: 'Tautan Jurnal FI', value: mv.journal_no || 'Non-jurnal', mono: true },
    ],
  }));

  return (
    <FioriMasterDetailFloorplan
      title="Handling Unit & Batch Traceability"
      subtitle="Inspeksi detail pergerakan setiap batch dan palet beserta dokumen referensi serta jurnal akuntansinya."
      tcode="HU02"
      activeRoute="/handlingunit"
      items={items}
      loading={loading}
      error={error}
      onRetry={() => void reload()}
      searchPlaceholder="Cari nomor batch, dokumen, atau material..."
    />
  );
};

export default ListPage;
