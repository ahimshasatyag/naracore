import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useErpQuery } from '@/hooks/use-erp-query';
import { apiRequest, formatIDR } from '@/lib/api';
import type { Material, StockMovement } from '@/types/erp';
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
  const materials = wm.data?.materials || [];

  const [issueReason, setIssueReason] = useState<'261' | '601'>('261');
  const [refDoc, setRefDoc] = useState('WO-2026-0011');
  const [materialCode, setMaterialCode] = useState('');
  const [qty, setQty] = useState('5');
  const [batchNo, setBatchNo] = useState('BCH-GI-2026-01');
  const [whFrom, setWhFrom] = useState('WH-JKT-01');
  const submitMorph = useMorphAction();

  useEffect(() => {
    if (!materialCode && materials.length > 0) {
      setMaterialCode(materials[0].material_code);
      setWhFrom(materials[0].warehouse);
    }
  }, [materialCode, materials]);

  const selectedMat = materials.find((m) => m.material_code === materialCode) || materials[0];
  const qtyNum = Math.max(1, Number(qty) || 1);
  const exceedsStock = selectedMat ? qtyNum > selectedMat.stock_qty : false;
  const estCogs = qtyNum * (selectedMat?.unit_cost || 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMat || exceedsStock) return;
    try {
      const mv = await submitMorph.run(() =>
        apiRequest<StockMovement>('/api/wm/movements', token, {
          method: 'POST',
          body: JSON.stringify({
            movement_type: 'GI',
            material_code: selectedMat.material_code,
            warehouse_from: whFrom,
            warehouse_to: issueReason === '261' ? 'PRODUCTION' : 'CUSTOMER',
            batch_no: batchNo,
            ref_doc: refDoc,
            qty: qtyNum,
          }),
        })
      );
      if (mv) {
        wm.invalidate(['/api/wm', '/api/fi', '/api/dashboard', '/api/mm']);
        haloToast.success(
          `Goods Issue ${mv.doc_no} Diposting`,
          `Auto-Journal COGS ${mv.journal_no || '-'} (Dr 510100 / Cr 114000) terbentuk otomatis.`
        );
        navigate(`/goodsissue/${encodeURIComponent(mv.doc_no)}`);
      }
    } catch (err) {
      haloToast.error('Gagal Posting GI', err instanceof Error ? err.message : 'Terjadi kesalahan.');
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
              to="/goodsissue"
              aria-label="Kembali ke Goods Issue"
              className="w-9 h-9 rounded-xl border border-border bg-background hover:bg-muted text-foreground inline-flex items-center justify-center shrink-0"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
                <path d="m12 19-7-7 7-7" />
                <path d="M19 12H5" />
              </svg>
            </Link>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-foreground m-0">
                Pengeluaran Barang Gudang (MIGO 261 / 601)
              </h1>
              <p className="text-xs text-[var(--ink-secondary)] m-0">
                Mengurangi saldo stok gudang untuk konsumsi produksi atau pengiriman pelanggan + Auto-Journal COGS.
              </p>
            </div>
          </div>

          {materials.length === 0 ? (
            <EmptyState
              title="Belum ada master material tersedia"
              description="Tambahkan data material terlebih dahulu di Material Master sebelum melakukan Goods Issue."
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
                  <Label htmlFor="gi-reason">Tujuan Pengeluaran</Label>
                  <Select
                    id="gi-reason"
                    value={issueReason}
                    onChange={(e) => {
                      const next = e.target.value as '261' | '601';
                      setIssueReason(next);
                      setRefDoc(next === '261' ? 'WO-2026-0011' : 'SO-2026-0021');
                    }}
                  >
                    <option value="261">261 - Konsumsi Work Order Produksi</option>
                    <option value="601">601 - Pengiriman Sales Order Pelanggan</option>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="gi-ref">Dokumen Referensi (WO / SO)</Label>
                  <Input id="gi-ref" required value={refDoc} onChange={(e) => setRefDoc(e.target.value)} className="font-mono-num" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="gi-mat">Material Dikeluarkan</Label>
                  <Select
                    id="gi-mat"
                    value={selectedMat?.material_code || ''}
                    onChange={(e) => {
                      setMaterialCode(e.target.value);
                      const m = materials.find((x) => x.material_code === e.target.value);
                      if (m) setWhFrom(m.warehouse);
                    }}
                  >
                    {materials.map((m) => (
                      <option key={m.material_code} value={m.material_code}>
                        {m.material_code} - {m.material_name} (Stok: {m.stock_qty})
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="gi-qty">Qty Keluar ({selectedMat?.uom || 'Unit'})</Label>
                  <Input
                    id="gi-qty"
                    type="number"
                    min={1}
                    max={selectedMat?.stock_qty || undefined}
                    required
                    value={qty}
                    onChange={(e) => setQty(e.target.value)}
                    className="font-mono-num"
                  />
                  {exceedsStock && (
                    <p className="text-xs text-[var(--status-danger-fg)] mt-1 mb-0">
                      Melebihi stok tersedia ({selectedMat?.stock_qty} {selectedMat?.uom}).
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="gi-wh">Gudang Asal</Label>
                  <Input id="gi-wh" required value={whFrom} onChange={(e) => setWhFrom(e.target.value)} className="font-mono-num" />
                </div>
                <div>
                  <Label htmlFor="gi-batch">Nomor Batch</Label>
                  <Input id="gi-batch" required value={batchNo} onChange={(e) => setBatchNo(e.target.value)} className="font-mono-num" />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <Button type="button" variant="outline" onClick={() => navigate('/goodsissue')}>
                  Batal
                </Button>
                <MorphButton
                  type="submit"
                  status={submitMorph.status}
                  disabled={!selectedMat || exceedsStock}
                  idleLabel={`Posting Goods Issue (${issueReason})`}
                  loadingLabel="Memposting GI..."
                  successLabel="GI Diposting"
                />
              </div>
            </div>

            <div className="lg:col-span-4 rounded-xl bg-muted/50 border border-border/70 p-4 space-y-3 text-xs">
              <div className="text-sm font-semibold text-foreground">Preview Auto-Journal COGS</div>
              <dl className="space-y-2 m-0">
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Debit 510100 (COGS / HPP)</dt>
                  <dd className="font-mono-num font-semibold m-0">{formatIDR(estCogs)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Kredit 114000 (Persediaan)</dt>
                  <dd className="font-mono-num font-semibold m-0">{formatIDR(estCogs)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Sisa Stok Setelah GI</dt>
                  <dd className="font-mono-num font-medium m-0">
                    {selectedMat ? `${Math.max(0, selectedMat.stock_qty - qtyNum)} ${selectedMat.uom}` : '-'}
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
