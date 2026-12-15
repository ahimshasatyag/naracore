import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Accounts Receivable Baru"
    subtitle="Formulir pembuatan dokumen Accounts Receivable (FBL5N) terhubung konteks perusahaan aktif."
    backRoute="/accountsreceivable"
    tcode="FBL5N"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'FBL5N-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Accounts Receivable' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
