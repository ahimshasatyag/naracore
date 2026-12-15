import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Role Authorization Baru"
    subtitle="Formulir pembuatan dokumen Role Authorization (PFCG) terhubung konteks perusahaan aktif."
    backRoute="/roleauthorization"
    tcode="PFCG"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'PFCG-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Role Authorization' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
