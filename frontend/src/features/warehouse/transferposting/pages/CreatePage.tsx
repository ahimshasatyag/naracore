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

const WAREHOUSES = ['WH-JKT-01', 'WH-SBY-02', 'WH-FG-01', 'WH-CKR-03'];

export const CreatePage: React.FC = () => {
  const { token } = useAuth();
  const navigate = useNavigate();
  const wm = useErpQuery<{ materials: Material[] }>('/api/wm', 'Gagal memuat master material');
  const materials = wm.data?.materials || [];

  const [materialCode, setMaterialCode] = useState('');
  const [whFrom, setWhFrom] = useState('WH-JKT-01');
  const [whTo, setWhTo] = useState('WH-SBY-02');
  const [qty, setQty] = useState('10');
  const [batchNo, setBatchNo] = useState('BCH-TR-2026-01');
  const [refDoc, setRefDoc] = useState('TRF-INT-2026');
  const submitMorph = useMorphAction();

  useEffect(() => {
    if (!materialCode && materials.length > 0) {
      setMaterialCode(materials[0].material_code);
      setWhFrom(materials[0].warehouse);
      setWhTo(WAREHOUSES.find((w) => w !== materials[0].warehouse) || 'WH-SBY-02');
    }
  }, [materialCode, materials]);

  const selectedMat = materials.find((m) => m.material_code === materialCode) || materials[0];
  const sameWarehouse = whFrom === whTo;
  const qtyNum = Math.max(1, Number(qty) || 1);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMat || sameWarehouse) return;
    try {
      const mv = await submitMorph.run(() =>
        apiRequest<StockMovement>('/api/wm/movements', token, {
          method: 'POST',
          body: JSON.stringify({
            movement_type: 'TRANSFER',
            material_code: selectedMat.material_code,
            warehouse_from: whFrom,
            warehouse_to: whTo,
            batch_no: batchNo,
            ref_doc: refDoc,
            qty: qtyNum,
          }),
        })
      );
      if (mv) {
        wm.invalidate(['/api/wm', '/api/dashboard']);
        haloToast.success(
          `Transfer ${mv.doc_no} Selesai`,
          `${qtyNum} ${selectedMat.uom} ${selectedMat.material_name} dipindahkan dari ${whFrom} ke ${whTo}.`
        );
        navigate(`/transferposting/${encodeURIComponent(mv.doc_no)}`);
      }
    } catch (err) {
      haloToast.error('Gagal Transfer Posting', err instanceof Error ? err.message : 'Terjadi kesalahan.');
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
              to="/transferposting"
              aria-label="Kembali ke Transfer Posting"
              className="w-9 h-9 rounded-xl border border-border bg-background hover:bg-muted text-foreground inline-flex items-center justify-center shrink-0"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
                <path d="m12 19-7-7 7-7" />
                <path d="M19 12H5" />
              </svg>
            </Link>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-foreground m-0">
                Transfer Posting Antar-Gudang (MIGO 311)
              </h1>
              <p className="text-xs text-[var(--ink-secondary)] m-0">
                Relokasi fisik stok antar gudang/bin tanpa mengubah total valuasi persediaan perusahaan.
              </p>
            </div>
          </div>

          {materials.length === 0 ? (
            <EmptyState
              title="Belum ada master material tersedia"
              description="Tambahkan data material terlebih dahulu di Material Master sebelum melakukan Transfer Posting."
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
                  <Label htmlFor="tr-mat">Material Dipindahkan</Label>
                  <Select
                    id="tr-mat"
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
                  <Label htmlFor="tr-qty">Qty Dipindah ({selectedMat?.uom || 'Unit'})</Label>
                  <Input
                    id="tr-qty"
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
                  <Label htmlFor="tr-from">Gudang Asal</Label>
                  <Select id="tr-from" value={whFrom} onChange={(e) => setWhFrom(e.target.value)}>
                    {WAREHOUSES.map((w) => (
                      <option key={w} value={w}>{w}</option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="tr-to">Gudang Tujuan</Label>
                  <Select id="tr-to" value={whTo} onChange={(e) => setWhTo(e.target.value)}>
                    {WAREHOUSES.map((w) => (
                      <option key={w} value={w}>{w}</option>
                    ))}
                  </Select>
                  {sameWarehouse && (
                    <p className="text-xs text-[var(--status-danger-fg)] mt-1 mb-0">
                      Gudang tujuan harus berbeda dari gudang asal.
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="tr-batch">Nomor Batch / Bin</Label>
                  <Input id="tr-batch" required value={batchNo} onChange={(e) => setBatchNo(e.target.value)} className="font-mono-num" />
                </div>
                <div>
                  <Label htmlFor="tr-ref">Referensi Surat Jalan Internal</Label>
                  <Input id="tr-ref" required value={refDoc} onChange={(e) => setRefDoc(e.target.value)} className="font-mono-num" />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <Button type="button" variant="outline" onClick={() => navigate('/transferposting')}>
                  Batal
                </Button>
                <MorphButton
                  type="submit"
                  status={submitMorph.status}
                  disabled={!selectedMat || sameWarehouse}
                  idleLabel="Posting Transfer (311)"
                  loadingLabel="Memindahkan..."
                  successLabel="Transfer Selesai"
                />
              </div>
            </div>

            <div className="lg:col-span-4 rounded-xl bg-muted/50 border border-border/70 p-4 space-y-3 text-xs">
              <div className="text-sm font-semibold text-foreground">Ringkasan Relokasi Stok</div>
              <dl className="space-y-2 m-0">
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Rute Mutasi</dt>
                  <dd className="font-mono-num font-semibold m-0">{whFrom} -&gt; {whTo}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Nilai Stok Dipindah</dt>
                  <dd className="font-mono-num font-medium m-0">
                    {formatIDR(qtyNum * (selectedMat?.unit_cost || 0))}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Dampak Buku Besar FI</dt>
                  <dd className="font-medium m-0">Non-Jurnal (Internal)</dd>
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
