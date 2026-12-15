import React from 'react';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatTimestamp } from '@/lib/api';
import type { QualityInspection } from '@/types/erp';
import { FioriKanbanFloorplan } from '@/components/fiori/floorplans/FioriKanbanFloorplan';
import { FioriMasterDetailFloorplan } from '@/components/fiori/floorplans/FioriMasterDetailFloorplan';
import { FioriTreeCapacityFloorplan } from '@/components/fiori/floorplans/FioriTreeCapacityFloorplan';
import QMWorkspace from '@/features/quality/components/QMWorkspace';

export type QMFioriVariant =
  | 'inspectionlot'
  | 'resultsrecording'
  | 'usagedecision'
  | 'qualitynotification';

export const QMFioriView: React.FC<{ variant: QMFioriVariant }> = ({ variant }) => {
  const { data, loading, error, reload } = useErpQuery<{ inspections: QualityInspection[] }>(
    '/api/qm',
    'Gagal memuat Quality Management'
  );
  const items = data?.inspections || [];

  if (variant === 'usagedecision') {
    return <QMWorkspace />;
  }

  if (variant === 'resultsrecording') {
    const nodes = items.map((q) => {
      const passPct = q.sample_size > 0 ? ((q.sample_size - q.defect_count) / q.sample_size) * 100 : 100;
      return {
        id: q.insp_no,
        code: `${q.insp_no} (${q.stage})`,
        title: q.material_name,
        subtitle: `Referensi ${q.ref_doc} | Diuji ${formatTimestamp(q.inspected_at)}`,
        progressPct: passPct,
        primaryMetric: `${passPct.toFixed(1)}% Lulus`,
        secondaryMetric: `${q.defect_count} cacat / ${q.sample_size} sampel`,
        status: q.decision,
        children: [
          { label: 'Ukuran Sampel', value: String(q.sample_size), mono: true },
          { label: 'Temuan Cacat', value: String(q.defect_count), mono: true },
          { label: 'Keputusan Mutu', value: q.decision, mono: true },
        ],
      };
    });

    return (
      <FioriTreeCapacityFloorplan
        title="Inspection Results Recording"
        subtitle="Rasio kelulusan sampel dan temuan cacat mutu pada setiap lot inspeksi IQC, IPQC, dan FQC."
        tcode="QE51N"
        nodes={nodes}
        loading={loading}
        error={error}
        onRetry={() => void reload()}
      />
    );
  }

  if (variant === 'qualitynotification') {
    return (
      <FioriKanbanFloorplan
        title="Quality Notification & NCR Board"
        subtitle="Papan penanganan lot inspeksi dari tahap pengujian, karantina NCR Hold, hingga rilis stok."
        tcode="QM01"
        loading={loading}
        error={error}
        onRetry={() => void reload()}
        primaryLink={{ label: 'Keputusan Rilis (QA32)', route: '/usagedecision' }}
        columns={[
          {
            key: 'pending',
            title: 'Menunggu Keputusan',
            items: items
              .filter((i) => i.decision === 'PENDING')
              .map((i) => ({
                id: i.insp_no,
                code: i.insp_no,
                title: i.material_name,
                subtitle: `${i.stage} | Ref ${i.ref_doc}`,
                amountLabel: `${i.defect_count} cacat`,
                metaText: `${i.sample_size} sampel`,
                status: i.decision,
                actionRoute: '/usagedecision',
                actionLabel: 'Tetapkan Keputusan',
              })),
          },
          {
            key: 'ncr',
            title: 'NCR Hold (Karantina)',
            items: items
              .filter((i) => i.decision === 'NCR_HOLD')
              .map((i) => ({
                id: i.insp_no,
                code: i.insp_no,
                title: i.material_name,
                subtitle: `${i.stage} | Ref ${i.ref_doc}`,
                amountLabel: `${i.defect_count} cacat`,
                metaText: `${i.sample_size} sampel`,
                status: i.decision,
                actionRoute: '/usagedecision',
                actionLabel: 'Tinjau Ulang NCR',
              })),
          },
          {
            key: 'released',
            title: 'Released (Lulus Uji)',
            items: items
              .filter((i) => i.decision === 'RELEASED')
              .map((i) => ({
                id: i.insp_no,
                code: i.insp_no,
                title: i.material_name,
                subtitle: `${i.stage} | Ref ${i.ref_doc}`,
                amountLabel: `${i.sample_size} sampel`,
                metaText: `${i.defect_count} cacat`,
                status: i.decision,
              })),
          },
        ]}
      />
    );
  }

  return (
    <FioriMasterDetailFloorplan
      title="Inspection Lot Inspector"
      subtitle="Master-Detail lot pengujian kualitas untuk pemeriksaan spesifikasi sampel dan referensi dokumen."
      tcode="QA03"
      activeRoute="/inspectionlot"
      loading={loading}
      error={error}
      onRetry={() => void reload()}
      searchPlaceholder="Cari nomor lot atau material..."
      items={items.map((q) => ({
        id: q.insp_no,
        code: q.insp_no,
        title: q.material_name,
        subtitle: `Tahap ${q.stage} | Ref ${q.ref_doc}`,
        highlightValue: `${q.sample_size} sampel`,
        status: q.decision,
        nextAction: { label: 'Buka Usage Decision', route: '/usagedecision' },
        fields: [
          { label: 'No. Inspection Lot', value: q.insp_no, mono: true },
          { label: 'Tahap Inspeksi', value: q.stage, mono: true },
          { label: 'Dokumen Referensi', value: q.ref_doc, mono: true },
          { label: 'Waktu Pengujian', value: formatTimestamp(q.inspected_at), mono: true },
          { label: 'Jumlah Sampel', value: String(q.sample_size), mono: true },
          { label: 'Jumlah Cacat (Defect)', value: String(q.defect_count), mono: true },
        ],
      }))}
    />
  );
};
