import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { ViewMode } from '@/types/crud.types';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatIDR } from '@/lib/api';
import type { Material, Vendor } from '@/types/erp';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { haloToast } from '@/components/ui/halo-toast';
import { Input, Label } from '@/components/ui/form-controls';
import { MorphButton, useMorphAction } from '@/components/ui/morph-button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';
import {
  buildAllRfqs,
  useRfqStore,
  type RfqVendorBid,
} from '@/features/materials/requestforquotation/rfq-store';

interface MMResponse {
  materials: Material[];
  vendors: Vendor[];
}

export const DetailEditPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { data, loading, error, reload } = useErpQuery<MMResponse>(
    '/api/mm',
    'Gagal memuat detail RFQ'
  );
  const customRfqs = useRfqStore((s) => s.customRfqs);
  const overrides = useRfqStore((s) => s.overrides);
  const updateRfq = useRfqStore((s) => s.updateRfq);

  const rfqs = useMemo(
    () => buildAllRfqs(data?.materials || [], data?.vendors || [], customRfqs, overrides),
    [customRfqs, data, overrides]
  );

  const doc = useMemo(() => rfqs.find((r) => r.rfq_no === id) || rfqs[0] || null, [id, rfqs]);

  const [mode, setMode] = useState<ViewMode>('view');
  const [bids, setBids] = useState<RfqVendorBid[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const saveMorph = useMorphAction();

  useEffect(() => {
    if (doc) setBids(doc.bids);
  }, [doc]);

  if (loading && !doc) return <LoadingSkeleton rows={4} />;
  if (!loading && error && !doc) return <ErrorState message={error} onRetry={() => void reload()} />;
  if (!doc) return <ErrorState message="Dokumen RFQ tidak ditemukan." />;

  const handleSaveBids = async () => {
    try {
      await saveMorph.run(() => {
        updateRfq(doc.rfq_no, {
          bids: bids.map((b) => ({
            ...b,
            bid_status: b.bid_status === 'AWARDED' ? 'AWARDED' : 'SUBMITTED',
          })),
          status: doc.status === 'AWARDED' ? 'AWARDED' : 'QUOTED',
        });
      });
      setMode('view');
      setNotice(`Penawaran vendor pada ${doc.rfq_no} berhasil diperbarui.`);
      haloToast.success('Penawaran Disimpan', `Harga penawaran vendor pada ${doc.rfq_no} telah diperbarui.`);
    } catch (err) {
      haloToast.error('Gagal Menyimpan Penawaran', err instanceof Error ? err.message : 'Terjadi kesalahan.');
    }
  };

  const handleAward = (vendorCode: string) => {
    const nextBids: RfqVendorBid[] = bids.map((b) => ({
      ...b,
      bid_status: b.vendor_code === vendorCode ? 'AWARDED' : 'SUBMITTED',
    }));
    setBids(nextBids);
    updateRfq(doc.rfq_no, { bids: nextBids, status: 'AWARDED' });
    setNotice(`Vendor ${vendorCode} ditetapkan sebagai pemenang tender ${doc.rfq_no}. Siap dikonversi ke PO.`);
    haloToast.success('Pemenang Tender Ditetapkan', `Vendor ${vendorCode} memenangkan ${doc.rfq_no}.`);
  };

  return (
    <div className="space-y-4">
      <Card className="rounded-2xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/requestforquotation"
              aria-label="Kembali ke Request For Quotation"
              className="w-9 h-9 rounded-xl border border-border bg-background hover:bg-muted text-foreground inline-flex items-center justify-center shrink-0"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
                <path d="m12 19-7-7 7-7" />
                <path d="M19 12H5" />
              </svg>
            </Link>
            <div className="min-w-0">
              <h1 className="text-lg font-semibold tracking-tight text-foreground m-0 truncate">
                {doc.rfq_no} - {doc.material_name}
              </h1>
              <p className="text-xs text-[var(--ink-secondary)] m-0 truncate">
                Kolektif {doc.collective_no} | Batas Penawaran {doc.deadline_date}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <StatusBadge status={doc.status === 'AWARDED' ? 'APPROVED' : doc.status === 'QUOTED' ? 'CONFIRMED' : 'OPEN'} />
            <Link
              to="/purchaseorder/create"
              className="inline-flex items-center min-h-[34px] px-3.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold no-underline hover:bg-[var(--accent-hover)]"
            >
              Buat PO Pemenang (ME21N)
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
              {mode === 'view' ? 'Input Penawaran (ME47)' : 'Batal'}
            </Button>
            {mode === 'edit' && (
              <MorphButton
                size="sm"
                status={saveMorph.status}
                idleLabel="Simpan Penawaran"
                loadingLabel="Menyimpan..."
                successLabel="Tersimpan"
                onClick={() => void handleSaveBids()}
              />
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <Label>Kode Material</Label>
            <div className="px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm font-mono-num font-semibold">
              {doc.material_code}
            </div>
          </div>
          <div>
            <Label>Kuantitas Tender</Label>
            <div className="px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm font-mono-num">
              {doc.qty} {doc.uom}
            </div>
          </div>
          <div>
            <Label>Batas Pemasukan</Label>
            <div className="px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm font-mono-num">
              {doc.deadline_date}
            </div>
          </div>
          <div>
            <Label>Catatan Tender</Label>
            <div className="px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm truncate" title={doc.notes}>
              {doc.notes}
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-foreground m-0">
            Daftar Penawaran Harga Vendor (Maintain Quotation ME47)
          </h2>
          <div className="rounded-xl border border-border overflow-hidden">
            <Table paginate={false}>
              <TableHeader>
                <tr>
                  <TableHead>Vendor</TableHead>
                  <TableHead className="text-right">Harga Satuan Penawaran</TableHead>
                  <TableHead className="text-right">Total Nilai ({doc.qty} {doc.uom})</TableHead>
                  <TableHead className="text-right">Lead Time</TableHead>
                  <TableHead>Status Bid</TableHead>
                  <TableHead className="text-right">Keputusan</TableHead>
                </tr>
              </TableHeader>
              <TableBody>
                {bids.map((b) => (
                  <TableRow key={b.vendor_code}>
                    <TableCell>
                      <div className="font-medium">{b.vendor_name}</div>
                      <div className="text-xs font-mono-num text-muted-foreground">{b.vendor_code}</div>
                    </TableCell>
                    <TableCell className="text-right font-mono-num">
                      {mode === 'edit' ? (
                        <Input
                          type="number"
                          min={1}
                          aria-label={`Harga penawaran ${b.vendor_name}`}
                          value={b.quoted_price}
                          onChange={(e) =>
                            setBids((prev) =>
                              prev.map((x) =>
                                x.vendor_code === b.vendor_code
                                  ? { ...x, quoted_price: Math.max(1, Number(e.target.value) || 1) }
                                  : x
                              )
                            )
                          }
                          className="w-36 ml-auto text-right font-mono-num h-8 text-xs"
                        />
                      ) : (
                        formatIDR(b.quoted_price)
                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono-num font-semibold whitespace-nowrap">
                      {formatIDR(b.quoted_price * doc.qty)}
                    </TableCell>
                    <TableCell className="text-right font-mono-num">
                      {mode === 'edit' ? (
                        <Input
                          type="number"
                          min={1}
                          aria-label={`Lead time ${b.vendor_name}`}
                          value={b.lead_time_days}
                          onChange={(e) =>
                            setBids((prev) =>
                              prev.map((x) =>
                                x.vendor_code === b.vendor_code
                                  ? { ...x, lead_time_days: Math.max(1, Number(e.target.value) || 1) }
                                  : x
                              )
                            )
                          }
                          className="w-20 ml-auto text-right font-mono-num h-8 text-xs"
                        />
                      ) : (
                        `${b.lead_time_days} hari`
                      )}
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        status={
                          b.bid_status === 'AWARDED'
                            ? 'APPROVED'
                            : b.bid_status === 'SUBMITTED'
                              ? 'CONFIRMED'
                              : 'PENDING'
                        }
                      />
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      {b.bid_status === 'AWARDED' ? (
                        <span className="text-xs font-semibold text-[var(--status-success-fg)]">Pemenang</span>
                      ) : (
                        <Button size="sm" variant="outline" onClick={() => handleAward(b.vendor_code)}>
                          Pilih Pemenang
                        </Button>
                      )}
                    </TableCell>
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
