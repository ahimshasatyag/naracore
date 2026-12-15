import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useErpQuery } from '@/hooks/use-erp-query';
import type { Material, Vendor } from '@/types/erp';
import { Card } from '@/components/ui/card';
import { TableToolbar } from '@/components/ui/data-table';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';
import { buildAllRfqs, useRfqStore } from '@/features/materials/requestforquotation/rfq-store';

interface MMResponse {
  materials: Material[];
  vendors: Vendor[];
}

export const ListPage: React.FC = () => {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useErpQuery<MMResponse>(
    '/api/mm',
    'Gagal memuat data Request For Quotation'
  );
  const customRfqs = useRfqStore((s) => s.customRfqs);
  const overrides = useRfqStore((s) => s.overrides);

  const [pageSize, setPageSize] = useState(10);
  const [filterOpen, setFilterOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const rfqs = useMemo(
    () => buildAllRfqs(data?.materials || [], data?.vendors || [], customRfqs, overrides),
    [customRfqs, data, overrides]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rfqs.filter((r) => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.rfq_no.toLowerCase().includes(q) ||
        r.collective_no.toLowerCase().includes(q) ||
        r.material_code.toLowerCase().includes(q) ||
        r.material_name.toLowerCase().includes(q)
      );
    });
  }, [rfqs, searchQuery, statusFilter]);

  const exportCsv = () => {
    const lines = [
      'No. RFQ,No. Kolektif,Material,Qty,Vendor Diundang,Batas Penawaran,Status',
      ...filtered.map(
        (r) =>
          `${r.rfq_no},${r.collective_no},"${r.material_name}",${r.qty},${r.bids.length},${r.deadline_date},${r.status}`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'request-for-quotations.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {loading && <LoadingSkeleton rows={4} />}
      {!loading && error && <ErrorState message={error} onRetry={() => void reload()} />}

      {!loading && !error && (
        <div className="space-y-3.5">
          <TableToolbar
            title="Request For Quotation (RFQ)"
            pageSize={pageSize}
            onPageSizeChange={setPageSize}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            filterOpen={filterOpen}
            onToggleFilter={() => setFilterOpen((v) => !v)}
            onExport={exportCsv}
            exportDisabled={filtered.length === 0}
            createLink={{ label: 'Buat RFQ Baru', to: '/requestforquotation/create' }}
            filterContent={
              <div className="flex items-center gap-1.5 flex-wrap" role="group" aria-label="Filter status RFQ">
                {['ALL', 'SENT', 'QUOTED', 'AWARDED'].map((st) => (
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
                  title="Belum ada dokumen RFQ"
                  description="Klik tombol Buat RFQ Baru untuk mengundang penawaran harga dari pemasok."
                />
              </div>
            ) : (
              <Table pageSize={pageSize}>
                <TableHeader>
                  <tr>
                    <TableHead>No. RFQ</TableHead>
                    <TableHead>No. Kolektif</TableHead>
                    <TableHead>Material</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Vendor Diundang</TableHead>
                    <TableHead>Batas Penawaran</TableHead>
                    <TableHead>Status</TableHead>
                  </tr>
                </TableHeader>
                <TableBody>
                  {filtered.map((r) => (
                    <TableRow
                      key={r.rfq_no}
                      role="button"
                      tabIndex={0}
                      onClick={() => navigate(`/requestforquotation/${encodeURIComponent(r.rfq_no)}`)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          navigate(`/requestforquotation/${encodeURIComponent(r.rfq_no)}`);
                        }
                      }}
                      className="cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
                    >
                      <TableCell className="font-mono-num font-semibold text-primary whitespace-nowrap">
                        {r.rfq_no}
                      </TableCell>
                      <TableCell className="font-mono-num text-xs whitespace-nowrap">{r.collective_no}</TableCell>
                      <TableCell>
                        <div className="font-medium text-foreground">{r.material_name}</div>
                        <div className="text-xs font-mono-num text-muted-foreground">{r.material_code}</div>
                      </TableCell>
                      <TableCell className="font-mono-num text-right whitespace-nowrap">
                        {r.qty} {r.uom}
                      </TableCell>
                      <TableCell className="font-mono-num text-right whitespace-nowrap">
                        {r.bids.length} vendor
                      </TableCell>
                      <TableCell className="font-mono-num text-xs whitespace-nowrap">{r.deadline_date}</TableCell>
                      <TableCell>
                        <StatusBadge status={r.status === 'AWARDED' ? 'APPROVED' : r.status === 'QUOTED' ? 'CONFIRMED' : 'OPEN'} />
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
