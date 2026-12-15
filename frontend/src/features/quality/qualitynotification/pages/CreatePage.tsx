import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Quality Notification Baru"
    subtitle="Formulir pembuatan dokumen Quality Notification (QM01) terhubung konteks perusahaan aktif."
    backRoute="/qualitynotification"
    tcode="QM01"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'QM01-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Quality Notification' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
