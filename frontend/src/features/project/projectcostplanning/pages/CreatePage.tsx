import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Project Cost Planning Baru"
    subtitle="Formulir pembuatan dokumen Project Cost Planning (CJ40) terhubung konteks perusahaan aktif."
    backRoute="/projectcostplanning"
    tcode="CJ40"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'CJ40-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Project Cost Planning' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
