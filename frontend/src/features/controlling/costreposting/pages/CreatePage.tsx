import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Cost Reposting Baru"
    subtitle="Formulir pembuatan dokumen Cost Reposting (KB11N) terhubung konteks perusahaan aktif."
    backRoute="/costreposting"
    tcode="KB11N"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'KB11N-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Cost Reposting' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
