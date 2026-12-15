import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Dunning Collection Baru"
    subtitle="Formulir pembuatan dokumen Dunning Collection (F150) terhubung konteks perusahaan aktif."
    backRoute="/dunningcollection"
    tcode="F150"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'F150-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Dunning Collection' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
