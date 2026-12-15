import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Internal Order Baru"
    subtitle="Formulir pembuatan dokumen Internal Order (KO01) terhubung konteks perusahaan aktif."
    backRoute="/internalorder"
    tcode="KO01"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'KO01-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Internal Order' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
