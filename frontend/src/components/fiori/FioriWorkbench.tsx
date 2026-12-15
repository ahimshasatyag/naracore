import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores';
import { Card } from '@/components/ui/card';
import { TableToolbar } from '@/components/ui/data-table';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';

export interface FioriProcessStep {
  label: string;
  route: string;
  tcode?: string;
}

export interface FioriMetric {
  label: string;
  value: string;
  detail?: string;
}

export interface FioriColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right';
  mono?: boolean;
  render: (row: T) => React.ReactNode;
  csvValue?: (row: T) => string | number;
}

export interface FioriWorkbenchProps<T> {
  title: string;
  subtitle: string;
  tcode: string;
  activeRoute: string;
  processFlow?: FioriProcessStep[];
  metrics?: FioriMetric[];
  rows: T[];
  rowKey: (row: T, index: number) => string;
  columns: FioriColumn<T>[];
  searchPlaceholder?: string;
  searchPredicate?: (row: T, query: string) => boolean;
  statusAccessor?: (row: T) => string;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  exportFileName?: string;
  headerActions?: React.ReactNode;
  topSection?: React.ReactNode;
  bottomSection?: React.ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function FioriWorkbench<T>({
  title,
  subtitle,
  tcode,
  activeRoute,
  processFlow,
  metrics,
  rows,
  rowKey,
  columns,
  searchPlaceholder = 'Cari dokumen, kode, atau nama...',
  searchPredicate,
  statusAccessor,
  loading = false,
  error = null,
  onRetry,
  exportFileName,
  headerActions,
  topSection,
  bottomSection,
  emptyTitle = 'Belum ada data transaksi',
  emptyDescription = 'Data akan tampil secara otomatis dari database Supabase saat transaksi tersedia.',
}: FioriWorkbenchProps<T>) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [pageSize, setPageSize] = useState<number>(10);
  const [filterOpen, setFilterOpen] = useState<boolean>(false);

  const openRowDetail = (row: T, idx: number) => {
    if (!activeRoute) return;
    const id = rowKey(row, idx);
    const fields = columns.map((col) => {
      const raw = col.csvValue
        ? String(col.csvValue(row))
        : String((row as Record<string, unknown>)[col.key] ?? '-');
      return { label: col.header, value: raw, mono: col.mono };
    });
    const base = activeRoute.replace(/\/+$/, '');
    navigate(`${base}/${encodeURIComponent(id)}`, {
      state: {
        item: {
          id,
          code: id,
          title: `${title} (${id})`,
          subtitle: subtitle,
          status: statusAccessor ? statusAccessor(row) : undefined,
          fields,
        },
      },
    });
  };

