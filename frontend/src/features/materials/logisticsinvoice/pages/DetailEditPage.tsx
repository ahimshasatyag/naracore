import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { ViewMode } from '@/types/crud.types';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatIDR } from '@/lib/api';
import type { PurchaseOrder, StockMovement } from '@/types/erp';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { haloToast } from '@/components/ui/halo-toast';
import { Input, Label } from '@/components/ui/form-controls';
import { MorphButton, useMorphAction } from '@/components/ui/morph-button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';
import {
  buildAllInvoices,
  useLogisticsInvoiceStore,
} from '@/features/materials/logisticsinvoice/invoice-store';

export const DetailEditPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const mm = useErpQuery<{ purchase_orders: PurchaseOrder[] }>('/api/mm', 'Gagal memuat PO');
  const wm = useErpQuery<{ movements: StockMovement[] }>('/api/wm', 'Gagal memuat GR');
  const customInvoices = useLogisticsInvoiceStore((s) => s.customInvoices);
  const overrides = useLogisticsInvoiceStore((s) => s.overrides);
  const updateInvoice = useLogisticsInvoiceStore((s) => s.updateInvoice);

  const invoices = useMemo(
    () =>
      buildAllInvoices(
        mm.data?.purchase_orders || [],
        wm.data?.movements || [],
        customInvoices,
        overrides
      ),
    [customInvoices, mm.data, overrides, wm.data]
  );

  const doc = useMemo(
    () => invoices.find((i) => i.invoice_no === id) || invoices[0] || null,
    [id, invoices]
  );

  const [mode, setMode] = useState<ViewMode>('view');
  const [vendorInvoiceRef, setVendorInvoiceRef] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const saveMorph = useMorphAction();
  const postMorph = useMorphAction();

  useEffect(() => {
    if (!doc) return;
    setVendorInvoiceRef(doc.vendor_invoice_ref);
    setDueDate(doc.due_date);
    setNotes(doc.notes);
  }, [doc]);

  if ((mm.loading || wm.loading) && !doc) return <LoadingSkeleton rows={4} />;
  if (!mm.loading && (mm.error || wm.error) && !doc) return <ErrorState message={mm.error || wm.error || 'Error'} />;
  if (!doc) return <ErrorState message="Dokumen Logistics Invoice tidak ditemukan." />;

  const handleSave = async () => {
    await saveMorph.run(() => {
      updateInvoice(doc.invoice_no, {
        vendor_invoice_ref: vendorInvoiceRef,
        due_date: dueDate,
        notes,
      });
    });
    setMode('view');
    haloToast.success('Faktur MIRO Diperbarui', `Perubahan pada ${doc.invoice_no} berhasil disimpan.`);
  };

  const handlePostToAP = async () => {
    await postMorph.run(() => {
      updateInvoice(doc.invoice_no, { match_status: 'POSTED' });
    });
    haloToast.success(
      'Diposting ke Accounts Payable',
      `${doc.invoice_no} (${formatIDR(doc.gross_amount)}) siap dibayar melalui Automatic Payment (F110).`
    );
  };

  return (
    <div className="space-y-4">
      <Card className="rounded-2xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/logisticsinvoice"
              aria-label="Kembali ke Logistics Invoice"
              className="w-9 h-9 rounded-xl border border-border bg-background hover:bg-muted text-foreground inline-flex items-center justify-center shrink-0"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
                <path d="m12 19-7-7 7-7" />
                <path d="M19 12H5" />
              </svg>
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-lg font-semibold tracking-tight text-foreground m-0 truncate">
                  {doc.invoice_no}
                </h1>
                <StatusBadge
                  status={
                    doc.match_status === 'POSTED'
                      ? 'APPROVED'
                      : doc.match_status === 'MATCHED'
                        ? 'ACTIVE'
                        : 'CREDIT_HOLD'
                  }
                />
              </div>
              <p className="text-xs text-[var(--ink-secondary)] m-0 truncate">
                {doc.vendor_name} | Ref. PO {doc.po_no} | GR {doc.gr_doc_no}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {doc.match_status !== 'POSTED' && (
              <MorphButton
                size="sm"
                status={postMorph.status}
                idleLabel="Posting ke AP (F110)"
                loadingLabel="Memposting..."
                successLabel="Diposting"
                onClick={() => void handlePostToAP()}
              />
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setMode((m) => (m === 'view' ? 'edit' : 'view'))}
            >
              {mode === 'view' ? 'Mode Ubah' : 'Batal Ubah'}
            </Button>
            {mode === 'edit' && (
              <MorphButton
                size="sm"
                status={saveMorph.status}
                idleLabel="Simpan Perubahan"
                loadingLabel="Menyimpan..."
                successLabel="Tersimpan"
                onClick={() => void handleSave()}
              />
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="miro-d-fp">No. Faktur Pajak Vendor</Label>
              {mode === 'edit' ? (
                <Input
                  id="miro-d-fp"
                  value={vendorInvoiceRef}
                  onChange={(e) => setVendorInvoiceRef(e.target.value)}
                  className="font-mono-num"
                />
              ) : (
                <div className="px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm font-mono-num">
                  {vendorInvoiceRef}
                </div>
              )}
            </div>
            <div>
              <Label>Tanggal Faktur</Label>
              <div className="px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm font-mono-num">
                {doc.invoice_date}
              </div>
            </div>
            <div>
              <Label htmlFor="miro-d-due">Jatuh Tempo Pembayaran</Label>
              {mode === 'edit' ? (
                <Input
                  id="miro-d-due"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="font-mono-num"
                />
              ) : (
                <div className="px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm font-mono-num">
                  {dueDate}
                </div>
              )}
            </div>
          </div>

          <div>
            <Label htmlFor="miro-d-notes">Catatan Verifikasi</Label>
            {mode === 'edit' ? (
              <Input id="miro-d-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
            ) : (
              <div className="px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm">
                {notes || '-'}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-foreground m-0">
            Matriks 3-Way Matching (PO vs Goods Receipt vs Faktur Vendor)
          </h2>
          <div className="rounded-xl border border-border overflow-hidden">
            <Table paginate={false}>
              <TableHeader>
                <tr>
                  <TableHead>Tahap Dokumen</TableHead>
                  <TableHead>Referensi</TableHead>
                  <TableHead>Material</TableHead>
                  <TableHead className="text-right">Kuantitas</TableHead>
                  <TableHead className="text-right">Nilai DPP (IDR)</TableHead>
                </tr>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="font-medium">1. Purchase Order</TableCell>
                  <TableCell className="font-mono-num font-semibold">{doc.po_no}</TableCell>
                  <TableCell>{doc.material_name}</TableCell>
                  <TableCell className="text-right font-mono-num">{doc.po_qty}</TableCell>
                  <TableCell className="text-right font-mono-num">{formatIDR(doc.po_amount)}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">2. Goods Receipt (MIGO)</TableCell>
                  <TableCell className="font-mono-num font-semibold">{doc.gr_doc_no}</TableCell>
                  <TableCell>{doc.material_name}</TableCell>
                  <TableCell className="text-right font-mono-num">{doc.gr_qty}</TableCell>
                  <TableCell className="text-right font-mono-num">{formatIDR(doc.po_amount)}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">3. Vendor Invoice (MIRO)</TableCell>
                  <TableCell className="font-mono-num font-semibold">{doc.vendor_invoice_ref}</TableCell>
                  <TableCell>{doc.material_name}</TableCell>
                  <TableCell className="text-right font-mono-num">{doc.billed_qty}</TableCell>
                  <TableCell className="text-right font-mono-num font-semibold">{formatIDR(doc.dpp_amount)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-foreground m-0">
            Simulasi Auto-Journal FI (GR/IR Clearing ke Accounts Payable)
          </h2>
          <div className="rounded-xl border border-border overflow-hidden">
            <Table paginate={false}>
              <TableHeader>
                <tr>
                  <TableHead>Kode Akun</TableHead>
                  <TableHead>Nama Akun Buku Besar</TableHead>
                  <TableHead className="text-right">Debit (IDR)</TableHead>
                  <TableHead className="text-right">Kredit (IDR)</TableHead>
                </tr>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="font-mono-num font-semibold">210100</TableCell>
                  <TableCell>Hutang GR/IR Clearing</TableCell>
                  <TableCell className="text-right font-mono-num">{formatIDR(doc.dpp_amount)}</TableCell>
                  <TableCell className="text-right font-mono-num">-</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-mono-num font-semibold">115100</TableCell>
                  <TableCell>PPN Masukan (11%)</TableCell>
                  <TableCell className="text-right font-mono-num">{formatIDR(doc.ppn_amount)}</TableCell>
                  <TableCell className="text-right font-mono-num">-</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-mono-num font-semibold">210000</TableCell>
                  <TableCell>Hutang Usaha Vendor (AP - {doc.vendor_name})</TableCell>
                  <TableCell className="text-right font-mono-num">-</TableCell>
                  <TableCell className="text-right font-mono-num font-semibold">{formatIDR(doc.gross_amount)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default DetailEditPage;
