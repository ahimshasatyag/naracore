import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useErpQuery } from '@/hooks/use-erp-query';
import { apiRequest, formatIDR } from '@/lib/api';
import type { Material, PurchaseOrder, StockMovement } from '@/types/erp';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { haloToast } from '@/components/ui/halo-toast';
import { Input, Label, Select } from '@/components/ui/form-controls';
import { MorphButton, useMorphAction } from '@/components/ui/morph-button';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/UiStates';

export const CreatePage: React.FC = () => {
  const { token } = useAuth();
  const navigate = useNavigate();
  const wm = useErpQuery<{ materials: Material[] }>('/api/wm', 'Gagal memuat master material');
  const mm = useErpQuery<{ purchase_orders: PurchaseOrder[] }>('/api/mm', 'Gagal memuat daftar PO');

  const materials = wm.data?.materials || [];
  const approvedPos = (mm.data?.purchase_orders || []).filter((p) => p.status === 'APPROVED');

  const [poRef, setPoRef] = useState('PO-2026-0041');
  const [materialCode, setMaterialCode] = useState('');
  const [qty, setQty] = useState('20');
  const [batchNo, setBatchNo] = useState('BCH-GR-2026-01');
  const [whTo, setWhTo] = useState('WH-JKT-01');
  const [deliveryNote, setDeliveryNote] = useState('SJ-VND-2026-881');
  const submitMorph = useMorphAction();

  useEffect(() => {
    if (!materialCode && materials.length > 0) {
      setMaterialCode(materials[0].material_code);
      setWhTo(materials[0].warehouse);
    }
  }, [materialCode, materials]);

  const selectedMat = materials.find((m) => m.material_code === materialCode) || materials[0];
  const estValue = (Number(qty) || 0) * (selectedMat?.unit_cost || 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMat) return;
    try {
      const mv = await submitMorph.run(() =>
        apiRequest<StockMovement>('/api/wm/movements', token, {
          method: 'POST',
          body: JSON.stringify({
            movement_type: 'GR',
            material_code: selectedMat.material_code,
            warehouse_from: 'VENDOR',
            warehouse_to: whTo,
            batch_no: batchNo,
            ref_doc: poRef,
            qty: Math.max(1, Number(qty) || 1),
          }),
        })
      );
      if (mv) {
        wm.invalidate(['/api/wm', '/api/fi', '/api/dashboard', '/api/mm']);
        haloToast.success(
          `Goods Receipt ${mv.doc_no} Diposting`,
          `Auto-Journal FI ${mv.journal_no || '-'} (Dr Persediaan / Cr GR-IR) terbentuk otomatis.`
        );
        navigate(`/goodsreceipt/${encodeURIComponent(mv.doc_no)}`);
      }
    } catch (err) {
      haloToast.error('Gagal Posting GR', err instanceof Error ? err.message : 'Terjadi kesalahan.');
    }
  };

  return (
    <div className="space-y-4">
      {wm.loading && <LoadingSkeleton rows={3} />}
      {!wm.loading && wm.error && (
        <ErrorState
          title="Gagal Memuat Master Material"
          message={wm.error}
          onRetry={() => void wm.reload()}
        />
      )}

      {!wm.loading && !wm.error && (
        <Card className="rounded-2xl p-6 space-y-6">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/goodsreceipt"
              aria-label="Kembali ke Goods Receipt"
              className="w-9 h-9 rounded-xl border border-border bg-background hover:bg-muted text-foreground inline-flex items-center justify-center shrink-0"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
                <path d="m12 19-7-7 7-7" />
                <path d="M19 12H5" />
              </svg>
            </Link>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-foreground m-0">
                Penerimaan Barang dari Vendor (MIGO 101)
              </h1>
              <p className="text-xs text-[var(--ink-secondary)] m-0">
                Menambah saldo persediaan gudang dan otomatis membentuk jurnal Debit 114000 / Kredit 210100.
              </p>
            </div>
          </div>

          {materials.length === 0 ? (
            <EmptyState
              title="Belum ada master material tersedia"
              description="Tambahkan data material terlebih dahulu di Material Master sebelum mencatat Goods Receipt."
              action={
                <Button type="button" onClick={() => navigate('/materialmaster/create')}>
                  Tambah Material Baru
                </Button>
              }
            />
          ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="gr-po">Referensi Purchase Order</Label>
                  {approvedPos.length > 0 ? (
                    <Select
                      id="gr-po"
                      value={poRef}
                      onChange={(e) => {
                        setPoRef(e.target.value);
                        const found = approvedPos.find((p) => p.po_no === e.target.value);
                        if (found) {
                          setMaterialCode(found.material_code);
                          setQty(String(found.qty));
                        }
                      }}
                    >
                      {approvedPos.map((p) => (
                        <option key={p.po_no} value={p.po_no}>
                          {p.po_no} - {p.vendor_name} ({p.qty} unit)
                        </option>
                      ))}
                    </Select>
                  ) : (
                    <Input id="gr-po" value={poRef} onChange={(e) => setPoRef(e.target.value)} className="font-mono-num" />
                  )}
                </div>
                <div>
                  <Label htmlFor="gr-sj">No. Surat Jalan Vendor</Label>
                  <Input
                    id="gr-sj"
                    required
                    value={deliveryNote}
                    onChange={(e) => setDeliveryNote(e.target.value)}
                    className="font-mono-num"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="gr-mat">Material Diterima</Label>
                  <Select
                    id="gr-mat"
                    value={selectedMat?.material_code || ''}
                    onChange={(e) => {
                      setMaterialCode(e.target.value);
                      const m = materials.find((x) => x.material_code === e.target.value);
                      if (m) setWhTo(m.warehouse);
                    }}
                  >
                    {materials.map((m) => (
                      <option key={m.material_code} value={m.material_code}>
                        {m.material_code} - {m.material_name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="gr-qty">Qty Diterima ({selectedMat?.uom || 'Unit'})</Label>
                  <Input
                    id="gr-qty"
                    type="number"
                    min={1}
                    required
                    value={qty}
                    onChange={(e) => setQty(e.target.value)}
                    className="font-mono-num"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="gr-batch">Nomor Batch / Lot</Label>
                  <Input id="gr-batch" required value={batchNo} onChange={(e) => setBatchNo(e.target.value)} className="font-mono-num" />
                </div>
                <div>
                  <Label htmlFor="gr-wh">Gudang Penerima</Label>
                  <Input id="gr-wh" required value={whTo} onChange={(e) => setWhTo(e.target.value)} className="font-mono-num" />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <Button type="button" variant="outline" onClick={() => navigate('/goodsreceipt')}>
                  Batal
                </Button>
                <MorphButton
                  type="submit"
                  status={submitMorph.status}
                  idleLabel="Posting Goods Receipt (101)"
                  loadingLabel="Memposting GR..."
                  successLabel="GR Diposting"
                />
              </div>
            </div>

            <div className="lg:col-span-4 rounded-xl bg-muted/50 border border-border/70 p-4 space-y-3 text-xs">
              <div className="text-sm font-semibold text-foreground">Preview Auto-Journal GR (101)</div>
              <dl className="space-y-2 m-0">
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Debit 114000 (Persediaan)</dt>
                  <dd className="font-mono-num font-semibold m-0">{formatIDR(estValue)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Kredit 210100 (GR-IR)</dt>
                  <dd className="font-mono-num font-semibold m-0">{formatIDR(estValue)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Stok Setelah GR</dt>
                  <dd className="font-mono-num font-medium m-0">
                    {selectedMat ? `${selectedMat.stock_qty + (Number(qty) || 0)} ${selectedMat.uom}` : '-'}
                  </dd>
                </div>
              </dl>
            </div>
          </form>
          )}
        </Card>
      )}
    </div>
  );
};

export default CreatePage;
