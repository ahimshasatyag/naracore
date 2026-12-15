import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Accounts Payable Baru"
    subtitle="Formulir pembuatan dokumen Accounts Payable (FBL1N) terhubung konteks perusahaan aktif."
    backRoute="/accountspayable"
    tcode="FBL1N"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'FBL1N-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Accounts Payable' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
