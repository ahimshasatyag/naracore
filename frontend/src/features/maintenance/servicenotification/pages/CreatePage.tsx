import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Service Notification Baru"
    subtitle="Formulir pembuatan dokumen Service Notification (IW21) terhubung konteks perusahaan aktif."
    backRoute="/servicenotification"
    tcode="IW21"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'IW21-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Service Notification' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
