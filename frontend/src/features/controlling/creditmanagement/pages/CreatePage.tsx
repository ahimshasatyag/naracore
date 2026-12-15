import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Credit Management Baru"
    subtitle="Formulir pembuatan dokumen Credit Management (UKM_BP) terhubung konteks perusahaan aktif."
    backRoute="/creditmanagement"
    tcode="UKM_BP"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'UKM_BP-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Credit Management' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
