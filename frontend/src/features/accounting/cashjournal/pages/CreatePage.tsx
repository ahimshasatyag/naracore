import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Cash Journal Baru"
    subtitle="Formulir pembuatan dokumen Cash Journal (FBCJ) terhubung konteks perusahaan aktif."
    backRoute="/cashjournal"
    tcode="FBCJ"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'FBCJ-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Cash Journal' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
