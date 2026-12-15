import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Personnel Actions Baru"
    subtitle="Formulir pembuatan dokumen Personnel Actions (PA40) terhubung konteks perusahaan aktif."
    backRoute="/personnelactions"
    tcode="PA40"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'PA40-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Personnel Actions' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
