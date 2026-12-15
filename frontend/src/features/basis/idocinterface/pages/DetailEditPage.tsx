import React from 'react';
import { FioriDetailEditTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const DetailEditPage: React.FC = () => (
  <FioriDetailEditTemplate
    moduleTitle="IDoc Interface"
    backRoute="/idocinterface"
    tcode="WE02"
    fields={[
      { name: 'ref', label: 'Nomor Referensi', defaultValue: 'WE02-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi', defaultValue: 'Dokumen IDoc Interface aktif' },
      { name: 'plant', label: 'Plant / Unit', defaultValue: 'PLT-JKT-01', mono: true },
      { name: 'owner', label: 'Penanggung Jawab', defaultValue: 'Tim Operasional ERP' },
    ]}
  />
);

export default DetailEditPage;
