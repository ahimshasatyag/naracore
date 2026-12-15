import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Treasury Risk Baru"
    subtitle="Formulir pembuatan dokumen Treasury Risk (FF7A) terhubung konteks perusahaan aktif."
    backRoute="/treasuryrisk"
    tcode="FF7A"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'FF7A-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Treasury Risk' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
