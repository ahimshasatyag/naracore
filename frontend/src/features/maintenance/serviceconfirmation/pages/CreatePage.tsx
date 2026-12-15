import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Service Confirmation Baru"
    subtitle="Formulir pembuatan dokumen Service Confirmation (IW41) terhubung konteks perusahaan aktif."
    backRoute="/serviceconfirmation"
    tcode="IW41"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'IW41-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Service Confirmation' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
