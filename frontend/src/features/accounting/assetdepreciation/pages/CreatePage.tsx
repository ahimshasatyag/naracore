import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Asset Depreciation Baru"
    subtitle="Formulir pembuatan dokumen Asset Depreciation (AFAB) terhubung konteks perusahaan aktif."
    backRoute="/assetdepreciation"
    tcode="AFAB"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'AFAB-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Asset Depreciation' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
