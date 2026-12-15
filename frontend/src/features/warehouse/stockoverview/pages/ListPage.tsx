import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatIDR } from '@/lib/api';
import { useErpQuery } from '@/hooks/use-erp-query';
import type { Material, StockMovement } from '@/types/erp';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TableToolbar } from '@/components/ui/data-table';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/UiStates';

interface WMResponse {
  materials: Material[];
  movements: StockMovement[];
}

export const ListPage: React.FC = () => {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useErpQuery<WMResponse>('/api/wm', 'Gagal memuat Stock Overview');
  const [pageSize, setPageSize] = useState(10);
  const [filterOpen, setFilterOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const materials = useMemo(() => {
    const list = data?.materials || [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (m) =>
        m.material_code.toLowerCase().includes(q) ||
        m.material_name.toLowerCase().includes(q) ||
        m.warehouse.toLowerCase().includes(q)
    );
  }, [data?.materials, searchQuery]);

  const handleExport = () => {
    const headers = ['Kode Material', 'Nama Material', 'Gudang', 'Stok', 'UOM', 'Reorder Point', 'Valuasi', 'Nilai Stok'];
    const lines = [
      headers.join(','),
      ...materials.map((m) =>
        [
          m.material_code,
          `"${m.material_name.replace(/"/g, '""')}"`,
          m.warehouse,
          m.stock_qty,
          m.uom,
          m.reorder_point,
          m.valuation_method,
          m.stock_qty * m.unit_cost,
        ].join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'stock-overview.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {loading && !data && <LoadingSkeleton rows={5} />}
      {!loading && error && !data && <ErrorState message={error} onRetry={() => void reload()} />}

      {(!loading || data) && !error && (
        <div className="space-y-3.5">
          <TableToolbar
            title="Stock Overview (MMBE)"
            pageSize={pageSize}
            onPageSizeChange={setPageSize}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            filterOpen={filterOpen}
            onToggleFilter={() => setFilterOpen((v) => !v)}
            onExport={handleExport}
            exportDisabled={materials.length === 0}
          />

          <Card className="rounded-2xl overflow-hidden">
            {materials.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title="Tidak ada data stok material"
                  description="Belum ada saldo persediaan yang tercatat pada gudang aktif."
                />
              </div>
            ) : (
              <Table pageSize={pageSize}>
                <TableHeader>
                  <tr>
                    <TableHead>Kode Material</TableHead>
                    <TableHead>Nama Material</TableHead>
                    <TableHead>Gudang</TableHead>
                    <TableHead className="text-right">Stok Tersedia</TableHead>
                    <TableHead className="text-right">Reorder Point</TableHead>
                    <TableHead>Valuasi</TableHead>
                    <TableHead className="text-right">Nilai Stok</TableHead>
                    <TableHead>Status</TableHead>
                  </tr>
                </TableHeader>
                <TableBody>
                  {materials.map((m) => {
                    const low = m.stock_qty <= m.reorder_point;
                    return (
                      <TableRow
                        key={m.material_code}
                        role="button"
                        tabIndex={0}
                        onClick={() => navigate(`/stockoverview/${encodeURIComponent(m.material_code)}`)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            navigate(`/stockoverview/${encodeURIComponent(m.material_code)}`);
                          }
                        }}
                        className="cursor-pointer"
                      >
                        <TableCell className="font-mono-num font-semibold text-primary whitespace-nowrap">
                          {m.material_code}
                        </TableCell>
                        <TableCell className="font-medium text-foreground">{m.material_name}</TableCell>
                        <TableCell className="font-mono-num text-xs text-muted-foreground whitespace-nowrap">
                          {m.warehouse}
                        </TableCell>
                        <TableCell className="text-right font-mono-num font-semibold whitespace-nowrap">
                          {m.stock_qty.toLocaleString('id-ID')} {m.uom}
                        </TableCell>
                        <TableCell className="text-right font-mono-num text-muted-foreground whitespace-nowrap">
                          {m.reorder_point.toLocaleString('id-ID')} {m.uom}
                        </TableCell>
                        <TableCell className="font-mono-num text-xs text-muted-foreground whitespace-nowrap">
                          {m.valuation_method}
                        </TableCell>
                        <TableCell className="text-right font-mono-num font-semibold whitespace-nowrap">
                          {formatIDR(m.stock_qty * m.unit_cost)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={low ? 'warning' : 'success'}>{low ? 'LOW STOCK' : 'SAFE'}</Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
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
