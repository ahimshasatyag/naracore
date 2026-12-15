import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Sales Quotation Baru"
    subtitle="Formulir pembuatan dokumen Sales Quotation (VA21) terhubung konteks perusahaan aktif."
    backRoute="/salesquotation"
    tcode="VA21"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'VA21-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Sales Quotation' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
