import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Shipment Tracking Baru"
    subtitle="Formulir pembuatan dokumen Shipment Tracking (VT01N) terhubung konteks perusahaan aktif."
    backRoute="/shipmenttracking"
    tcode="VT01N"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'VT01N-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Shipment Tracking' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
