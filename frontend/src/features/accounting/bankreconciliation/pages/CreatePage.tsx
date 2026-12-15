import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Bank Reconciliation Baru"
    subtitle="Formulir pembuatan dokumen Bank Reconciliation (FF67) terhubung konteks perusahaan aktif."
    backRoute="/bankreconciliation"
    tcode="FF67"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'FF67-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Bank Reconciliation' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
