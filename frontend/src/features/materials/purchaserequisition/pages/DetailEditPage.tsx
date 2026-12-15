import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { ViewMode } from '@/types/crud.types';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatIDR } from '@/lib/api';
import type { Material, PurchaseOrder, Vendor } from '@/types/erp';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { haloToast } from '@/components/ui/halo-toast';
import { Input, Label, Select } from '@/components/ui/form-controls';
import { MorphButton, useMorphAction } from '@/components/ui/morph-button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';
import {
  buildAllRequisitions,
  usePurchaseRequisitionStore,
  type PurchaseRequisitionItem,
} from '@/features/materials/purchaserequisition/pr-store';

interface MMResponse {
  vendors: Vendor[];
  materials: Material[];
  purchase_orders: PurchaseOrder[];
}

export const DetailEditPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { data, loading, error, reload } = useErpQuery<MMResponse>(
    '/api/mm',
    'Gagal memuat detail Purchase Requisition'
  );
  const customRequisitions = usePurchaseRequisitionStore((s) => s.customRequisitions);
  const overrides = usePurchaseRequisitionStore((s) => s.overrides);
  const updateRequisition = usePurchaseRequisitionStore((s) => s.updateRequisition);

  const allRequisitions = useMemo(
    () =>
      buildAllRequisitions(
        data?.materials || [],
        data?.purchase_orders || [],
        customRequisitions,
        overrides
      ),
    [customRequisitions, data, overrides]
  );

  const item = useMemo(
    () => allRequisitions.find((r) => r.pr_no === id) || allRequisitions[0] || null,
    [allRequisitions, id]
  );

  const vendors = data?.vendors || [];

  const [mode, setMode] = useState<ViewMode>('view');
  const [notice, setNotice] = useState<string | null>(null);
  const [qty, setQty] = useState('0');
  const [requiredDate, setRequiredDate] = useState('2026-12-22');
  const [priority, setPriority] = useState<'NORMAL' | 'HIGH'>('NORMAL');
  const [notes, setNotes] = useState('');
  const saveMorph = useMorphAction();

  useEffect(() => {
    if (!item) return;
    setQty(String(item.qty));
    setRequiredDate(item.required_date);
    setPriority(item.priority);
    setNotes(item.notes);
  }, [item]);

  if (loading && !item) return <LoadingSkeleton rows={4} />;
  if (!loading && error && !item) return <ErrorState message={error} onRetry={() => void reload()} />;
  if (!item) return <ErrorState message="Dokumen Purchase Requisition tidak ditemukan." />;

  const liveQty = Math.max(1, Number(qty) || item.qty);
  const liveTotal = liveQty * item.est_unit_cost;

  const handleSave = async () => {
    try {
      await saveMorph.run(() => {
        const patch: Partial<PurchaseRequisitionItem> = {
          qty: liveQty,
          est_total: liveTotal,
          required_date: requiredDate,
          priority,
          notes,
        };
        updateRequisition(item.pr_no, patch);
      });
      setMode('view');
      setNotice(`Perubahan pada Purchase Requisition ${item.pr_no} berhasil disimpan.`);
      haloToast.success('PR Diperbarui', `Perubahan pada ${item.pr_no} berhasil disimpan.`);
    } catch (err) {
      haloToast.error('Gagal Menyimpan PR', err instanceof Error ? err.message : 'Terjadi kesalahan.');
    }
  };

  return (
    <div className="space-y-4">
      <Card className="rounded-2xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/purchaserequisition"
              aria-label="Kembali ke Purchase Requisitions"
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
                  Purchase Requisition {item.pr_no}
                </h1>
                <StatusBadge status={item.status} />
              </div>
              <p className="text-xs text-[var(--ink-secondary)] m-0 truncate">
                Pemohon: {item.requester} | Gudang {item.warehouse}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <Link
              to="/purchaseorder/create"
              className="inline-flex items-center min-h-[34px] px-3.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold no-underline hover:bg-[var(--accent-hover)]"
            >
              Konversi ke PO (ME21N)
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
                idleLabel="Simpan Perubahan"
                loadingLabel="Menyimpan..."
                successLabel="Tersimpan"
                onClick={() => void handleSave()}
              />
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="pr-d-date">Tanggal Dibutuhkan</Label>
              {mode === 'edit' ? (
                <Input
                  id="pr-d-date"
                  type="date"
                  value={requiredDate}
                  onChange={(e) => setRequiredDate(e.target.value)}
                  className="font-mono-num"
                />
              ) : (
                <div className="px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm font-mono-num">
                  {requiredDate}
                </div>
              )}
            </div>
            <div>
              <Label htmlFor="pr-d-prio">Prioritas</Label>
              {mode === 'edit' ? (
                <Select
                  id="pr-d-prio"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as 'NORMAL' | 'HIGH')}
                >
                  <option value="NORMAL">NORMAL</option>
                  <option value="HIGH">HIGH</option>
                </Select>
              ) : (
                <div className="px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm font-mono-num">
                  {priority}
                </div>
              )}
            </div>
          </div>

          <div>
            <Label htmlFor="pr-d-notes">Justifikasi</Label>
            {mode === 'edit' ? (
              <Input id="pr-d-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
            ) : (
              <div className="px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm">
                {notes || '-'}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-foreground m-0">Item Permintaan Material (PR Line)</h2>
          <div className="rounded-xl border border-border overflow-hidden">
            <Table paginate={false}>
              <TableHeader>
                <tr>
                  <TableHead>Kode Material</TableHead>
                  <TableHead>Deskripsi Material</TableHead>
                  <TableHead>Gudang</TableHead>
                  <TableHead className="text-right">Qty Diminta</TableHead>
                  <TableHead className="text-right">Harga Standar</TableHead>
                  <TableHead className="text-right">Estimasi Anggaran</TableHead>
                </tr>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="font-mono-num font-semibold">{item.material_code}</TableCell>
                  <TableCell className="font-medium">{item.material_name}</TableCell>
                  <TableCell className="font-mono-num text-xs">{item.warehouse}</TableCell>
                  <TableCell className="text-right font-mono-num">
                    {mode === 'edit' ? (
                      <Input
                        type="number"
                        min={1}
                        aria-label="Ubah Qty Diminta"
                        value={qty}
                        onChange={(e) => setQty(e.target.value)}
                        className="w-24 ml-auto text-right font-mono-num h-8 text-xs"
                      />
                    ) : (
                      `${liveQty} ${item.uom}`
                    )}
                  </TableCell>
                  <TableCell className="text-right font-mono-num">{formatIDR(item.est_unit_cost)}</TableCell>
                  <TableCell className="text-right font-mono-num font-semibold">{formatIDR(liveTotal)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-foreground m-0">Rekomendasi Sumber Pemasok (Source Determination)</h2>
          <div className="rounded-xl border border-border overflow-hidden">
            <Table paginate={false}>
              <TableHeader>
                <tr>
                  <TableHead>Kode Vendor</TableHead>
                  <TableHead>Nama Pemasok</TableHead>
                  <TableHead>Kategori</TableHead>
                  <TableHead>Kota</TableHead>
                  <TableHead>Termin</TableHead>
                </tr>
              </TableHeader>
              <TableBody>
                {vendors.map((v) => (
                  <TableRow key={v.vendor_code}>
                    <TableCell className="font-mono-num font-semibold">{v.vendor_code}</TableCell>
                    <TableCell className="font-medium">{v.vendor_name}</TableCell>
                    <TableCell>{v.category}</TableCell>
                    <TableCell>{v.city}</TableCell>
                    <TableCell className="font-mono-num">{v.payment_term}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default DetailEditPage;
