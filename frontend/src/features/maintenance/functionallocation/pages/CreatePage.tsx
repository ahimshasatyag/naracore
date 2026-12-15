import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Functional Location Baru"
    subtitle="Formulir pembuatan dokumen Functional Location (IL01) terhubung konteks perusahaan aktif."
    backRoute="/functionallocation"
    tcode="IL01"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'IL01-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Functional Location' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
