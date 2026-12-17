import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatIDR } from '@/lib/api';
import type { PurchaseOrder, Vendor } from '@/types/erp';
import { Card } from '@/components/ui/card';
import { TableToolbar } from '@/components/ui/data-table';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';

interface MMResponse {
  vendors: Vendor[];
  purchase_orders: PurchaseOrder[];
}

export const ListPage: React.FC = () => {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useErpQuery<MMResponse>(
    '/api/mm',
    'Gagal memuat Source List'
  );
  const [pageSize, setPageSize] = useState(10);
  const [filterOpen, setFilterOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const rows = useMemo(() => {
    const vendors = data?.vendors || [];
    const pos = data?.purchase_orders || [];
    const list = vendors.map((v) => {
      const vendorPos = pos.filter((p) => p.vendor_name === v.vendor_name || p.vendor_code === v.vendor_code);
      const totalSpend = vendorPos.reduce((a, b) => a + b.total_amount, 0);
      return {
        vendorCode: v.vendor_code,
        vendorName: v.vendor_name,
        category: v.category,
        city: v.city,
        paymentTerm: v.payment_term,
        poCount: vendorPos.length,
        totalSpend,
        status: v.is_active ? 'ACTIVE' : 'INACTIVE',
      };
    });
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (r) =>
        r.vendorCode.toLowerCase().includes(q) ||
        r.vendorName.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.city.toLowerCase().includes(q)
    );
  }, [data, searchQuery]);

  const handleExport = () => {
    const lines = [
      'Kode Vendor,Nama Vendor,Kategori,Kota,Termin,Jumlah PO,Total Transaksi (IDR),Status',
      ...rows.map(
        (r) =>
          `${r.vendorCode},"${r.vendorName.replace(/"/g, '""')}","${r.category}","${r.city}",${r.paymentTerm},${r.poCount},${r.totalSpend},${r.status}`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'source-list-me01.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card className="rounded-2xl overflow-hidden">
      <div className="p-5 sm:p-6 pb-4">
        <TableToolbar
          title="Source List & Approved Vendors"
          pageSize={pageSize}
          onPageSizeChange={setPageSize}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          filterOpen={filterOpen}
          onToggleFilter={() => setFilterOpen((v) => !v)}
          onExport={handleExport}
          exportDisabled={rows.length === 0}
          createLink={{ label: 'Tambah Source List', to: '/sourcelist/create' }}
        />
      </div>

      {loading && !data && (
        <div className="px-5 sm:px-6 pb-6">
          <LoadingSkeleton rows={4} />
        </div>
      )}
      {!loading && error && !data && (
        <div className="px-5 sm:px-6 pb-6">
          <ErrorState title="Gagal Memuat Source List" message={error} onRetry={() => void reload()} />
        </div>
      )}

      {(!loading || data) && !error && (
        rows.length === 0 ? (
          <div className="px-5 sm:px-6 pb-6">
            <EmptyState
              title="Tidak ada Source List ditemukan"
              description="Tambahkan pemasok terverifikasi ke Source List untuk menentukan sumber pengadaan resmi."
            />
          </div>
        ) : (
          <Table pageSize={pageSize}>
            <TableHeader>
              <tr>
                <TableHead>Kode Vendor</TableHead>
                <TableHead>Nama Pemasok</TableHead>
                <TableHead>Kategori &amp; Wilayah</TableHead>
                <TableHead>Termin</TableHead>
                <TableHead className="text-right">Total PO</TableHead>
                <TableHead>Status</TableHead>
              </tr>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow
                  key={row.vendorCode}
                  role="button"
                  tabIndex={0}
                  onClick={() => navigate(`/sourcelist/${encodeURIComponent(row.vendorCode)}`)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      navigate(`/sourcelist/${encodeURIComponent(row.vendorCode)}`);
                    }
                  }}
                  className="cursor-pointer"
                >
                  <TableCell className="font-mono-num font-semibold text-primary whitespace-nowrap">
                    {row.vendorCode}
                  </TableCell>
                  <TableCell className="font-medium text-foreground">{row.vendorName}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {row.category} ({row.city})
                  </TableCell>
                  <TableCell className="font-mono-num text-xs text-muted-foreground whitespace-nowrap">
                    {row.paymentTerm}
                  </TableCell>
                  <TableCell className="text-right font-mono-num whitespace-nowrap">
                    <div className="font-semibold text-foreground">{formatIDR(row.totalSpend)}</div>
                    <div className="text-xs text-muted-foreground">{row.poCount} dokumen</div>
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
