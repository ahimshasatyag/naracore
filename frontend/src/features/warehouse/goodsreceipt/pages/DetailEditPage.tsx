import React, { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatIDR, formatTimestamp } from '@/lib/api';
import type { StockMovement } from '@/types/erp';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/form-controls';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';

export const DetailEditPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { data, loading, error, reload } = useErpQuery<{ movements: StockMovement[] }>(
    '/api/wm',
    'Gagal memuat detail Goods Receipt'
  );

  const doc = useMemo(() => {
    const grs = (data?.movements || []).filter((m) => m.movement_type === 'GR');
    return grs.find((m) => m.doc_no === id) || grs[0] || null;
  }, [data, id]);

  if (loading && !doc) return <LoadingSkeleton rows={4} />;
  if (!loading && error && !doc) {
    return <ErrorState title="Gagal Memuat Detail Goods Receipt" message={error} onRetry={() => void reload()} />;
  }
  if (!doc) {
    return (
      <Card className="rounded-2xl p-6 space-y-4">
        <EmptyState
          title="Dokumen Goods Receipt Tidak Ditemukan"
          description="Dokumen penerimaan barang yang diminta belum tersedia atau sudah dihapus."
          action={
            <Link
              to="/goodsreceipt"
              className="inline-flex items-center min-h-[36px] px-4 rounded-xl bg-primary text-primary-foreground text-xs font-semibold no-underline hover:bg-[var(--accent-hover)]"
            >
              Kembali ke Daftar Goods Receipt
            </Link>
          }
        />
      </Card>
    );
  }

  return (
    <Card className="rounded-2xl p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-lg font-semibold tracking-tight text-foreground m-0 truncate">
                Goods Receipt {doc.doc_no}
              </h1>
              <StatusBadge status="GR" />
            </div>
            <p className="text-xs text-[var(--ink-secondary)] m-0">
              Diposting {formatTimestamp(doc.posted_at)} | Ref. PO {doc.ref_doc || '-'}
            </p>
          </div>
        </div>

        <Link
          to="/logisticsinvoice/create"
          className="inline-flex items-center min-h-[36px] px-4 rounded-xl bg-primary text-primary-foreground text-xs font-semibold no-underline hover:bg-[var(--accent-hover)] shrink-0"
        >
          Verifikasi Faktur (MIRO)
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <Label>Material</Label>
          <div className="px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm font-medium">
            {doc.material_name}
          </div>
        </div>
        <div>
          <Label>Nomor Batch</Label>
          <div className="px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm font-mono-num">
            {doc.batch_no || '-'}
          </div>
        </div>
        <div>
          <Label>Gudang Penerima</Label>
          <div className="px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm font-mono-num">
            {doc.warehouse_to}
          </div>
        </div>
        <div>
          <Label>Qty Diterima</Label>
          <div className="px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm font-mono-num font-semibold">
            +{doc.qty}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-foreground m-0">
          Jurnal Akuntansi Otomatis ({doc.journal_no || 'FI Auto-Journal'})
        </h2>
        <div className="rounded-xl border border-border overflow-hidden">
          <Table paginate={false}>
            <TableHeader>
              <tr>
                <TableHead>Kode Akun</TableHead>
                <TableHead>Nama Akun</TableHead>
                <TableHead className="text-right">Debit (IDR)</TableHead>
                <TableHead className="text-right">Kredit (IDR)</TableHead>
              </tr>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className="font-mono-num font-semibold">114000</TableCell>
                <TableCell>Persediaan Barang Gudang</TableCell>
                <TableCell className="text-right font-mono-num font-semibold">{formatIDR(doc.total_value)}</TableCell>
                <TableCell className="text-right font-mono-num">-</TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-mono-num font-semibold">210100</TableCell>
                <TableCell>Hutang GR-IR Clearing</TableCell>
                <TableCell className="text-right font-mono-num">-</TableCell>
                <TableCell className="text-right font-mono-num font-semibold">{formatIDR(doc.total_value)}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </div>
    </Card>
  );
};

export default DetailEditPage;
