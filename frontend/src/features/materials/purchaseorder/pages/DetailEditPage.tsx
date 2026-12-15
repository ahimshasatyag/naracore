import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { ViewMode } from '@/types/crud.types';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatIDR, formatTimestamp } from '@/lib/api';
import type { PurchaseOrder, StockMovement, Vendor } from '@/types/erp';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { haloToast } from '@/components/ui/halo-toast';
import { Input, Label } from '@/components/ui/form-controls';
import { MorphButton, useMorphAction } from '@/components/ui/morph-button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';

interface MMResponse {
  vendors: Vendor[];
  purchase_orders: PurchaseOrder[];
}

export const DetailEditPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const mm = useErpQuery<MMResponse>('/api/mm', 'Gagal memuat detail Purchase Order');
  const wm = useErpQuery<{ movements: StockMovement[] }>('/api/wm', 'Gagal memuat riwayat GR');

  const po = useMemo(() => {
    const list = mm.data?.purchase_orders || [];
    return list.find((p) => p.po_no === id) || list[0] || null;
  }, [id, mm.data]);

  const vendor = useMemo(
    () => (mm.data?.vendors || []).find((v) => v.vendor_name === po?.vendor_name),
    [mm.data, po?.vendor_name]
  );

  const grHistory = useMemo(
    () => (wm.data?.movements || []).filter((m) => po && (m.ref_doc === po.po_no || m.material_name === po.material_name)),
    [po, wm.data]
  );

  const [mode, setMode] = useState<ViewMode>('view');
  const [incoterms, setIncoterms] = useState('FOB Jakarta');
  const [notice, setNotice] = useState<string | null>(null);
  const saveMorph = useMorphAction();

  if (mm.loading && !po) return <LoadingSkeleton rows={4} />;
  if (!mm.loading && mm.error && !po) return <ErrorState message={mm.error} onRetry={() => void mm.reload()} />;
  if (!po) return <ErrorState message="Dokumen Purchase Order tidak ditemukan." />;

  const taxPpn = Math.round(po.total_amount * 0.11);

  return (
    <div className="space-y-4">
      <Card className="rounded-2xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/purchaseorder"
              aria-label="Kembali ke Purchase Orders"
              className="w-9 h-9 rounded-xl border border-border bg-background hover:bg-muted text-foreground inline-flex items-center justify-center shrink-0"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
                <path d="m12 19-7-7 7-7" />
                <path d="M19 12H5" />
              </svg>
            </Link>
            <div className="min-w-0">
              <h1 className="text-lg font-semibold tracking-tight text-foreground m-0 truncate">
                Purchase Order {po.po_no}
              </h1>
              <p className="text-xs text-[var(--ink-secondary)] m-0 truncate">
                {po.vendor_name} | Termin {vendor?.payment_term || 'NET30'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <StatusBadge status={po.status} />
            <Link
              to="/goodsreceipt/create"
              className="inline-flex items-center min-h-[34px] px-3.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold no-underline hover:bg-[var(--accent-hover)]"
            >
              Terima Barang (MIGO-GR)
            </Link>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setNotice(null);
                setMode((m) => (m === 'view' ? 'edit' : 'view'));
              }}
            >
              {mode === 'view' ? 'Mode Ubah' : 'Batal Ubah'}
            </Button>
            {mode === 'edit' && (
              <MorphButton
                size="sm"
                status={saveMorph.status}
                idleLabel="Simpan"
                loadingLabel="Menyimpan..."
                successLabel="Tersimpan"
                onClick={async () => {
                  await saveMorph.run(() => true);
                  setMode('view');
                  setNotice(`Atribut pengiriman PO ${po.po_no} berhasil diperbarui.`);
                  haloToast.success('PO Diperbarui', `Atribut pengiriman ${po.po_no} berhasil disimpan.`);
                }}
              />
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <Label>Vendor / Pemasok</Label>
            <div className="px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm font-medium">
              {po.vendor_name}
            </div>
          </div>
          <div>
            <Label>Termin Pembayaran</Label>
            <div className="px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm font-mono-num font-medium">
              {vendor?.payment_term || 'NET30'}
            </div>
          </div>
          <div>
            <Label htmlFor="po-detail-inco">Incoterms</Label>
            {mode === 'edit' ? (
              <Input id="po-detail-inco" value={incoterms} onChange={(e) => setIncoterms(e.target.value)} />
            ) : (
              <div className="px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm font-medium">
                {incoterms}
              </div>
            )}
          </div>
          <div>
            <Label>Total + PPN 11%</Label>
            <div className="px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm font-mono-num font-semibold">
              {formatIDR(po.total_amount + taxPpn)}
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-foreground m-0">Rincian Item Purchase Order</h2>
          <div className="rounded-xl border border-border overflow-hidden">
            <Table paginate={false}>
              <TableHeader>
                <tr>
                  <TableHead>Item</TableHead>
                  <TableHead>Kode Material</TableHead>
                  <TableHead>Nama Material</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead className="text-right">Harga Satuan</TableHead>
                  <TableHead className="text-right">PPN 11%</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </tr>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="font-mono-num">10</TableCell>
                  <TableCell className="font-mono-num font-semibold">{po.material_code}</TableCell>
                  <TableCell className="font-medium">{po.material_name}</TableCell>
                  <TableCell className="text-right font-mono-num">{po.qty}</TableCell>
                  <TableCell className="text-right font-mono-num">{formatIDR(po.unit_price)}</TableCell>
                  <TableCell className="text-right font-mono-num">{formatIDR(taxPpn)}</TableCell>
                  <TableCell className="text-right font-mono-num font-semibold">
                    {formatIDR(po.total_amount + taxPpn)}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-foreground m-0">Riwayat Goods Receipt & Jurnal FI (PO History)</h2>
          <div className="rounded-xl border border-border overflow-hidden">
            {grHistory.length === 0 ? (
              <div className="p-4">
                <EmptyState
                  title="Belum ada penerimaan barang (GR)"
                  description="Klik Terima Barang (MIGO-GR) setelah barang tiba di gudang."
                />
              </div>
            ) : (
              <Table paginate={false}>
                <TableHeader>
                  <tr>
                    <TableHead>No. Dokumen GR</TableHead>
                    <TableHead>Waktu Posting</TableHead>
                    <TableHead>Tipe</TableHead>
                    <TableHead>Batch</TableHead>
                    <TableHead className="text-right">Qty Diterima</TableHead>
                    <TableHead className="text-right">Nilai (IDR)</TableHead>
                    <TableHead>Jurnal FI</TableHead>
                  </tr>
                </TableHeader>
                <TableBody>
                  {grHistory.map((mv) => (
                    <TableRow key={mv.doc_no}>
                      <TableCell className="font-mono-num font-semibold">{mv.doc_no}</TableCell>
                      <TableCell className="font-mono-num text-xs">{formatTimestamp(mv.posted_at)}</TableCell>
                      <TableCell><StatusBadge status={mv.movement_type} /></TableCell>
                      <TableCell className="font-mono-num text-xs">{mv.batch_no || '-'}</TableCell>
                      <TableCell className="text-right font-mono-num">{mv.qty}</TableCell>
                      <TableCell className="text-right font-mono-num">{formatIDR(mv.total_value)}</TableCell>
                      <TableCell className="font-mono-num text-xs text-primary">{mv.journal_no || '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
};

export default DetailEditPage;
