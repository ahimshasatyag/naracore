import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Organization Staffing Baru"
    subtitle="Formulir pembuatan dokumen Organization Staffing (PPOME) terhubung konteks perusahaan aktif."
    backRoute="/organizationstaffing"
    tcode="PPOME"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'PPOME-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Organization Staffing' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
