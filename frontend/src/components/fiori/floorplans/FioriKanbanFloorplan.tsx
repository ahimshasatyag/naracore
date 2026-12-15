import React from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';

export interface KanbanCardItem {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  amountLabel?: string;
  metaText?: string;
  status: string;
  actionRoute?: string;
  actionLabel?: string;
}

export interface KanbanColumn {
  key: string;
  title: string;
  items: KanbanCardItem[];
}

interface Props {
  title: string;
  subtitle: string;
  tcode: string;
  columns: KanbanColumn[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  primaryLink?: { label: string; route: string };
}

export const FioriKanbanFloorplan: React.FC<Props> = ({
  title,
  subtitle,
  tcode,
  columns,
  loading,
  error,
  onRetry,
  primaryLink,
}) => {
  return (
    <div className="space-y-5">
      {primaryLink && (
        <div className="flex justify-end">
          <Link
            to={primaryLink.route}
            className="inline-flex items-center px-3.5 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold no-underline hover:bg-[var(--accent-hover)] shrink-0"
          >
            {primaryLink.label}
          </Link>
        </div>
      )}

      {loading && <LoadingSkeleton rows={4} />}
      {!loading && error && <ErrorState message={error} onRetry={onRetry} />}

      {!loading && !error && (
        <div
          className={`grid grid-cols-1 gap-4 ${
            columns.length === 4 ? 'md:grid-cols-2 xl:grid-cols-4' : 'md:grid-cols-3'
          }`}
        >
          {columns.map((col) => (
            <section
              key={col.key}
              aria-label={col.title}
              className="rounded-xl border border-border bg-muted/40 p-3 space-y-3 flex flex-col"
            >
              <header className="flex items-center justify-between px-1">
                <h2 className="text-sm font-semibold text-foreground m-0">{col.title}</h2>
                <span className="px-2 py-0.5 rounded-full bg-card border border-border font-mono-num text-xs font-semibold">
                  {col.items.length}
                </span>
              </header>

              <div className="space-y-2.5 flex-1">
                {col.items.length === 0 ? (
                  <div className="p-4 rounded-lg border border-dashed border-border text-center text-xs text-muted-foreground">
                    Tidak ada dokumen pada tahap ini
                  </div>
                ) : (
                  col.items.map((item) => (
                    <Card key={item.id} className="p-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-num text-xs font-semibold text-primary">{item.code}</span>
                        <StatusBadge status={item.status} />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-foreground">{item.title}</div>
                        <div className="text-xs text-muted-foreground">{item.subtitle}</div>
                      </div>
                      {(item.amountLabel || item.metaText) && (
                        <div className="pt-2 border-t border-border flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono-num font-semibold text-foreground">{item.amountLabel || ''}</span>
                          <span className="text-muted-foreground">{item.metaText || ''}</span>
                        </div>
                      )}
                      {item.actionRoute && item.actionLabel && (
                        <Link
                          to={item.actionRoute}
                          className="inline-block text-xs font-semibold text-primary no-underline hover:underline pt-1"
                        >
                          {item.actionLabel}
                        </Link>
                      )}
                    </Card>
                  ))
                )}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
