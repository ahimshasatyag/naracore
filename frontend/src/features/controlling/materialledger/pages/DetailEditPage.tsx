import React from 'react';
import { FioriDetailEditTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const DetailEditPage: React.FC = () => (
  <FioriDetailEditTemplate
    moduleTitle="Material Ledger"
    backRoute="/materialledger"
    tcode="CKM3N"
    fields={[
      { name: 'ref', label: 'Nomor Referensi', defaultValue: 'CKM3N-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi', defaultValue: 'Dokumen Material Ledger aktif' },
      { name: 'plant', label: 'Plant / Unit', defaultValue: 'PLT-JKT-01', mono: true },
      { name: 'owner', label: 'Penanggung Jawab', defaultValue: 'Tim Operasional ERP' },
    ]}
  />
);

export default DetailEditPage;