  const distinctStatuses = useMemo(() => {
    if (!statusAccessor) return [];
    const set = new Set<string>();
    rows.forEach((r) => {
      const s = statusAccessor(r);
      if (s) set.add(s);
    });
    return Array.from(set);
  }, [rows, statusAccessor]);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (selectedStatus !== 'ALL' && statusAccessor && statusAccessor(row) !== selectedStatus) {
        return false;
      }
      if (!q) return true;
      if (searchPredicate) return searchPredicate(row, q);
      return JSON.stringify(row).toLowerCase().includes(q);
    });
  }, [query, rows, searchPredicate, selectedStatus, statusAccessor]);

  const menus = useAuthStore((s) => s.menus);
  const resolvedProcessFlow = useMemo(() => {
    if (processFlow && processFlow.length > 0) return processFlow;
    for (const group of menus) {
      const children = (group.children || []).filter((c) => c.nm_folder && c.nm_folder !== '#');
      if (children.some((c) => c.nm_folder === activeRoute)) {
        return children.map((c) => ({ label: c.nm_menu, route: c.nm_folder, tcode: c.tcode }));
      }
    }
    return [];
  }, [activeRoute, menus, processFlow]);

  const activeStepIndex = useMemo(
    () => resolvedProcessFlow.findIndex((step) => step.route === activeRoute),
    [activeRoute, resolvedProcessFlow]
  );

  const handleExportCsv = () => {
    const headers = columns.map((c) => escapeCsvCell(c.header));
    const body = filteredRows.map((row) =>
      columns.map((col) => {
        if (col.csvValue) return escapeCsvCell(col.csvValue(row));
        const raw = (row as Record<string, unknown>)[col.key];
        return escapeCsvCell(raw == null ? '' : String(raw));
      })
    );
    const csv = [headers.join(','), ...body.map((line) => line.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${exportFileName || activeRoute.replace(/^\//, '') || 'naracore-export'}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {headerActions && <div className="flex items-center justify-end gap-2 flex-wrap">{headerActions}</div>}

      {metrics && metrics.length > 0 && (
        <div className="rounded-xl border border-border bg-card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-border">
          {metrics.map((m) => (
            <div key={m.label} className="px-4 py-3.5 space-y-1">
              <div className="text-xs font-medium text-[var(--ink-secondary)]">{m.label}</div>
              <div className="text-lg font-semibold font-mono-num text-foreground tracking-tight">{m.value}</div>
              {m.detail && <div className="text-xs text-muted-foreground">{m.detail}</div>}
            </div>
          ))}
        </div>
      )}

      {topSection}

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
            onExport={handleExportCsv}
            exportDisabled={filteredRows.length === 0}
            createLink={activeRoute ? { label: 'Tambah Data', to: `${activeRoute}/create` } : undefined}
            extraActions={headerActions}
            filterContent={
              distinctStatuses.length > 1 ? (
                <div className="flex items-center gap-1.5 flex-wrap" role="group" aria-label="Filter status">
                  <button
                    type="button"
                    onClick={() => setSelectedStatus('ALL')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      selectedStatus === 'ALL'
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-background text-[var(--ink-secondary)] border-border hover:bg-muted'
                    }`}
                  >
                    Semua
                  </button>
                  {distinctStatuses.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setSelectedStatus(st)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        selectedStatus === st
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-background text-[var(--ink-secondary)] border-border hover:bg-muted'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              ) : undefined
            }
          />

          <Card className="rounded-2xl overflow-hidden">
            {filteredRows.length === 0 ? (
              <div className="p-5">
                <EmptyState title={emptyTitle} description={emptyDescription} />
              </div>
            ) : (
              <Table pageSize={pageSize}>
                <TableHeader>
                  <tr>
                    {columns.map((col) => (
                      <TableHead key={col.key} className={col.align === 'right' ? 'text-right' : undefined}>
                        {col.header}
                      </TableHead>
                    ))}
                  </tr>
                </TableHeader>
                <TableBody>
                  {filteredRows.map((row, idx) => (
                    <TableRow
                      key={rowKey(row, idx)}
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        if ((e.target as HTMLElement).closest('button, a, input, select')) return;
                        openRowDetail(row, idx);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openRowDetail(row, idx);
                        }
                      }}
                      className="cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
                    >
                      {columns.map((col) => (
                        <TableCell
                          key={col.key}
                          className={`${col.align === 'right' ? 'text-right' : ''} ${
                            col.mono ? 'font-mono-num whitespace-nowrap' : ''
                          }`}
                        >
                          {col.render(row)}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Card>
        </div>
      )}

      {bottomSection}
    </div>
  );
}

export function useSupabaseProcessFlow(parentId: string): FioriProcessStep[] {
  const menus = useAuthStore((s) => s.menus);
  return useMemo(() => {
    const group = menus.find((m) => m.id_menu === parentId);
    if (!group || !group.children) return [];
    return group.children
      .filter((c) => c.nm_folder && c.nm_folder !== '#')
      .map((c) => ({
        label: c.nm_menu,
        route: c.nm_folder,
        tcode: c.tcode,
      }));
  }, [menus, parentId]);
}

export { StatusBadge };
