import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Profit Center Baru"
    subtitle="Formulir pembuatan dokumen Profit Center (KE51) terhubung konteks perusahaan aktif."
    backRoute="/profitcenter"
    tcode="KE51"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'KE51-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Profit Center' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
