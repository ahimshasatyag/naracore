import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatIDR, formatTimestamp } from '@/lib/api';
import type { StockMovement } from '@/types/erp';
import { Card } from '@/components/ui/card';
import { TableToolbar } from '@/components/ui/data-table';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';

export const ListPage: React.FC = () => {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useErpQuery<{ movements: StockMovement[] }>(
    '/api/wm',
    'Gagal memuat data Goods Issue'
  );
  const [pageSize, setPageSize] = useState(10);
  const [filterOpen, setFilterOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const rows = useMemo(() => {
    const giOnly = (data?.movements || []).filter((m) => m.movement_type === 'GI');
    const q = searchQuery.trim().toLowerCase();
    if (!q) return giOnly;
    return giOnly.filter(
      (m) =>
        m.doc_no.toLowerCase().includes(q) ||
        m.material_name.toLowerCase().includes(q) ||
        (m.ref_doc || '').toLowerCase().includes(q)
    );
  }, [data, searchQuery]);

  const exportCsv = () => {
    const lines = [
      'No. GI,Ref. WO/SO,Material,Batch,Gudang Asal,Qty Keluar,Nilai COGS,Jurnal FI',
      ...rows.map(
        (m) =>
          `${m.doc_no},${m.ref_doc || '-'},"${m.material_name}",${m.batch_no || '-'},${m.warehouse_from},${m.qty},${m.total_value},${m.journal_no || '-'}`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'goods-issue-261.csv';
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
            title="Goods Issue (MIGO 261 / 601)"
            pageSize={pageSize}
            onPageSizeChange={setPageSize}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            filterOpen={filterOpen}
            onToggleFilter={() => setFilterOpen((v) => !v)}
            onExport={exportCsv}
            exportDisabled={rows.length === 0}
            createLink={{ label: 'Keluarkan Barang Baru', to: '/goodsissue/create' }}
          />
          <Card className="rounded-2xl overflow-hidden">
            {rows.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title="Belum ada dokumen Goods Issue"
                  description="Klik Keluarkan Barang Baru untuk mencatat pengeluaran material ke produksi atau pengiriman."
                />
              </div>
            ) : (
              <Table pageSize={pageSize}>
                <TableHeader>
                  <tr>
                    <TableHead>No. Dokumen GI</TableHead>
                    <TableHead>Ref. WO / SO</TableHead>
                    <TableHead>Material & Batch</TableHead>
                    <TableHead>Gudang Asal</TableHead>
                    <TableHead className="text-right">Qty Keluar</TableHead>
                    <TableHead className="text-right">Nilai COGS (IDR)</TableHead>
                    <TableHead>Jurnal FI</TableHead>
                  </tr>
                </TableHeader>
                <TableBody>
                  {rows.map((mv) => (
                    <TableRow
                      key={mv.doc_no}
                      role="button"
                      tabIndex={0}
                      onClick={() => navigate(`/goodsissue/${encodeURIComponent(mv.doc_no)}`)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          navigate(`/goodsissue/${encodeURIComponent(mv.doc_no)}`);
                        }
                      }}
                      className="cursor-pointer"
                    >
                      <TableCell className="font-mono-num whitespace-nowrap">
                        <div className="font-semibold text-primary">{mv.doc_no}</div>
                        <div className="text-xs text-muted-foreground">{formatTimestamp(mv.posted_at)}</div>
                      </TableCell>
                      <TableCell className="font-mono-num text-xs whitespace-nowrap">{mv.ref_doc || '-'}</TableCell>
                      <TableCell>
                        <div className="font-medium">{mv.material_name}</div>
                        <div className="text-xs font-mono-num text-muted-foreground">Batch: {mv.batch_no || '-'}</div>
                      </TableCell>
                      <TableCell className="font-mono-num text-xs whitespace-nowrap">{mv.warehouse_from}</TableCell>
                      <TableCell className="font-mono-num text-right font-semibold text-[var(--status-danger-fg)]">
                        -{mv.qty}
                      </TableCell>
                      <TableCell className="font-mono-num text-right whitespace-nowrap">
                        {formatIDR(mv.total_value)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={mv.journal_no || 'GI'} />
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
