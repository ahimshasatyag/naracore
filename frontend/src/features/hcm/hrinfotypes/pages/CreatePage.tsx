import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat HR Infotypes Baru"
    subtitle="Formulir pembuatan dokumen HR Infotypes (PA30) terhubung konteks perusahaan aktif."
    backRoute="/hrinfotypes"
    tcode="PA30"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'PA30-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi HR Infotypes' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
