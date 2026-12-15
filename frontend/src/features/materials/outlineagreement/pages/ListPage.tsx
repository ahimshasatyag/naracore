import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatIDR } from '@/lib/api';
import type { Material, PurchaseOrder, Vendor } from '@/types/erp';
import { Card } from '@/components/ui/card';
import { TableToolbar } from '@/components/ui/data-table';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';
import {
  buildAllAgreements,
  useAgreementStore,
} from '@/features/materials/outlineagreement/agreement-store';

interface MMResponse {
  vendors: Vendor[];
  materials: Material[];
  purchase_orders: PurchaseOrder[];
}

export const ListPage: React.FC = () => {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useErpQuery<MMResponse>(
    '/api/mm',
    'Gagal memuat data Outline Agreement'
  );
  const customAgreements = useAgreementStore((s) => s.customAgreements);
  const overrides = useAgreementStore((s) => s.overrides);

  const [pageSize, setPageSize] = useState(10);
  const [filterOpen, setFilterOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');

  const agreements = useMemo(
    () =>
      buildAllAgreements(
        data?.vendors || [],
        data?.materials || [],
        data?.purchase_orders || [],
        customAgreements,
        overrides
      ),
    [customAgreements, data, overrides]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return agreements.filter((a) => {
      if (typeFilter !== 'ALL' && a.agreement_type !== typeFilter) return false;
      if (!q) return true;
      return (
        a.contract_no.toLowerCase().includes(q) ||
        a.vendor_name.toLowerCase().includes(q) ||
        a.material_name.toLowerCase().includes(q)
      );
    });
  }, [agreements, searchQuery, typeFilter]);

  const exportCsv = () => {
    const lines = [
      'No. Kontrak,Tipe,Vendor,Material,Berlaku Hingga,Target Nilai,Realisasi,Status',
      ...filtered.map(
        (a) =>
          `${a.contract_no},${a.agreement_type},"${a.vendor_name}","${a.material_name}",${a.valid_to},${a.target_value},${a.released_value},${a.status}`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'outline-agreements.csv';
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
            title="Outline Agreement & Contracts (ME31K)"
            pageSize={pageSize}
            onPageSizeChange={setPageSize}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            filterOpen={filterOpen}
            onToggleFilter={() => setFilterOpen((v) => !v)}
            onExport={exportCsv}
            exportDisabled={filtered.length === 0}
            createLink={{ label: 'Buat Kontrak Baru', to: '/outlineagreement/create' }}
            filterContent={
              <div className="flex items-center gap-1.5 flex-wrap" role="group" aria-label="Filter tipe kontrak">
                {['ALL', 'WK', 'MK'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTypeFilter(t)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      typeFilter === t
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-background text-[var(--ink-secondary)] border-border hover:bg-muted'
                    }`}
                  >
                    {t === 'ALL' ? 'Semua Tipe' : t === 'WK' ? 'WK (Value)' : 'MK (Quantity)'}
                  </button>
                ))}
              </div>
            }
          />

          <Card className="rounded-2xl overflow-hidden">
            {filtered.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title="Belum ada Outline Agreement"
                  description="Klik tombol Buat Kontrak Baru untuk menyusun kontrak payung vendor."
                />
              </div>
            ) : (
              <Table pageSize={pageSize}>
                <TableHeader>
                  <tr>
                    <TableHead>No. Kontrak</TableHead>
                    <TableHead>Tipe</TableHead>
                    <TableHead>Vendor</TableHead>
                    <TableHead>Material Utama</TableHead>
                    <TableHead>Masa Berlaku</TableHead>
                    <TableHead className="text-right">Target Kontrak</TableHead>
                    <TableHead className="text-right">Terealisasi</TableHead>
                    <TableHead>Status</TableHead>
                  </tr>
                </TableHeader>
                <TableBody>
                  {filtered.map((a) => (
                    <TableRow
                      key={a.contract_no}
                      role="button"
                      tabIndex={0}
                      onClick={() => navigate(`/outlineagreement/${encodeURIComponent(a.contract_no)}`)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          navigate(`/outlineagreement/${encodeURIComponent(a.contract_no)}`);
                        }
                      }}
                      className="cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
                    >
                      <TableCell className="font-mono-num font-semibold text-primary whitespace-nowrap">
                        {a.contract_no}
                      </TableCell>
                      <TableCell className="font-mono-num text-xs font-semibold">{a.agreement_type}</TableCell>
                      <TableCell className="font-medium">{a.vendor_name}</TableCell>
                      <TableCell>{a.material_name}</TableCell>
                      <TableCell className="font-mono-num text-xs whitespace-nowrap">
                        {a.valid_from} s/d {a.valid_to}
                      </TableCell>
                      <TableCell className="font-mono-num text-right whitespace-nowrap">
                        {formatIDR(a.target_value)}
                      </TableCell>
                      <TableCell className="font-mono-num text-right whitespace-nowrap">
                        {formatIDR(a.released_value)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={a.status} />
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
