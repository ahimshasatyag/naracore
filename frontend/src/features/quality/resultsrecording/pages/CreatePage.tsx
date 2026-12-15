import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Results Recording Baru"
    subtitle="Formulir pembuatan dokumen Results Recording (QE51N) terhubung konteks perusahaan aktif."
    backRoute="/resultsrecording"
    tcode="QE51N"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'QE51N-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Results Recording' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
