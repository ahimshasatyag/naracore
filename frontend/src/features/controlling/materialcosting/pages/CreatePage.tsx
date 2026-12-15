import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Material Costing Baru"
    subtitle="Formulir pembuatan dokumen Material Costing (CK11N) terhubung konteks perusahaan aktif."
    backRoute="/materialcosting"
    tcode="CK11N"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'CK11N-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Material Costing' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
