import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Service Billing Baru"
    subtitle="Formulir pembuatan dokumen Service Billing (DP90) terhubung konteks perusahaan aktif."
    backRoute="/servicebilling"
    tcode="DP90"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'DP90-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Service Billing' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
