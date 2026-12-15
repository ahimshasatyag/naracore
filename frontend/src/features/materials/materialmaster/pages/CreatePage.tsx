import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Material Master Baru"
    subtitle="Formulir pembuatan dokumen Material Master (MM01) terhubung konteks perusahaan aktif."
    backRoute="/materialmaster"
    tcode="MM01"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'MM01-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Material Master' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
