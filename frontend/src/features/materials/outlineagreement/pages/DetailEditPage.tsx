import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { ViewMode } from '@/types/crud.types';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatIDR } from '@/lib/api';
import type { Material, PurchaseOrder, Vendor } from '@/types/erp';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { haloToast } from '@/components/ui/halo-toast';
import { Input, Label } from '@/components/ui/form-controls';
import { MorphButton, useMorphAction } from '@/components/ui/morph-button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';
import {
  buildAllAgreements,
  useAgreementStore,
} from '@/features/materials/outlineagreement/agreement-store';

interface MMResponse {
  vendors: Vendor[];
  materials: Material[];
  purchase_orders: PurchaseOrder[];
}

export const DetailEditPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { data, loading, error, reload } = useErpQuery<MMResponse>(
    '/api/mm',
    'Gagal memuat detail Outline Agreement'
  );
  const customAgreements = useAgreementStore((s) => s.customAgreements);
  const overrides = useAgreementStore((s) => s.overrides);
  const updateAgreement = useAgreementStore((s) => s.updateAgreement);

  const agreements = useMemo(
    () =>
      buildAllAgreements(
        data?.vendors || [],
        data?.materials || [],
        data?.purchase_orders || [],
        customAgreements,
        overrides
      ),
    [customAgreements, data, overrides]
  );

  const doc = useMemo(
    () => agreements.find((a) => a.contract_no === id) || agreements[0] || null,
    [agreements, id]
  );

  const releaseOrders = useMemo(
    () => (data?.purchase_orders || []).filter((p) => doc && p.vendor_name === doc.vendor_name),
    [data?.purchase_orders, doc]
  );

  const [mode, setMode] = useState<ViewMode>('view');
  const [validTo, setValidTo] = useState('2026-12-31');
  const [targetValue, setTargetValue] = useState('0');
  const [notes, setNotes] = useState('');
  const saveMorph = useMorphAction();

  useEffect(() => {
    if (!doc) return;
    setValidTo(doc.valid_to);
    setTargetValue(String(doc.target_value));
    setNotes(doc.notes);
  }, [doc]);

  if (loading && !doc) return <LoadingSkeleton rows={4} />;
  if (!loading && error && !doc) return <ErrorState message={error} onRetry={() => void reload()} />;
  if (!doc) return <ErrorState message="Dokumen Outline Agreement tidak ditemukan." />;

  const targetNum = Math.max(1, Number(targetValue) || doc.target_value);
  const absorbPct = Math.min(100, Math.round((doc.released_value / targetNum) * 100));

  const handleSave = async () => {
    try {
      await saveMorph.run(() => {
        updateAgreement(doc.contract_no, {
          valid_to: validTo,
          target_value: targetNum,
          notes,
        });
      });
      setMode('view');
      haloToast.success('Kontrak Diperbarui', `Outline Agreement ${doc.contract_no} berhasil disimpan.`);
    } catch (err) {
      haloToast.error('Gagal Menyimpan', err instanceof Error ? err.message : 'Terjadi kesalahan.');
    }
  };

  return (
    <div className="space-y-4">
      <Card className="rounded-2xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/outlineagreement"
              aria-label="Kembali ke Outline Agreements"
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
                  {doc.contract_no} ({doc.agreement_type})
                </h1>
                <StatusBadge status={doc.status} />
              </div>
              <p className="text-xs text-[var(--ink-secondary)] m-0 truncate">
                {doc.vendor_name} | Termin {doc.payment_term}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <Link
              to="/purchaseorder/create"
              className="inline-flex items-center min-h-[34px] px-3.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold no-underline hover:bg-[var(--accent-hover)]"
            >
              Buat Release PO (ME21N)
            </Link>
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <Label>Material Kontrak</Label>
              <div className="px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm font-medium">
                {doc.material_name}
              </div>
            </div>
            <div>
              <Label htmlFor="ctr-d-to">Berlaku Hingga</Label>
              {mode === 'edit' ? (
                <Input
                  id="ctr-d-to"
                  type="date"
                  value={validTo}
                  onChange={(e) => setValidTo(e.target.value)}
                  className="font-mono-num"
                />
              ) : (
                <div className="px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm font-mono-num">
                  {doc.valid_from} s/d {validTo}
                </div>
              )}
            </div>
            <div>
              <Label htmlFor="ctr-d-target">Target Nilai Kontrak</Label>
              {mode === 'edit' ? (
                <Input
                  id="ctr-d-target"
                  type="number"
                  min={1}
                  value={targetValue}
                  onChange={(e) => setTargetValue(e.target.value)}
                  className="font-mono-num"
                />
              ) : (
                <div className="px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm font-mono-num font-semibold">
                  {formatIDR(targetNum)}
                </div>
              )}
            </div>
            <div>
              <Label>Realisasi Kontrak ({absorbPct}%)</Label>
              <div className="px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm font-mono-num font-semibold">
                {formatIDR(doc.released_value)}
              </div>
            </div>
          </div>

          <div>
            <Label htmlFor="ctr-d-notes">Klausul & Catatan</Label>
            {mode === 'edit' ? (
              <Input id="ctr-d-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
            ) : (
              <div className="px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm">
                {notes || '-'}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-foreground m-0">
            Riwayat Release Order terhadap Kontrak (Release Documentation)
          </h2>
          <div className="rounded-xl border border-border overflow-hidden">
            {releaseOrders.length === 0 ? (
              <div className="p-4">
                <EmptyState
                  title="Belum ada Release PO"
                  description="Klik Buat Release PO (ME21N) untuk menerbitkan pesanan pembelian dari kontrak ini."
                />
              </div>
            ) : (
              <Table paginate={false}>
                <TableHeader>
                  <tr>
                    <TableHead>No. Release PO</TableHead>
                    <TableHead>Material</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Nilai Release (IDR)</TableHead>
                    <TableHead>Status</TableHead>
                  </tr>
                </TableHeader>
                <TableBody>
                  {releaseOrders.map((po) => (
                    <TableRow key={po.po_no}>
                      <TableCell className="font-mono-num font-semibold text-primary">
                        <Link to={`/purchaseorder/${encodeURIComponent(po.po_no)}`} className="no-underline hover:underline text-inherit">
                          {po.po_no}
                        </Link>
                      </TableCell>
                      <TableCell>{po.material_name}</TableCell>
                      <TableCell className="text-right font-mono-num">{po.qty}</TableCell>
                      <TableCell className="text-right font-mono-num font-semibold">
                        {formatIDR(po.total_amount)}
                      </TableCell>
                      <TableCell><StatusBadge status={po.status} /></TableCell>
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
