import React from 'react';
import { FioriDetailEditTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const DetailEditPage: React.FC = () => (
  <FioriDetailEditTemplate
    moduleTitle="Demand Management"
    backRoute="/demandmanagement"
    tcode="MD61"
    fields={[
      { name: 'ref', label: 'Nomor Referensi', defaultValue: 'MD61-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi', defaultValue: 'Dokumen Demand Management aktif' },
      { name: 'plant', label: 'Plant / Unit', defaultValue: 'PLT-JKT-01', mono: true },
      { name: 'owner', label: 'Penanggung Jawab', defaultValue: 'Tim Operasional ERP' },
    ]}
  />
);

export default DetailEditPage;
