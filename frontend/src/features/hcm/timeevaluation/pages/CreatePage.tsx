import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Time Evaluation Baru"
    subtitle="Formulir pembuatan dokumen Time Evaluation (PT60) terhubung konteks perusahaan aktif."
    backRoute="/timeevaluation"
    tcode="PT60"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'PT60-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Time Evaluation' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
