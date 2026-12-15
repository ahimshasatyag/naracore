import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatIDR } from '@/lib/api';
import type { Material, PurchaseOrder } from '@/types/erp';
import { Card } from '@/components/ui/card';
import { TableToolbar } from '@/components/ui/data-table';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';
import {
  buildAllRequisitions,
  usePurchaseRequisitionStore,
  type PurchaseRequisitionItem,
} from '@/features/materials/purchaserequisition/pr-store';

interface MMResponse {
  materials: Material[];
  purchase_orders: PurchaseOrder[];
}

export const ListPage: React.FC = () => {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useErpQuery<MMResponse>(
    '/api/mm',
    'Gagal memuat data Purchase Requisitions'
  );
  const customRequisitions = usePurchaseRequisitionStore((s) => s.customRequisitions);
  const overrides = usePurchaseRequisitionStore((s) => s.overrides);

  const [pageSize, setPageSize] = useState(10);
  const [filterOpen, setFilterOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const allRequisitions = useMemo<PurchaseRequisitionItem[]>(
    () =>
      buildAllRequisitions(
        data?.materials || [],
        data?.purchase_orders || [],
        customRequisitions,
        overrides
      ),
    [customRequisitions, data, overrides]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allRequisitions.filter((r) => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.pr_no.toLowerCase().includes(q) ||
        r.material_code.toLowerCase().includes(q) ||
        r.material_name.toLowerCase().includes(q) ||
        r.warehouse.toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q)
      );
    });
  }, [allRequisitions, searchQuery, statusFilter]);

  const exportCsv = () => {
    const lines = [
      'No. PR,Kode Material,Material,Gudang,Qty,Estimasi Total (IDR),Target Tanggal,Status',
      ...filtered.map(
        (r) =>
          `${r.pr_no},${r.material_code},"${r.material_name}",${r.warehouse},${r.qty},${r.est_total},${r.required_date},${r.status}`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'purchase-requisitions.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const openDetail = (r: PurchaseRequisitionItem) => {
    navigate(`/purchaserequisition/${encodeURIComponent(r.pr_no)}`, {
      state: {
        item: {
          id: r.pr_no,
          code: r.pr_no,
          title: r.material_name,
          subtitle: `${r.pr_no} | Gudang ${r.warehouse}`,
          status: r.status,
          nextAction: { label: 'Konversi ke PO (ME21N)', route: '/purchaseorder/create' },
          fields: [
            { label: 'No. Purchase Requisition', value: r.pr_no, mono: true },
            { label: 'Kode Material', value: r.material_code, mono: true },
            { label: 'Kuantitas Diminta', value: `${r.qty} ${r.uom}`, mono: true },
            { label: 'Estimasi Harga Satuan', value: formatIDR(r.est_unit_cost), mono: true },
            { label: 'Estimasi Total Nilai', value: formatIDR(r.est_total), mono: true },
            { label: 'Tanggal Dibutuhkan', value: r.required_date, mono: true },
            { label: 'Gudang Tujuan', value: r.warehouse, mono: true },
            { label: 'Pemohon / Sumber', value: r.requester },
          ],
          notes: r.notes,
        },
      },
    });
  };

  return (
    <div className="space-y-4">
      {loading && <LoadingSkeleton rows={4} />}
      {!loading && error && <ErrorState message={error} onRetry={() => void reload()} />}

      {!loading && !error && (
        <div className="space-y-3.5">
          <TableToolbar
            title="Purchase Requisitions"
            pageSize={pageSize}
            onPageSizeChange={setPageSize}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            filterOpen={filterOpen}
            onToggleFilter={() => setFilterOpen((v) => !v)}
            onExport={exportCsv}
            exportDisabled={filtered.length === 0}
            createLink={{ label: 'Buat PR Baru', to: '/purchaserequisition/create' }}
            filterContent={
              <div className="flex items-center gap-1.5 flex-wrap" role="group" aria-label="Filter status PR">
                {['ALL', 'OPEN', 'APPROVED', 'CONVERTED'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      statusFilter === st
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-background text-[var(--ink-secondary)] border-border hover:bg-muted'
                    }`}
                  >
                    {st === 'ALL' ? 'Semua' : st}
                  </button>
                ))}
              </div>
            }
          />

          <Card className="rounded-2xl overflow-hidden">
            {filtered.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title="Belum ada Purchase Requisition"
                  description="Klik tombol Buat PR Baru untuk mengajukan permintaan pembelian material."
                />
              </div>
            ) : (
              <Table pageSize={pageSize}>
                <TableHeader>
                  <tr>
                    <TableHead>No. PR</TableHead>
                    <TableHead>Material</TableHead>
                    <TableHead>Gudang</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Estimasi Total (IDR)</TableHead>
                    <TableHead>Target Tanggal</TableHead>
                    <TableHead>Status</TableHead>
                  </tr>
                </TableHeader>
                <TableBody>
                  {filtered.map((r) => (
                    <TableRow
                      key={r.pr_no}
                      role="button"
                      tabIndex={0}
                      onClick={() => openDetail(r)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openDetail(r);
                        }
                      }}
                      className="cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
                    >
                      <TableCell className="font-mono-num font-semibold text-primary whitespace-nowrap">
                        {r.pr_no}
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-foreground">{r.material_name}</div>
                        <div className="text-xs font-mono-num text-muted-foreground">{r.material_code}</div>
                      </TableCell>
                      <TableCell className="font-mono-num text-xs whitespace-nowrap">{r.warehouse}</TableCell>
                      <TableCell className="font-mono-num text-right whitespace-nowrap">
                        {r.qty} {r.uom}
                      </TableCell>
                      <TableCell className="font-mono-num text-right whitespace-nowrap">
                        {formatIDR(r.est_total)}
                      </TableCell>
                      <TableCell className="font-mono-num text-xs whitespace-nowrap">{r.required_date}</TableCell>
                      <TableCell>
                        <StatusBadge status={r.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Card>
        </div>
      )}
    </div>
  );
};

export default ListPage;
