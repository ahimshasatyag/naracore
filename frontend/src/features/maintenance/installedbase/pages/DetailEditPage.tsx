import React from 'react';
import { FioriDetailEditTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const DetailEditPage: React.FC = () => (
  <FioriDetailEditTemplate
    moduleTitle="Installed Base"
    backRoute="/installedbase"
    tcode="IB51"
    fields={[
      { name: 'ref', label: 'Nomor Referensi', defaultValue: 'IB51-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi', defaultValue: 'Dokumen Installed Base aktif' },
      { name: 'plant', label: 'Plant / Unit', defaultValue: 'PLT-JKT-01', mono: true },
      { name: 'owner', label: 'Penanggung Jawab', defaultValue: 'Tim Operasional ERP' },
    ]}
  />
);

export default DetailEditPage;
