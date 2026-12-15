import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatIDR } from '@/lib/api';
import type { PurchaseOrder } from '@/types/erp';
import { Card } from '@/components/ui/card';
import { TableToolbar } from '@/components/ui/data-table';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';

export const ListPage: React.FC = () => {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useErpQuery<{ purchase_orders: PurchaseOrder[] }>(
    '/api/mm',
    'Gagal memuat Daftar Purchase Orders'
  );
  const [pageSize, setPageSize] = useState(10);
  const [filterOpen, setFilterOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const pos = useMemo(() => {
    const raw = data?.purchase_orders || [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return raw;
    return raw.filter(
      (p) =>
        p.po_no.toLowerCase().includes(q) ||
        p.vendor_name.toLowerCase().includes(q) ||
        p.material_name.toLowerCase().includes(q) ||
        p.status.toLowerCase().includes(q)
    );
  }, [data, searchQuery]);

  const exportCsv = () => {
    const lines = [
      'No. PO,Vendor,Material,Qty,Total (IDR),Status',
      ...pos.map((p) => `${p.po_no},"${p.vendor_name}","${p.material_name}",${p.qty},${p.total_amount},${p.status}`),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'purchase-orders.csv';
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
            title="Purchase Orders (ME21N)"
            pageSize={pageSize}
            onPageSizeChange={setPageSize}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            filterOpen={filterOpen}
            onToggleFilter={() => setFilterOpen((v) => !v)}
            onExport={exportCsv}
            exportDisabled={pos.length === 0}
            createLink={{ label: 'Add New PO', to: '/purchaseorder/create' }}
          />
          <Card className="rounded-2xl overflow-hidden">
            {pos.length === 0 ? (
              <div className="p-5">
                <EmptyState title="Belum ada Purchase Order" description="Klik tombol Add New PO untuk menerbitkan PO baru." />
              </div>
            ) : (
              <Table pageSize={pageSize}>
                <TableHeader>
                  <tr>
                    <TableHead>No. PO</TableHead>
                    <TableHead>Vendor</TableHead>
                    <TableHead>Material</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Total (IDR)</TableHead>
                    <TableHead>Status</TableHead>
                  </tr>
                </TableHeader>
                <TableBody>
                  {pos.map((p) => (
                    <TableRow
                      key={p.po_no}
                      role="button"
                      tabIndex={0}
                      onClick={() => navigate(`/purchaseorder/${encodeURIComponent(p.po_no)}`)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          navigate(`/purchaseorder/${encodeURIComponent(p.po_no)}`);
                        }
                      }}
                      className="cursor-pointer"
                    >
                      <TableCell className="font-mono-num font-semibold text-primary whitespace-nowrap">
                        {p.po_no}
                      </TableCell>
                      <TableCell>{p.vendor_name}</TableCell>
                      <TableCell>{p.material_name}</TableCell>
                      <TableCell className="font-mono-num text-right">{p.qty}</TableCell>
                      <TableCell className="font-mono-num text-right whitespace-nowrap">
                        {formatIDR(p.total_amount)}
                      </TableCell>
                      <TableCell><StatusBadge status={p.status} /></TableCell>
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
