import React from 'react';
import { Link } from 'react-router-dom';
import { Input } from '@/components/ui/form-controls';

export interface TableToolbarProps {
  title: string;
  pageSize: number;
  onPageSizeChange: (size: number) => void;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  filterOpen?: boolean;
  onToggleFilter?: () => void;
  onExport?: () => void;
  exportDisabled?: boolean;
  createLink?: { label: string; to: string };
  extraActions?: React.ReactNode;
  filterContent?: React.ReactNode;
}

export const TableToolbar: React.FC<TableToolbarProps> = ({
  title,
  pageSize,
  onPageSizeChange,
  searchQuery,
  onSearchChange,
  filterOpen = false,
  onToggleFilter,
  onExport,
  exportDisabled = false,
  createLink,
  extraActions,
  filterContent,
}) => (
  <div className="space-y-3">
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
      <h2 className="text-xl font-semibold tracking-tight text-foreground m-0">{title}</h2>

      <div className="flex items-center gap-2.5 flex-wrap">
        <div className="inline-flex items-center gap-2 text-xs text-muted-foreground">
          <span>Showing</span>
          <label className="sr-only" htmlFor={`page-size-${title}`}>
            Jumlah baris per halaman
          </label>
          <select
            id={`page-size-${title}`}
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="h-9 px-2.5 rounded-xl border border-border bg-card text-xs font-mono-num font-medium text-foreground cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
          >
            {[5, 10, 25, 50].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>

        {onToggleFilter && (
          <button
            type="button"
            onClick={onToggleFilter}
            aria-expanded={filterOpen}
            className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-primary ${
              filterOpen
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-card text-foreground border-border hover:bg-muted'
            }`}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5" aria-hidden="true">
              <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
            </svg>
            <span>Filter</span>
          </button>
        )}

        {onExport && (
          <button
            type="button"
            onClick={onExport}
            disabled={exportDisabled}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-border bg-card text-xs font-medium text-foreground hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" x2="12" y1="3" y2="15" />
            </svg>
            <span>Export</span>
          </button>
        )}

        {extraActions}

        {createLink && (
          <Link
            to={createLink.to}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-semibold no-underline hover:bg-[var(--accent-hover)] transition-colors"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5" aria-hidden="true">
              <path d="M5 12h14" />
              <path d="M12 5v14" />
            </svg>
            <span>{createLink.label}</span>
          </Link>
        )}
      </div>
    </div>

    {filterOpen && (
      <div className="rounded-xl border border-border bg-card p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {onSearchChange && (
          <Input
            type="search"
            value={searchQuery ?? ''}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari kode, nama, atau status..."
            className="sm:max-w-xs h-9 text-xs"
          />
        )}
        {filterContent}
      </div>
    )}
  </div>
);
