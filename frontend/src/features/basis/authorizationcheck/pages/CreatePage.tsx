import React from 'react';
import { FioriCreatePageTemplate } from '@/components/fiori/floorplans/FioriCrudTemplates';

export const CreatePage: React.FC = () => (
  <FioriCreatePageTemplate
    title="Buat Authorization Check Baru"
    subtitle="Formulir pembuatan dokumen Authorization Check (SU53) terhubung konteks perusahaan aktif."
    backRoute="/authorizationcheck"
    tcode="SU53"
    fields={[
      { name: 'ref', label: 'Referensi Dokumen', defaultValue: 'SU53-2026-001', mono: true },
      { name: 'desc', label: 'Deskripsi / Catatan', defaultValue: 'Transaksi Authorization Check' },
      { name: 'date', label: 'Tanggal Posting', defaultValue: '2026-12-15', type: 'date', mono: true },
      { name: 'amount', label: 'Estimasi Nilai (IDR)', defaultValue: '10000000', type: 'number', mono: true },
    ]}
  />
);

export default CreatePage;
