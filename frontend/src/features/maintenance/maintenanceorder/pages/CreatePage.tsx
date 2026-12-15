import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Maintenance Order Baru"
    subtitle="Formulir pembuatan dokumen Maintenance Order (IW31) terhubung konteks perusahaan aktif."
    backRoute="/maintenanceorder"
    tcode="IW31"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'IW31-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Maintenance Order' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
