import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Automatic Payment Baru"
    subtitle="Formulir pembuatan dokumen Automatic Payment (F110) terhubung konteks perusahaan aktif."
    backRoute="/automaticpayment"
    tcode="F110"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'F110-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Automatic Payment' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
