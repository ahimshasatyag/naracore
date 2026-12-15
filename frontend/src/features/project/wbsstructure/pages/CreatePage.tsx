import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat WBS Structure Baru"
    subtitle="Formulir pembuatan dokumen WBS Structure (CJ02) terhubung konteks perusahaan aktif."
    backRoute="/wbsstructure"
    tcode="CJ02"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'CJ02-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi WBS Structure' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
