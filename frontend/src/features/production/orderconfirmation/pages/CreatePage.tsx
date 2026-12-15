import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Order Confirmation Baru"
    subtitle="Formulir pembuatan dokumen Order Confirmation (CO11N) terhubung konteks perusahaan aktif."
    backRoute="/orderconfirmation"
    tcode="CO11N"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'CO11N-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Order Confirmation' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
