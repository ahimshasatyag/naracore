import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat MRP Live Run Baru"
    subtitle="Formulir pembuatan dokumen MRP Live Run (MD01N) terhubung konteks perusahaan aktif."
    backRoute="/mrpliverun"
    tcode="MD01N"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'MD01N-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi MRP Live Run' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
