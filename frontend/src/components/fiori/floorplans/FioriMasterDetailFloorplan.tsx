import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { TableToolbar } from '@/components/ui/data-table';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';
import type { FioriProcessStep } from '@/components/fiori/FioriWorkbench';

export interface MasterDetailItem {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  status?: string;
  highlightValue?: string;
  fields: Array<{ label: string; value: string; mono?: boolean }>;
  notes?: string;
  nextAction?: { label: string; route: string };
}

interface Props {
  title: string;
  subtitle: string;
  tcode: string;
  activeRoute: string;
  processFlow?: FioriProcessStep[];
  items: MasterDetailItem[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  searchPlaceholder?: string;
}

export const FioriMasterDetailFloorplan: React.FC<Props> = ({
  title,
  activeRoute,
  items,
  loading,
  error,
  onRetry,
}) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [pageSize, setPageSize] = useState(10);
  const [filterOpen, setFilterOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.code.toLowerCase().includes(q) ||
        i.title.toLowerCase().includes(q) ||
        i.subtitle.toLowerCase().includes(q)
    );
  }, [items, query]);

  const handleExport = () => {
    const lines = [
      'ID / Kode,Nama Objek,Keterangan,Nilai,Status',
      ...filtered.map(
        (i) =>
          `"${i.code}","${i.title.replace(/"/g, '""')}","${i.subtitle.replace(/"/g, '""')}","${i.highlightValue || ''}","${i.status || ''}"`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeRoute.replace(/^\/+/, '') || 'daftar-objek'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const openDetail = (item: MasterDetailItem) => {
    const base = activeRoute.replace(/\/+$/, '');
    navigate(`${base}/${encodeURIComponent(item.code)}`, { state: { item } });
  };

  return (
    <div className="space-y-4">
      {loading && <LoadingSkeleton rows={4} />}
      {!loading && error && <ErrorState message={error} onRetry={onRetry} />}

      {!loading && !error && (
        <div className="space-y-3.5">
          <TableToolbar
            title={title}
            pageSize={pageSize}
            onPageSizeChange={setPageSize}
            searchQuery={query}
            onSearchChange={setQuery}
            filterOpen={filterOpen}
            onToggleFilter={() => setFilterOpen((v) => !v)}
            onExport={handleExport}
            exportDisabled={filtered.length === 0}
          />

          <Card className="rounded-2xl overflow-hidden">
            {filtered.length === 0 ? (
              <div className="p-5">
                <EmptyState title="Tidak ada objek ditemukan" description="Ubah kata kunci pencarian Anda." />
              </div>
            ) : (
              <Table pageSize={pageSize}>
                <TableHeader>
                  <tr>
                    <TableHead>ID / Kode</TableHead>
                    <TableHead>Nama Objek</TableHead>
                    <TableHead>Keterangan</TableHead>
                    <TableHead className="text-right">Nilai / Ringkasan</TableHead>
                    <TableHead>Status</TableHead>
                  </tr>
                </TableHeader>
                <TableBody>
                  {filtered.map((item) => (
                    <TableRow
                      key={item.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => openDetail(item)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openDetail(item);
                        }
                      }}
                      className="cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
                    >
                      <TableCell className="font-mono-num font-semibold text-primary whitespace-nowrap">
                        {item.code}
                      </TableCell>
                      <TableCell className="font-medium text-foreground">{item.title}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{item.subtitle}</TableCell>
                      <TableCell className="font-mono-num text-right whitespace-nowrap">
                        {item.highlightValue || '-'}
                      </TableCell>
                      <TableCell>
                        {item.status ? <StatusBadge status={item.status} /> : '-'}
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
