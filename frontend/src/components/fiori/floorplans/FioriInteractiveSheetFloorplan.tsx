import React, { useMemo, useState } from 'react';
import { formatIDR } from '@/lib/api';
import type { Material, PurchaseOrder } from '@/types/erp';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/form-controls';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';

export const StockOpnameInteractiveSheet: React.FC<{
  materials: Material[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}> = ({ materials, loading, error, onRetry }) => {
  const [counts, setCounts] = useState<Record<string, string>>({});
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);

  const rows = useMemo(
    () =>
      materials.map((m) => {
        const raw = counts[m.material_code];
        const counted = raw !== undefined && raw !== '' ? Number(raw) : m.stock_qty;
        const diffQty = counted - m.stock_qty;
        return {
          ...m,
          counted,
          diffQty,
          diffValue: diffQty * m.unit_cost,
        };
      }),
    [counts, materials]
  );

  const totalVarianceValue = rows.reduce((a, b) => a + b.diffValue, 0);
  const itemsWithVariance = rows.filter((r) => r.diffQty !== 0).length;

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <Button
          onClick={() =>
            setSubmittedMsg(
              `Berita acara Stock Opname dicatat: ${itemsWithVariance} item berselisih dengan total selisih valuasi ${formatIDR(totalVarianceValue)}.`
            )
          }
        >
          Simpan Berita Acara Opname
        </Button>
      </div>

      {submittedMsg && <Alert variant="success">{submittedMsg}</Alert>}
      {loading && <LoadingSkeleton rows={4} />}
      {!loading && error && <ErrorState message={error} onRetry={onRetry} />}

      {!loading && !error && (
        <Card className="overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <CardTitle>Lembar Hitung Fisik ({rows.length} SKU)</CardTitle>
            <div className="text-xs font-mono-num">
              Total Selisih Valuasi:{' '}
              <span className="font-semibold text-foreground">{formatIDR(totalVarianceValue)}</span>
            </div>
          </CardHeader>
          <Table>
            <TableHeader>
              <tr>
                <TableHead>Kode</TableHead>
                <TableHead>Material & Gudang</TableHead>
                <TableHead className="text-right">Stok Buku</TableHead>
                <TableHead className="text-right">Hitung Fisik</TableHead>
                <TableHead className="text-right">Selisih Qty</TableHead>
                <TableHead className="text-right">Selisih Nilai (IDR)</TableHead>
              </tr>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.material_code}>
                  <TableCell className="font-mono-num font-semibold">{r.material_code}</TableCell>
                  <TableCell>
                    <div className="font-medium">{r.material_name}</div>
                    <div className="text-xs text-muted-foreground font-mono-num">{r.warehouse}</div>
                  </TableCell>
                  <TableCell className="text-right font-mono-num">{r.stock_qty} {r.uom}</TableCell>
                  <TableCell className="text-right">
                    <Input
                      type="number"
                      min={0}
                      aria-label={`Hitung fisik ${r.material_name}`}
                      value={counts[r.material_code] ?? String(r.stock_qty)}
                      onChange={(e) => setCounts((prev) => ({ ...prev, [r.material_code]: e.target.value }))}
                      className="w-24 ml-auto text-right font-mono-num h-8 text-xs"
                    />
                  </TableCell>
                  <TableCell
                    className={`text-right font-mono-num font-semibold ${
                      r.diffQty < 0
                        ? 'text-[var(--status-danger-fg)]'
                        : r.diffQty > 0
                          ? 'text-[var(--status-success-fg)]'
                          : 'text-muted-foreground'
                    }`}
                  >
                    {r.diffQty > 0 ? `+${r.diffQty}` : r.diffQty}
                  </TableCell>
                  <TableCell className="text-right font-mono-num whitespace-nowrap">{formatIDR(r.diffValue)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
};

export const AutomaticPaymentProposalSheet: React.FC<{
  purchaseOrders: PurchaseOrder[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}> = ({ purchaseOrders, loading, error, onRetry }) => {
  const eligible = purchaseOrders.filter((p) => p.status === 'APPROVED');
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [runNotice, setRunNotice] = useState<string | null>(null);

  const selectedOrders = eligible.filter((p) => selected[p.po_no] ?? true);
  const batchTotal = selectedOrders.reduce((a, b) => a + b.total_amount, 0);

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <Button
          disabled={selectedOrders.length === 0}
          onClick={() =>
            setRunNotice(
              `Batch Payment Run F110 siap dieksekusi untuk ${selectedOrders.length} PO dengan total transfer ${formatIDR(batchTotal)}.`
            )
          }
        >
          Jalankan Payment Run ({selectedOrders.length} PO)
        </Button>
      </div>

      {runNotice && <Alert variant="success">{runNotice}</Alert>}
      {loading && <LoadingSkeleton rows={4} />}
      {!loading && error && <ErrorState message={error} onRetry={onRetry} />}

      {!loading && !error && (
        <Card className="overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <CardTitle>Proposal Pembayaran Terpilih</CardTitle>
            <span className="font-mono-num text-sm font-semibold">Total Batch: {formatIDR(batchTotal)}</span>
          </CardHeader>
          <Table>
            <TableHeader>
              <tr>
                <TableHead>Pilih</TableHead>
                <TableHead>No. PO</TableHead>
                <TableHead>Vendor</TableHead>
                <TableHead>Material</TableHead>
                <TableHead className="text-right">Nominal Bayar</TableHead>
                <TableHead>Status</TableHead>
              </tr>
            </TableHeader>
            <TableBody>
              {eligible.map((po) => {
                const isChecked = selected[po.po_no] ?? true;
                return (
                  <TableRow key={po.po_no}>
                    <TableCell>
                      <input
                        type="checkbox"
                        checked={isChecked}
                        aria-label={`Pilih ${po.po_no}`}
                        onChange={(e) => setSelected((prev) => ({ ...prev, [po.po_no]: e.target.checked }))}
                        className="w-4 h-4 accent-primary cursor-pointer"
                      />
                    </TableCell>
                    <TableCell className="font-mono-num font-semibold">{po.po_no}</TableCell>
                    <TableCell>{po.vendor_name}</TableCell>
                    <TableCell>{po.material_name}</TableCell>
                    <TableCell className="text-right font-mono-num whitespace-nowrap">{formatIDR(po.total_amount)}</TableCell>
                    <TableCell><StatusBadge status={po.status} /></TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
};
