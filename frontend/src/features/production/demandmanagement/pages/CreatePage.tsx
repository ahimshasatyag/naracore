import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Demand Management Baru"
    subtitle="Formulir pembuatan dokumen Demand Management (MD61) terhubung konteks perusahaan aktif."
    backRoute="/demandmanagement"
    tcode="MD61"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'MD61-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Demand Management' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
