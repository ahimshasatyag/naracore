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
    'Gagal memuat data Transfer Posting'
  );
  const [pageSize, setPageSize] = useState(10);
  const [filterOpen, setFilterOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const rows = useMemo(() => {
    const trOnly = (data?.movements || []).filter((m) => m.movement_type === 'TRANSFER');
    const q = searchQuery.trim().toLowerCase();
    if (!q) return trOnly;
    return trOnly.filter(
      (m) =>
        m.doc_no.toLowerCase().includes(q) ||
        m.material_name.toLowerCase().includes(q) ||
        m.warehouse_from.toLowerCase().includes(q) ||
        m.warehouse_to.toLowerCase().includes(q)
    );
  }, [data, searchQuery]);

  const exportCsv = () => {
    const lines = [
      'No. Transfer,Material,Batch,Gudang Asal,Gudang Tujuan,Qty,Nilai Stok',
      ...rows.map(
        (m) =>
          `${m.doc_no},"${m.material_name}",${m.batch_no || '-'},${m.warehouse_from},${m.warehouse_to},${m.qty},${m.total_value}`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'transfer-posting-311.csv';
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
            title="Transfer Posting Antar-Gudang (MIGO 311)"
            pageSize={pageSize}
            onPageSizeChange={setPageSize}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            filterOpen={filterOpen}
            onToggleFilter={() => setFilterOpen((v) => !v)}
            onExport={exportCsv}
            exportDisabled={rows.length === 0}
            createLink={{ label: 'Mutasi Antar-Gudang Baru', to: '/transferposting/create' }}
          />
          <Card className="rounded-2xl overflow-hidden">
            {rows.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title="Belum ada dokumen Transfer Posting"
                  description="Klik Mutasi Antar-Gudang Baru untuk memindahkan stok antar lokasi gudang."
                />
              </div>
            ) : (
              <Table pageSize={pageSize}>
                <TableHeader>
                  <tr>
                    <TableHead>No. Dokumen Transfer</TableHead>
                    <TableHead>Material & Batch</TableHead>
                    <TableHead>Gudang Asal</TableHead>
                    <TableHead>Gudang Tujuan</TableHead>
                    <TableHead className="text-right">Qty Dipindah</TableHead>
                    <TableHead className="text-right">Nilai Stok</TableHead>
                    <TableHead>Status</TableHead>
                  </tr>
                </TableHeader>
                <TableBody>
                  {rows.map((mv) => (
                    <TableRow
                      key={mv.doc_no}
                      role="button"
                      tabIndex={0}
                      onClick={() => navigate(`/transferposting/${encodeURIComponent(mv.doc_no)}`)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          navigate(`/transferposting/${encodeURIComponent(mv.doc_no)}`);
                        }
                      }}
                      className="cursor-pointer"
                    >
                      <TableCell className="font-mono-num whitespace-nowrap">
                        <div className="font-semibold text-primary">{mv.doc_no}</div>
                        <div className="text-xs text-muted-foreground">{formatTimestamp(mv.posted_at)}</div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{mv.material_name}</div>
                        <div className="text-xs font-mono-num text-muted-foreground">Batch: {mv.batch_no || '-'}</div>
                      </TableCell>
                      <TableCell className="font-mono-num text-xs whitespace-nowrap">{mv.warehouse_from}</TableCell>
                      <TableCell className="font-mono-num text-xs whitespace-nowrap">{mv.warehouse_to}</TableCell>
                      <TableCell className="font-mono-num text-right font-semibold">{mv.qty}</TableCell>
                      <TableCell className="font-mono-num text-right whitespace-nowrap">
                        {formatIDR(mv.total_value)}
                      </TableCell>
                      <TableCell><StatusBadge status="TRANSFER" /></TableCell>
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
