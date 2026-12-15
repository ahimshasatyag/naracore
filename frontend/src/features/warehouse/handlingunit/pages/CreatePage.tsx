import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Handling Unit Baru"
    subtitle="Formulir pembuatan dokumen Handling Unit (HU02) terhubung konteks perusahaan aktif."
    backRoute="/handlingunit"
    tcode="HU02"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'HU02-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Handling Unit' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
