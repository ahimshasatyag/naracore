import React from 'react';
import { FioriDetailEditTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const DetailEditPage: React.FC = () => (
  <FioriDetailEditTemplate
    moduleTitle="Production Routing"
    backRoute="/productionrouting"
    tcode="CA01"
    fields={[
      { name: 'ref', label: 'Nomor Referensi', defaultValue: 'CA01-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi', defaultValue: 'Dokumen Production Routing aktif' },
      { name: 'plant', label: 'Plant / Unit', defaultValue: 'PLT-JKT-01', mono: true },
      { name: 'owner', label: 'Penanggung Jawab', defaultValue: 'Tim Operasional ERP' },
    ]}
  />
);

export default DetailEditPage;
