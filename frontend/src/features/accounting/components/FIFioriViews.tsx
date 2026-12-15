import React, { useMemo } from 'react';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatCompactIDR, formatIDR } from '@/lib/api';
import type { COAAccount, Customer, DashboardSummary, JournalEntry, PurchaseOrder } from '@/types/erp';
import { FioriWorkbench, StatusBadge } from '@/components/fiori/FioriWorkbench';
import {
  BalanceSheetAndPLView,
  ClosingCockpitView,
  DepreciationCurveView,
} from '@/components/fiori/floorplans/FioriFinancialStatementFloorplan';
import { AutomaticPaymentProposalSheet } from '@/components/fiori/floorplans/FioriInteractiveSheetFloorplan';
import { FioriKanbanFloorplan } from '@/components/fiori/floorplans/FioriKanbanFloorplan';
import { FioriMasterDetailFloorplan } from '@/components/fiori/floorplans/FioriMasterDetailFloorplan';
import FIWorkspace from '@/features/accounting/components/FIWorkspace';

interface FIResponse {
  coa: COAAccount[];
  journals: JournalEntry[];
}

export type FIFioriVariant =
  | 'generalledger'
  | 'journalentry'
  | 'accountspayable'
  | 'automaticpayment'
  | 'accountsreceivable'
  | 'dunningcollection'
  | 'bankreconciliation'
  | 'cashjournal'
  | 'assetaccounting'
  | 'assetdepreciation'
  | 'periodclosing'
  | 'financialstatements';

