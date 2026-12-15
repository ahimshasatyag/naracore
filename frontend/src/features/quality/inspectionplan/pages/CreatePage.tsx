import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Inspection Plan Baru"
    subtitle="Formulir pembuatan dokumen Inspection Plan (QP01) terhubung konteks perusahaan aktif."
    backRoute="/inspectionplan"
    tcode="QP01"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'QP01-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Inspection Plan' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
