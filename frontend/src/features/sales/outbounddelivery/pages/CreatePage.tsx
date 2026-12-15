import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Outbound Delivery Baru"
    subtitle="Formulir pembuatan dokumen Outbound Delivery (VL01N) terhubung konteks perusahaan aktif."
    backRoute="/outbounddelivery"
    tcode="VL01N"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'VL01N-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Outbound Delivery' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