export const FIFioriView: React.FC<{ variant: FIFioriVariant }> = ({ variant }) => {
  const fi = useErpQuery<FIResponse>('/api/fi', 'Gagal memuat Financial Accounting');
  const mm = useErpQuery<{ purchase_orders: PurchaseOrder[] }>('/api/mm', 'Gagal memuat AP');
  const sd = useErpQuery<{ customers: Customer[] }>('/api/sd', 'Gagal memuat AR');
  const dash = useErpQuery<DashboardSummary>('/api/dashboard', 'Gagal memuat status closing');

  const coa = fi.data?.coa || [];
  const journals = fi.data?.journals || [];

  const flatLines = useMemo(
    () =>
      journals.flatMap((j) =>
        j.lines.map((l, idx) => ({
          id: `${j.journal_no}-${idx}`,
          journal_no: j.journal_no,
          source_module: j.source_module,
          description: j.description,
          account_code: l.account_code,
          account_name: l.account_name,
          debit: l.debit,
          credit: l.credit,
        }))
      ),
    [journals]
  );

  if (variant === 'financialstatements') {
    return <BalanceSheetAndPLView coa={coa} loading={fi.loading} error={fi.error} onRetry={() => void fi.reload()} />;
  }

  if (variant === 'assetdepreciation') {
    return <DepreciationCurveView coa={coa} loading={fi.loading} error={fi.error} onRetry={() => void fi.reload()} />;
  }

  if (variant === 'periodclosing') {
    const totalDebit = journals.reduce((a, b) => a + b.total_debit, 0);
    const totalCredit = journals.reduce((a, b) => a + b.total_credit, 0);
    const d = dash.data;
    const checks = [
      {
        id: 'chk-acid',
        module: 'FI-GL',
        step: 'Keseimbangan Trial Balance (Debit = Kredit)',
        detail: `Total Debit ${formatIDR(totalDebit)} vs Total Kredit ${formatIDR(totalCredit)}.`,
        passed: totalDebit === totalCredit,
      },
      {
        id: 'chk-app',
        module: 'EXEC',
        step: 'Antrean My Inbox Approval Center',
        detail: `${d?.pending_approvals ?? 0} dokumen menunggu persetujuan sebelum tutup buku.`,
        passed: (d?.pending_approvals ?? 0) === 0,
      },
      {
        id: 'chk-wo',
        module: 'PP',
        step: 'Penyelesaian Work Order Produksi',
        detail: `${d?.open_work_orders ?? 0} Work Order masih berstatus aktif.`,
        passed: (d?.open_work_orders ?? 0) === 0,
      },
      {
        id: 'chk-credit',
        module: 'SD-AR',
        step: 'Kontrol Batas Kredit Pelanggan',
        detail: `${d?.credit_warning_count ?? 0} pelanggan berada pada utilisasi >= 80%.`,
        passed: (d?.credit_warning_count ?? 0) === 0,
      },
    ];
    return <ClosingCockpitView checks={checks} loading={fi.loading || dash.loading} error={fi.error || dash.error} onRetry={() => void fi.reload()} />;
  }

  if (variant === 'automaticpayment') {
    return (
      <AutomaticPaymentProposalSheet
        purchaseOrders={mm.data?.purchase_orders || []}
        loading={mm.loading}
        error={mm.error}
        onRetry={() => void mm.reload()}
      />
    );
  }

  if (variant === 'journalentry') {
    return <FIWorkspace />;
  }

  if (variant === 'assetaccounting') {
    const assets = coa.filter((a) => a.account_type === 'ASSET');
    return (
      <FioriMasterDetailFloorplan
        title="Asset Accounting Master"
        subtitle="Master-Detail akun aset tetap perusahaan lengkap dengan estimasi depresiasi bulanan dan nilai buku."
        tcode="AS01"
        activeRoute="/assetaccounting"
        loading={fi.loading}
        error={fi.error}
        onRetry={() => void fi.reload()}
        searchPlaceholder="Cari kode atau nama akun aset..."
        items={assets.map((a) => ({
          id: a.account_code,
          code: a.account_code,
          title: a.account_name,
          subtitle: `Klasifikasi ${a.account_type} (${a.normal_side})`,
          highlightValue: formatCompactIDR(a.balance),
          status: 'ACTIVE',
          nextAction: { label: 'Jadwal Depresiasi (AFAB)', route: '/assetdepreciation' },
          fields: [
            { label: 'Kode Akun Aset', value: a.account_code, mono: true },
            { label: 'Saldo Nilai Perolehan', value: formatIDR(a.balance), mono: true },
            { label: 'Penyusutan / Bulan (60 bln)', value: formatIDR(Math.round(a.balance / 60)), mono: true },
            { label: 'Proyeksi Nilai Buku (12 bln)', value: formatIDR(Math.max(0, a.balance - Math.round(a.balance / 60) * 12)), mono: true },
          ],
        }))}
      />
    );
  }

  if (variant === 'dunningcollection') {
    const customers = sd.data?.customers || [];
    const getPct = (c: Customer) => Math.round((c.ar_balance / Math.max(c.credit_limit, 1)) * 100);
    return (
      <FioriKanbanFloorplan
        title="Dunning & Collection Board"
        subtitle="Klasifikasi prioritas penagihan piutang pelanggan berdasarkan persentase utilisasi batas kredit."
        tcode="F150"
        loading={sd.loading}
        error={sd.error}
        onRetry={() => void sd.reload()}
        primaryLink={{ label: 'Buka Subledger AR', route: '/accountsreceivable' }}
        columns={[
          {
            key: 'low',
            title: 'Lancar (< 60%)',
            items: customers
              .filter((c) => getPct(c) < 60)
              .map((c) => ({
                id: c.customer_code,
                code: c.customer_code,
                title: c.customer_name,
                subtitle: `${c.segment} (${c.city})`,
                amountLabel: formatIDR(c.ar_balance),
                metaText: `${getPct(c)}% limit`,
                status: 'ACTIVE',
              })),
          },
          {
            key: 'mid',
            title: 'Reminder Level 1 (60-79%)',
            items: customers
              .filter((c) => getPct(c) >= 60 && getPct(c) < 80)
              .map((c) => ({
                id: c.customer_code,
                code: c.customer_code,
                title: c.customer_name,
                subtitle: `${c.segment} (${c.city})`,
                amountLabel: formatIDR(c.ar_balance),
                metaText: `${getPct(c)}% limit`,
                status: 'OPEN',
              })),
          },
          {
            key: 'high',
            title: 'Dunning Prioritas (>= 80%)',
            items: customers
              .filter((c) => getPct(c) >= 80)
              .map((c) => ({
                id: c.customer_code,
                code: c.customer_code,
                title: c.customer_name,
                subtitle: `${c.segment} (${c.city})`,
                amountLabel: formatIDR(c.ar_balance),
                metaText: `${getPct(c)}% limit`,
                status: 'CREDIT_HOLD',
                actionRoute: '/creditrelease',
                actionLabel: 'Tinjau Kredit',
              })),
          },
        ]}
      />
    );
  }

  if (variant === 'accountspayable') {
    const pos = mm.data?.purchase_orders || [];
    return (
      <FioriWorkbench
        title="Accounts Payable Subledger (FBL1N)"
        subtitle="Daftar kewajiban pembayaran kepada pemasok berdasarkan Purchase Order yang diterbitkan."
        tcode="FBL1N"
        activeRoute="/accountspayable"
        loading={mm.loading}
        error={mm.error}
        onRetry={() => void mm.reload()}
        metrics={[
          { label: 'Total Dokumen AP', value: String(pos.length), detail: 'Berbasis mm_purchase_orders' },
          { label: 'Total Kewajiban', value: formatCompactIDR(pos.reduce((a, b) => a + b.total_amount, 0)), detail: 'Akumulasi IDR' },
          { label: 'Siap Bayar', value: String(pos.filter((p) => p.status === 'APPROVED').length), detail: 'Disetujui untuk F110' },
          { label: 'Menunggu Approval', value: String(pos.filter((p) => p.status === 'OPEN').length), detail: 'Belum jatuh bayar' },
        ]}
        rows={pos}
        rowKey={(r) => r.po_no}
        statusAccessor={(r) => r.status}
        columns={[
          { key: 'po_no', header: 'Ref. PO / AP', mono: true, render: (r) => <span className="font-semibold">{r.po_no}</span> },
          { key: 'vendor_name', header: 'Vendor', render: (r) => r.vendor_name },
          { key: 'material_name', header: 'Material', render: (r) => r.material_name },
          { key: 'total_amount', header: 'Nominal (IDR)', align: 'right', mono: true, render: (r) => formatIDR(r.total_amount) },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        ]}
      />
    );
  }

  if (variant === 'accountsreceivable') {
    const customers = sd.data?.customers || [];
    return (
      <FioriWorkbench
        title="Accounts Receivable Subledger (FBL5N)"
        subtitle="Buku pembantu piutang usaha pelanggan lengkap dengan batas kredit dan utilisasi saldo."
        tcode="FBL5N"
        activeRoute="/accountsreceivable"
        loading={sd.loading}
        error={sd.error}
        onRetry={() => void sd.reload()}
        metrics={[
          { label: 'Total Piutang (AR)', value: formatCompactIDR(customers.reduce((a, b) => a + b.ar_balance, 0)), detail: `${customers.length} pelanggan` },
          { label: 'Total Credit Limit', value: formatCompactIDR(customers.reduce((a, b) => a + b.credit_limit, 0)), detail: 'Pagu kredit aktif' },
          { label: 'Pelanggan >= 80%', value: String(customers.filter((c) => c.ar_balance / Math.max(c.credit_limit, 1) >= 0.8).length), detail: 'Perlu dunning' },
          { label: 'Sisa Limit', value: formatCompactIDR(customers.reduce((a, b) => a + Math.max(0, b.credit_limit - b.ar_balance), 0)), detail: 'Kapasitas tersedia' },
        ]}
        rows={customers}
        rowKey={(r) => r.customer_code}
        columns={[
          { key: 'customer_code', header: 'Kode', mono: true, render: (r) => <span className="font-semibold">{r.customer_code}</span> },
          { key: 'customer_name', header: 'Pelanggan', render: (r) => r.customer_name },
          { key: 'credit_limit', header: 'Credit Limit', align: 'right', mono: true, render: (r) => formatIDR(r.credit_limit) },
          { key: 'ar_balance', header: 'Saldo AR', align: 'right', mono: true, render: (r) => formatIDR(r.ar_balance) },
          {
            key: 'util',
            header: 'Utilisasi',
            align: 'right',
            mono: true,
            render: (r) => `${Math.round((r.ar_balance / Math.max(r.credit_limit, 1)) * 100)}%`,
          },
        ]}
      />
    );
  }

  const isCash = variant === 'bankreconciliation' || variant === 'cashjournal';
  const lineRows = isCash ? flatLines.filter((l) => l.account_code.startsWith('110')) : flatLines;
  const metaMap = {
    generalledger: { title: 'General Ledger Line Items', subtitle: 'Rincian seluruh baris jurnal debit dan kredit lintas akun Buku Besar.', tcode: 'FBL3N', route: '/generalledger' },
    bankreconciliation: { title: 'Bank Reconciliation Ledger', subtitle: 'Pencocokan mutasi keluar-masuk akun Kas & Bank (110xxx) pada Buku Besar.', tcode: 'FF67', route: '/bankreconciliation' },
    cashjournal: { title: 'Cash Journal Register', subtitle: 'Buku kas harian yang mencatat seluruh penerimaan dan pengeluaran kas.', tcode: 'FBCJ', route: '/cashjournal' },
  };
  const cfg = metaMap[variant];

  return (
    <FioriWorkbench
      title={cfg.title}
      subtitle={cfg.subtitle}
      tcode={cfg.tcode}
      activeRoute={cfg.route}
      loading={fi.loading}
      error={fi.error}
      onRetry={() => void fi.reload()}
      metrics={[
        { label: 'Baris Jurnal', value: String(lineRows.length), detail: 'Tabel fi_journal_lines' },
        { label: 'Total Debit', value: formatCompactIDR(lineRows.reduce((a, b) => a + b.debit, 0)), detail: 'Arus masuk / Debit' },
        { label: 'Total Kredit', value: formatCompactIDR(lineRows.reduce((a, b) => a + b.credit, 0)), detail: 'Arus keluar / Kredit' },
        { label: 'Mutasi Bersih', value: formatCompactIDR(lineRows.reduce((a, b) => a + b.debit - b.credit, 0)), detail: 'Debit - Kredit' },
      ]}
      rows={lineRows}
      rowKey={(r) => r.id}
      statusAccessor={(r) => r.source_module}
      columns={[
        { key: 'journal_no', header: 'No. Jurnal', mono: true, render: (r) => <span className="font-semibold">{r.journal_no}</span> },
        { key: 'source_module', header: 'Modul', render: (r) => <StatusBadge status={r.source_module} /> },
        { key: 'account_code', header: 'Akun GL', mono: true, render: (r) => `${r.account_code} - ${r.account_name}` },
        { key: 'description', header: 'Deskripsi', render: (r) => r.description },
        { key: 'debit', header: 'Debit', align: 'right', mono: true, render: (r) => (r.debit > 0 ? formatIDR(r.debit) : '-') },
        { key: 'credit', header: 'Kredit', align: 'right', mono: true, render: (r) => (r.credit > 0 ? formatIDR(r.credit) : '-') },
      ]}
    />
  );
};
