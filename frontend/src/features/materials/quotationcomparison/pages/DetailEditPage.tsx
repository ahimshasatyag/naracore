import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatIDR } from '@/lib/api';
import type { Material, Vendor } from '@/types/erp';
import { Card } from '@/components/ui/card';
import { haloToast } from '@/components/ui/halo-toast';
import { Label } from '@/components/ui/form-controls';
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
    'Gagal memuat matriks perbandingan penawaran'
  );
  const customRfqs = useRfqStore((s) => s.customRfqs);
  const overrides = useRfqStore((s) => s.overrides);
  const updateRfq = useRfqStore((s) => s.updateRfq);

  const rfqs = useMemo(
    () => buildAllRfqs(data?.materials || [], data?.vendors || [], customRfqs, overrides),
    [customRfqs, data, overrides]
  );

  const doc = useMemo(() => rfqs.find((r) => r.rfq_no === id) || rfqs[0] || null, [id, rfqs]);
  const [awardingVendor, setAwardingVendor] = useState<string | null>(null);
  const awardMorph = useMorphAction();

  if (loading && !doc) return <LoadingSkeleton rows={4} />;
  if (!loading && error && !doc) return <ErrorState message={error} onRetry={() => void reload()} />;
  if (!doc) return <ErrorState message="Dokumen RFQ untuk perbandingan tidak ditemukan." />;

  const rankedBids = [...doc.bids].sort((a, b) => a.quoted_price - b.quoted_price);
  const lowestPrice = rankedBids[0]?.quoted_price || 0;

  const handleSelectWinner = async (vendor: RfqVendorBid) => {
    setAwardingVendor(vendor.vendor_code);
    try {
      await awardMorph.run(() => {
        const nextBids: RfqVendorBid[] = doc.bids.map((b) => ({
          ...b,
          bid_status: b.vendor_code === vendor.vendor_code ? 'AWARDED' : 'SUBMITTED',
        }));
        updateRfq(doc.rfq_no, { bids: nextBids, status: 'AWARDED' });
      });
      haloToast.success(
        'Pemenang Tender Dipilih',
        `${vendor.vendor_name} ditetapkan sebagai pemenang ${doc.rfq_no} (${formatIDR(vendor.quoted_price * doc.qty)}).`
      );
    } catch (err) {
      haloToast.error('Gagal Memilih Pemenang', err instanceof Error ? err.message : 'Terjadi kesalahan.');
    } finally {
      setAwardingVendor(null);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="rounded-2xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/quotationcomparison"
              aria-label="Kembali ke Quotation Comparison"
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
                  Matriks Perbandingan {doc.rfq_no}
                </h1>
                <StatusBadge
                  status={doc.status === 'AWARDED' ? 'APPROVED' : doc.status === 'QUOTED' ? 'CONFIRMED' : 'OPEN'}
                />
              </div>
              <p className="text-xs text-[var(--ink-secondary)] m-0 truncate">
                {doc.material_code} - {doc.material_name} | Kolektif {doc.collective_no}
              </p>
            </div>
          </div>

          <Link
            to="/purchaseorder/create"
            className="inline-flex items-center min-h-[36px] px-4 rounded-xl bg-primary text-primary-foreground text-xs font-semibold no-underline hover:bg-[var(--accent-hover)] shrink-0"
          >
            Terbitkan PO Pemenang (ME21N)
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <Label>Material & Kuantitas</Label>
            <div className="px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm font-medium">
              {doc.material_name} (<span className="font-mono-num">{doc.qty} {doc.uom}</span>)
            </div>
          </div>
          <div>
            <Label>Penawaran Terendah</Label>
            <div className="px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm font-mono-num font-semibold">
              {formatIDR(lowestPrice)} / {doc.uom}
            </div>
          </div>
          <div>
            <Label>Batas Pemasukan Penawaran</Label>
            <div className="px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm font-mono-num">
              {doc.deadline_date}
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-foreground m-0">
            Peringkat Harga Penawaran Vendor (Diurutkan dari Termurah)
          </h2>
          <div className="rounded-xl border border-border overflow-hidden">
            <Table paginate={false}>
              <TableHeader>
                <tr>
                  <TableHead>Peringkat</TableHead>
                  <TableHead>Vendor</TableHead>
                  <TableHead className="text-right">Harga Satuan</TableHead>
                  <TableHead className="text-right">Total Nilai</TableHead>
                  <TableHead className="text-right">Selisih vs Termurah</TableHead>
                  <TableHead className="text-right">Lead Time</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Keputusan</TableHead>
                </tr>
              </TableHeader>
              <TableBody>
                {rankedBids.map((b, idx) => {
                  const diffUnit = b.quoted_price - lowestPrice;
                  const diffPct = lowestPrice > 0 ? ((diffUnit / lowestPrice) * 100).toFixed(1) : '0.0';
                  const isAwarded = b.bid_status === 'AWARDED';
                  return (
                    <TableRow key={b.vendor_code}>
                      <TableCell className="font-mono-num font-semibold">
                        #{idx + 1}
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-foreground">{b.vendor_name}</div>
                        <div className="text-xs font-mono-num text-muted-foreground">{b.vendor_code}</div>
                      </TableCell>
                      <TableCell className="text-right font-mono-num whitespace-nowrap">
                        {formatIDR(b.quoted_price)}
                      </TableCell>
                      <TableCell className="text-right font-mono-num font-semibold whitespace-nowrap">
                        {formatIDR(b.quoted_price * doc.qty)}
                      </TableCell>
                      <TableCell className="text-right font-mono-num text-xs whitespace-nowrap">
                        {diffUnit === 0 ? (
                          <span className="text-[var(--status-success-fg)] font-semibold">Termurah</span>
                        ) : (
                          <span className="text-muted-foreground">+{formatIDR(diffUnit)} (+{diffPct}%)</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-mono-num whitespace-nowrap">
                        {b.lead_time_days} hari
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          status={isAwarded ? 'APPROVED' : b.bid_status === 'SUBMITTED' ? 'CONFIRMED' : 'PENDING'}
                        />
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        {isAwarded ? (
                          <span className="text-xs font-semibold text-[var(--status-success-fg)]">Pemenang</span>
                        ) : (
                          <MorphButton
                            size="sm"
                            status={awardingVendor === b.vendor_code ? awardMorph.status : 'idle'}
                            idleLabel="Pilih Pemenang"
                            loadingLabel="Memproses..."
                            successLabel="Dipilih"
                            onClick={() => void handleSelectWinner(b)}
                          />
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default DetailEditPage;
