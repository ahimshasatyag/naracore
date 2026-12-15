import React from 'react';
import { Alert, Skeleton } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const s = status.toUpperCase();
  let variant: 'success' | 'warning' | 'destructive' | 'info' = 'info';
  if (['APPROVED', 'RELEASED', 'BILLED', 'COMPLETED', 'ACTIVE', 'CLOSED', 'GR', 'CONNECTED'].includes(s)) {
    variant = 'success';
  } else if (['PENDING', 'OPEN', 'IN_PROGRESS', 'CONFIRMED', 'TRANSFER', 'ASSIGNED'].includes(s)) {
    variant = 'warning';
  } else if (['REJECTED', 'CANCELLED', 'CREDIT_HOLD', 'NCR_HOLD', 'GI', 'DISCONNECTED'].includes(s)) {
    variant = 'destructive';
  }
  return <Badge variant={variant}>{status}</Badge>;
};

export const PageHeader: React.FC<{
  title: string;
  subtitle: string;
  tcode?: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, tcode, actions }) => (
  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-border">
    <div>
      <div className="flex items-center gap-2.5 flex-wrap">
        <h1 className="text-[1.375rem] font-semibold tracking-[-0.02em] text-foreground m-0">
          {title}
        </h1>
        {tcode && (
          <Badge variant="secondary" className="font-mono-num font-medium">
            {tcode}
          </Badge>
        )}
      </div>
      <p className="text-sm text-[var(--ink-secondary)] mt-1 mb-0 max-w-[72ch]">{subtitle}</p>
    </div>
    {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
  </div>
);

export const LoadingSkeleton: React.FC<{ rows?: number }> = ({ rows = 4 }) => (
  <div className="space-y-3 py-4" role="status" aria-label="Memuat data">
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-24 rounded-lg" />
      ))}
    </div>
    <div className="rounded-lg border border-border bg-card p-4 space-y-2.5">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-9" />
      ))}
    </div>
  </div>
);

export const ErrorState: React.FC<{
  title?: string;
  message: string;
  onRetry?: () => void;
}> = ({ title = 'Gagal Memuat Data Modul', message, onRetry }) => (
  <Alert
    role="alert"
    variant="destructive"
    className="rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
  >
    <div className="flex items-start gap-3">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.85}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-5 h-5 shrink-0 mt-0.5"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
      <div>
        <h2 className="text-sm font-semibold m-0">{title}</h2>
        <p className="text-sm mt-1 mb-0">{message}</p>
      </div>
    </div>
    {onRetry && (
      <Button type="button" variant="destructive" onClick={onRetry} className="shrink-0">
        Muat Ulang
      </Button>
    )}
  </Alert>
);

export const EmptyState: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-muted/60 p-8 text-center flex flex-col items-center justify-center gap-2">
    <div className="w-10 h-10 rounded-xl bg-background border border-border flex items-center justify-center text-muted-foreground mb-1">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-5 h-5"
        aria-hidden="true"
      >
        <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
        <path d="m3.3 7 8.7 5 8.7-5" />
        <path d="M12 22V12" />
      </svg>
    </div>
    <p className="text-sm font-semibold text-foreground m-0">{title}</p>
    <p className="text-sm text-[var(--ink-secondary)] max-w-md m-0">{description}</p>
    {action && <div className="mt-2">{action}</div>}
  </div>
);
