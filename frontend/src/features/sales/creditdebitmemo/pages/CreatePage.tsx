import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Credit Debit Memo Baru"
    subtitle="Formulir pembuatan dokumen Credit Debit Memo (VF01M) terhubung konteks perusahaan aktif."
    backRoute="/creditdebitmemo"
    tcode="VF01M"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'VF01M-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Credit Debit Memo' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
