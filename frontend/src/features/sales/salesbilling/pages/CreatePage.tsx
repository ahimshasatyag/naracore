import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Sales Billing Baru"
    subtitle="Formulir pembuatan dokumen Sales Billing (VF01) terhubung konteks perusahaan aktif."
    backRoute="/salesbilling"
    tcode="VF01"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'VF01-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Sales Billing' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
