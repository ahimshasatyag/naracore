import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Pricing Condition Baru"
    subtitle="Formulir pembuatan dokumen Pricing Condition (VK11) terhubung konteks perusahaan aktif."
    backRoute="/pricingcondition"
    tcode="VK11"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'VK11-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Pricing Condition' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
