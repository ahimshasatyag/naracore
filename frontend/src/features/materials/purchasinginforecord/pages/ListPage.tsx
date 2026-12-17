import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatIDR } from '@/lib/api';
import type { Material, Vendor } from '@/types/erp';
import { Card } from '@/components/ui/card';
import { TableToolbar } from '@/components/ui/data-table';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';

interface MMResponse {
  vendors: Vendor[];
  materials: Material[];
}

export const ListPage: React.FC = () => {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useErpQuery<MMResponse>(
    '/api/mm',
    'Gagal memuat Purchasing Info Record'
  );
  const [pageSize, setPageSize] = useState(10);
  const [filterOpen, setFilterOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const rows = useMemo(() => {
    const vendors = data?.vendors || [];
    const materials = data?.materials || [];
    const list = materials.map((m, idx) => {
      const v = vendors[idx % Math.max(vendors.length, 1)];
      return {
        id: m.material_code,
        pirCode: `PIR-${m.material_code}`,
        materialName: m.material_name,
        vendorLabel: v ? `${v.vendor_code} - ${v.vendor_name}` : 'Belum ada vendor',
        paymentTerm: v?.payment_term || 'NET 30',
        unitCost: m.unit_cost,
        status: m.stock_qty <= m.reorder_point ? 'OPEN' : 'ACTIVE',
      };
    });
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (r) =>
        r.pirCode.toLowerCase().includes(q) ||
        r.materialName.toLowerCase().includes(q) ||
        r.vendorLabel.toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q)
    );
  }, [data, searchQuery]);

  const handleExport = () => {
    const lines = [
      'Kode PIR,Nama Material,Vendor Terkait,Termin,Harga Satuan (IDR),Status',
      ...rows.map(
        (r) =>
          `${r.pirCode},"${r.materialName.replace(/"/g, '""')}","${r.vendorLabel.replace(/"/g, '""')}",${r.paymentTerm},${r.unitCost},${r.status}`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'purchasing-info-record.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card className="rounded-2xl overflow-hidden">
      <div className="p-5 sm:p-6 pb-4">
        <TableToolbar
          title="Purchasing Info Record"
          pageSize={pageSize}
          onPageSizeChange={setPageSize}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          filterOpen={filterOpen}
          onToggleFilter={() => setFilterOpen((v) => !v)}
          onExport={handleExport}
          exportDisabled={rows.length === 0}
          createLink={{ label: 'Tambah Info Record', to: '/purchasinginforecord/create' }}
        />
      </div>

      {loading && !data && (
        <div className="px-5 sm:px-6 pb-6">
          <LoadingSkeleton rows={4} />
        </div>
      )}
      {!loading && error && !data && (
        <div className="px-5 sm:px-6 pb-6">
          <ErrorState
            title="Gagal Memuat Purchasing Info Record"
            message={error}
            onRetry={() => void reload()}
          />
        </div>
      )}

      {(!loading || data) && !error && (
        rows.length === 0 ? (
          <div className="px-5 sm:px-6 pb-6">
            <EmptyState
              title="Tidak ada Purchasing Info Record"
              description="Belum ada kombinasi harga material dan vendor yang cocok dengan filter Anda."
            />
          </div>
        ) : (
          <Table pageSize={pageSize}>
            <TableHeader>
              <tr>
                <TableHead>ID / Kode</TableHead>
                <TableHead>Nama Material</TableHead>
                <TableHead>Vendor Terkait</TableHead>
                <TableHead>Termin</TableHead>
                <TableHead className="text-right">Harga Beli Satuan</TableHead>
                <TableHead>Status</TableHead>
              </tr>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow
                  key={row.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => navigate(`/purchasinginforecord/${encodeURIComponent(row.id)}`)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      navigate(`/purchasinginforecord/${encodeURIComponent(row.id)}`);
                    }
                  }}
                  className="cursor-pointer"
                >
                  <TableCell className="font-mono-num font-semibold text-primary whitespace-nowrap">
                    {row.pirCode}
                  </TableCell>
                  <TableCell className="font-medium text-foreground">{row.materialName}</TableCell>
                  <TableCell className="text-muted-foreground">{row.vendorLabel}</TableCell>
                  <TableCell className="font-mono-num text-xs text-muted-foreground whitespace-nowrap">
                    {row.paymentTerm}
                  </TableCell>
                  <TableCell className="text-right font-mono-num font-semibold whitespace-nowrap">
                    {formatIDR(row.unitCost)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <StatusBadge status={row.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )
      )}
    </Card>
  );
};

export default ListPage;
