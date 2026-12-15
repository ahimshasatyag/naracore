import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Customer Inquiry Baru"
    subtitle="Formulir pembuatan dokumen Customer Inquiry (VA11) terhubung konteks perusahaan aktif."
    backRoute="/customerinquiry"
    tcode="VA11"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'VA11-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Customer Inquiry' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
