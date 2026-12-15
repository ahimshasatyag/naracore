import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatIDR } from '@/lib/api';
import type { PurchaseOrder, StockMovement } from '@/types/erp';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { haloToast } from '@/components/ui/halo-toast';
import { Input, Label, Select } from '@/components/ui/form-controls';
import { MorphButton, useMorphAction } from '@/components/ui/morph-button';
import { ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';
import { useLogisticsInvoiceStore } from '@/features/materials/logisticsinvoice/invoice-store';

export const CreatePage: React.FC = () => {
  const navigate = useNavigate();
  const addInvoice = useLogisticsInvoiceStore((s) => s.addInvoice);
  const mm = useErpQuery<{ purchase_orders: PurchaseOrder[] }>('/api/mm', 'Gagal memuat daftar PO');
  const wm = useErpQuery<{ movements: StockMovement[] }>('/api/wm', 'Gagal memuat daftar GR');

  const pos = mm.data?.purchase_orders || [];
  const grs = (wm.data?.movements || []).filter((m) => m.movement_type === 'GR');

  const [poNo, setPoNo] = useState('');
  const [vendorInvoiceRef, setVendorInvoiceRef] = useState('FP-010.004-26.000288');
  const [invoiceDate, setInvoiceDate] = useState('2026-12-15');
  const [dueDate, setDueDate] = useState('2027-01-14');
  const [billedQty, setBilledQty] = useState('0');
  const [dppAmount, setDppAmount] = useState('0');
  const [notes, setNotes] = useState('Faktur pajak & surat jalan vendor telah diperiksa.');
  const submitMorph = useMorphAction();

  useEffect(() => {
    if (!poNo && pos.length > 0) {
      const first = pos[0];
      setPoNo(first.po_no);
      setBilledQty(String(first.qty));
      setDppAmount(String(first.total_amount));
    }
  }, [poNo, pos]);

  const selectedPo = pos.find((p) => p.po_no === poNo) || pos[0];
  const matchedGr = grs.find(
    (g) => selectedPo && (g.ref_doc === selectedPo.po_no || g.material_name === selectedPo.material_name)
  );

  const dppNum = Math.max(0, Number(dppAmount) || 0);
  const ppnNum = Math.round(dppNum * 0.11);
  const grossNum = dppNum + ppnNum;
  const variance = selectedPo ? dppNum - selectedPo.total_amount : 0;
  const isMatched = variance === 0 && dppNum > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPo) return;
    try {
      const invNo = await submitMorph.run(() => {
        const nextNo = `MIRO-2026-${String(Date.now()).slice(-4)}`;
        addInvoice({
          invoice_no: nextNo,
          vendor_invoice_ref: vendorInvoiceRef,
          po_no: selectedPo.po_no,
          gr_doc_no: matchedGr?.doc_no || 'MENUNGGU-GR',
          vendor_name: selectedPo.vendor_name,
          material_code: selectedPo.material_code,
          material_name: selectedPo.material_name,
          po_qty: selectedPo.qty,
          gr_qty: matchedGr ? matchedGr.qty : 0,
          billed_qty: Math.max(1, Number(billedQty) || selectedPo.qty),
          po_amount: selectedPo.total_amount,
          dpp_amount: dppNum,
          ppn_amount: ppnNum,
          gross_amount: grossNum,
          invoice_date: invoiceDate,
          due_date: dueDate,
          match_status: isMatched ? 'MATCHED' : 'VARIANCE_HOLD',
          journal_no: matchedGr?.journal_no || '-',
          notes,
        });
        return nextNo;
      });
      if (invNo) {
        haloToast.success(
          `Faktur ${invNo} Diverifikasi`,
          isMatched
            ? `3-Way Match sesuai (${formatIDR(grossNum)} termasuk PPN 11%).`
            : `Terdapat selisih ${formatIDR(Math.abs(variance))} — status VARIANCE_HOLD.`
        );
        navigate(`/logisticsinvoice/${encodeURIComponent(invNo)}`);
      }
    } catch (err) {
      haloToast.error('Gagal Verifikasi MIRO', err instanceof Error ? err.message : 'Terjadi kesalahan.');
    }
  };

  return (
    <div className="space-y-4">
      {(mm.loading || wm.loading) && <LoadingSkeleton rows={3} />}
      {!mm.loading && (mm.error || wm.error) && <ErrorState message={mm.error || wm.error || 'Gagal memuat data'} />}

      {!mm.loading && !wm.loading && (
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
                  <h1 className="text-lg font-semibold tracking-tight text-foreground m-0">
                    Verifikasi Faktur Vendor Baru (MIRO)
                  </h1>
                  <StatusBadge status={isMatched ? 'ACTIVE' : 'CREDIT_HOLD'} />
                </div>
                <p className="text-xs text-[var(--ink-secondary)] m-0">
                  Pencocokan 3-Way Match antara Purchase Order, Goods Receipt, dan Faktur Pajak Vendor.
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="miro-po">Referensi Purchase Order</Label>
                  <Select
                    id="miro-po"
                    value={selectedPo?.po_no || ''}
                    onChange={(e) => {
                      const next = pos.find((p) => p.po_no === e.target.value);
                      setPoNo(e.target.value);
                      if (next) {
                        setBilledQty(String(next.qty));
                        setDppAmount(String(next.total_amount));
                      }
                    }}
                  >
                    {pos.map((p) => (
                      <option key={p.po_no} value={p.po_no}>
                        {p.po_no} - {p.vendor_name} ({formatIDR(p.total_amount)})
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="miro-fp">No. Faktur Pajak / Invoice Vendor</Label>
                  <Input
                    id="miro-fp"
                    required
                    value={vendorInvoiceRef}
                    onChange={(e) => setVendorInvoiceRef(e.target.value)}
                    className="font-mono-num"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="miro-date">Tanggal Faktur</Label>
                  <Input
                    id="miro-date"
                    type="date"
                    required
                    value={invoiceDate}
                    onChange={(e) => setInvoiceDate(e.target.value)}
                    className="font-mono-num"
                  />
                </div>
                <div>
                  <Label htmlFor="miro-due">Jatuh Tempo Pembayaran</Label>
                  <Input
                    id="miro-due"
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="font-mono-num"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="miro-qty">Qty Ditagihkan</Label>
                  <Input
                    id="miro-qty"
                    type="number"
                    min={1}
                    required
                    value={billedQty}
                    onChange={(e) => setBilledQty(e.target.value)}
                    className="font-mono-num"
                  />
                </div>
                <div>
                  <Label htmlFor="miro-dpp">Nominal DPP Tagihan (IDR)</Label>
                  <Input
                    id="miro-dpp"
                    type="number"
                    min={1}
                    required
                    value={dppAmount}
                    onChange={(e) => setDppAmount(e.target.value)}
                    className="font-mono-num"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="miro-notes">Catatan Verifikasi</Label>
                <Input id="miro-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <Button type="button" variant="outline" onClick={() => navigate('/logisticsinvoice')}>
                  Batal
                </Button>
                <MorphButton
                  type="submit"
                  status={submitMorph.status}
                  disabled={!selectedPo}
                  idleLabel="Simpan Verifikasi MIRO"
                  loadingLabel="Memverifikasi..."
                  successLabel="Terverifikasi"
                />
              </div>
            </div>

            <div className="lg:col-span-4 rounded-xl bg-muted/50 border border-border/70 p-4 space-y-3 text-xs">
              <div className="text-sm font-semibold text-foreground">Ringkasan 3-Way Match</div>
              <dl className="space-y-2 m-0">
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Nilai PO (DPP)</dt>
                  <dd className="font-mono-num font-medium m-0">{formatIDR(selectedPo?.total_amount || 0)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Dokumen GR</dt>
                  <dd className="font-mono-num font-medium m-0">{matchedGr?.doc_no || 'Belum ada GR'}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Selisih DPP</dt>
                  <dd
                    className={`font-mono-num font-semibold m-0 ${
                      variance === 0 ? 'text-[var(--status-success-fg)]' : 'text-[var(--status-danger-fg)]'
                    }`}
                  >
                    {variance === 0 ? 'Rp 0 (Sesuai)' : formatIDR(variance)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">PPN Masukan (11%)</dt>
                  <dd className="font-mono-num font-medium m-0">{formatIDR(ppnNum)}</dd>
                </div>
              </dl>
              <div className="pt-3 border-t border-border/70 flex items-baseline justify-between gap-2">
                <span className="font-medium text-[var(--ink-secondary)]">Total Hutang AP</span>
                <span className="text-base font-mono-num font-semibold text-foreground">{formatIDR(grossNum)}</span>
              </div>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
};

export default CreatePage;
