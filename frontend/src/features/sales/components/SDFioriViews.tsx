import React from 'react';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatIDR } from '@/lib/api';
import type { Customer, Material, SalesOrder } from '@/types/erp';
import { FioriKanbanFloorplan } from '@/components/fiori/floorplans/FioriKanbanFloorplan';
import { FioriMasterDetailFloorplan } from '@/components/fiori/floorplans/FioriMasterDetailFloorplan';
import { FioriTreeCapacityFloorplan } from '@/components/fiori/floorplans/FioriTreeCapacityFloorplan';
import SDWorkspace from '@/features/sales/components/SDWorkspace';

interface SDResponse {
  customers: Customer[];
  sales_orders: SalesOrder[];
  materials: Material[];
}

export type SDFioriVariant =
  | 'customerinquiry'
  | 'salesquotation'
  | 'salesorder'
  | 'creditrelease'
  | 'shipmenttracking'
  | 'salesbilling'
  | 'creditdebitmemo';

export const SDFioriView: React.FC<{ variant: SDFioriVariant }> = ({ variant }) => {
  const { data, loading, error, reload } = useErpQuery<SDResponse>('/api/sd', 'Gagal memuat Sales & Distribution');
  const customers = data?.customers || [];
  const orders = data?.sales_orders || [];

  if (variant === 'salesorder' || variant === 'salesbilling') {
    return <SDWorkspace focusBilling={variant === 'salesbilling'} />;
  }

  if (variant === 'creditrelease') {
    const nodes = customers.map((c) => {
      const pct = Math.round((c.ar_balance / Math.max(c.credit_limit, 1)) * 100);
      const remaining = Math.max(0, c.credit_limit - c.ar_balance);
      return {
        id: c.customer_code,
        code: c.customer_code,
        title: c.customer_name,
        subtitle: `${c.segment} (${c.city})`,
        progressPct: pct,
        primaryMetric: formatIDR(c.ar_balance),
        secondaryMetric: `Limit ${formatIDR(c.credit_limit)}`,
        status: pct >= 80 ? 'CREDIT_HOLD' : 'ACTIVE',
        children: [
          { label: 'Batas Kredit', value: formatIDR(c.credit_limit), mono: true },
          { label: 'Saldo Piutang AR', value: formatIDR(c.ar_balance), mono: true },
          { label: 'Sisa Limit Tersedia', value: formatIDR(remaining), mono: true },
        ],
      };
    });

    return (
      <FioriTreeCapacityFloorplan
        title="Credit Release & Exposure Control"
        subtitle="Monitor utilisasi batas kredit setiap pelanggan untuk keputusan pelepasan pesanan CREDIT_HOLD."
        tcode="VKM3"
        nodes={nodes}
        loading={loading}
        error={error}
        onRetry={() => void reload()}
      />
    );
  }

  if (variant === 'creditdebitmemo') {
    const billed = orders.filter((s) => s.status === 'BILLED');
    const items = (billed.length > 0 ? billed : orders).map((so) => ({
      id: so.so_no,
      code: so.so_no,
      title: so.customer_name,
      subtitle: `${so.material_name} (${so.qty} unit)`,
      highlightValue: formatIDR(so.total_amount),
      status: so.status,
      nextAction: { label: 'Buka Accounts Receivable', route: '/accountsreceivable' },
      fields: [
        { label: 'No. Sales Order', value: so.so_no, mono: true },
        { label: 'Pelanggan', value: so.customer_name },
        { label: 'Produk / Material', value: so.material_name },
        { label: 'Kuantitas', value: `${so.qty} unit`, mono: true },
        { label: 'Nilai Faktur', value: formatIDR(so.total_amount), mono: true },
        { label: 'Jurnal FI Terkait', value: so.journal_no || 'Belum diterbitkan', mono: true },
      ],
      notes: 'Gunakan Credit Memo untuk potongan/retur penjualan atau Debit Memo untuk penyesuaian tambahan tagihan.',
    }));

    return (
      <FioriMasterDetailFloorplan
        title="Credit & Debit Memo Adjustment"
        subtitle="Inspeksi faktur penjualan tertagih untuk penerbitan penyesuaian Credit Memo maupun Debit Memo."
        tcode="VF01M"
        activeRoute="/creditdebitmemo"
        items={items}
        loading={loading}
        error={error}
        onRetry={() => void reload()}
        searchPlaceholder="Cari nomor SO atau pelanggan..."
      />
    );
  }

  const titleMap = {
    customerinquiry: { title: 'Customer Inquiry Pipeline', subtitle: 'Papan tahap permintaan pelanggan dari penahanan kredit hingga penagihan selesai.', tcode: 'VA11' },
    salesquotation: { title: 'Sales Quotation Board', subtitle: 'Pelacakan status penawaran dan konversi ke Sales Order serta Invoice.', tcode: 'VA21' },
    shipmenttracking: { title: 'Shipment & Delivery Board', subtitle: 'Status pengiriman pesanan terkonfirmasi menuju penerbitan faktur penjualan.', tcode: 'VT01N' },
  };
  const cfg = titleMap[variant];

  return (
    <FioriKanbanFloorplan
      title={cfg.title}
      subtitle={cfg.subtitle}
      tcode={cfg.tcode}
      loading={loading}
      error={error}
      onRetry={() => void reload()}
      primaryLink={{ label: 'Buat Sales Order (VA01)', route: '/salesorder' }}
      columns={[
        {
          key: 'hold',
          title: 'Credit Hold / Review',
          items: orders
            .filter((s) => s.status === 'CREDIT_HOLD')
            .map((s) => ({
              id: s.so_no,
              code: s.so_no,
              title: s.customer_name,
              subtitle: s.material_name,
              amountLabel: formatIDR(s.total_amount),
              metaText: `${s.qty} unit`,
              status: s.status,
              actionRoute: '/creditrelease',
              actionLabel: 'Tinjau Credit Limit',
            })),
        },
        {
          key: 'confirmed',
          title: 'Confirmed / Siap Kirim',
          items: orders
            .filter((s) => s.status === 'CONFIRMED')
            .map((s) => ({
              id: s.so_no,
              code: s.so_no,
              title: s.customer_name,
              subtitle: s.material_name,
              amountLabel: formatIDR(s.total_amount),
              metaText: `${s.qty} unit`,
              status: s.status,
              actionRoute: '/salesbilling',
              actionLabel: 'Terbitkan Invoice (VF01)',
            })),
        },
        {
          key: 'billed',
          title: 'Billed / Selesai',
          items: orders
            .filter((s) => s.status === 'BILLED')
            .map((s) => ({
              id: s.so_no,
              code: s.so_no,
              title: s.customer_name,
              subtitle: s.material_name,
              amountLabel: formatIDR(s.total_amount),
              metaText: s.journal_no || 'Auto-Journal FI',
              status: s.status,
            })),
        },
      ]}
    />
  );
};
