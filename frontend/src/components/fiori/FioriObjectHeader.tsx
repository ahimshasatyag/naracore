import React from 'react';
import { Link } from 'react-router-dom';
import type { ViewMode } from '@/types/crud.types';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/UiStates';

interface FioriObjectHeaderProps {
  docNo: string;
  title: string;
  subtitle?: string;
  status?: string;
  backRoute: string;
  backLabel?: string;
  mode: ViewMode;
  onToggleMode?: () => void;
  onSave?: () => void;
  saving?: boolean;
  extraActions?: React.ReactNode;
}

export const FioriObjectHeader: React.FC<FioriObjectHeaderProps> = ({
  docNo,
  title,
  subtitle,
  status,
  backRoute,
  backLabel = 'Kembali ke Daftar',
  mode,
  onToggleMode,
  onSave,
  saving = false,
  extraActions,
}) => (
  <div className="rounded-xl border border-border bg-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
    <div className="space-y-1 min-w-0">
      <div className="flex items-center gap-2 flex-wrap">
        <Link
          to={backRoute}
          className="text-xs font-medium text-primary no-underline hover:underline"
        >
          {backLabel}
        </Link>
        <span className="text-xs text-muted-foreground">/</span>
        <span className="font-mono-num text-xs font-semibold text-foreground">{docNo}</span>
        {status && <StatusBadge status={status} />}
      </div>
      <h1 className="text-lg font-semibold tracking-tight text-foreground m-0 truncate">{title}</h1>
      {subtitle && <p className="text-xs text-[var(--ink-secondary)] m-0">{subtitle}</p>}
    </div>

    <div className="flex items-center gap-2 shrink-0 flex-wrap">
      {extraActions}
      {onToggleMode && (
        <Button type="button" variant="outline" size="sm" onClick={onToggleMode}>
          {mode === 'view' ? 'Mode Ubah' : 'Batal Ubah'}
        </Button>
      )}
      {mode === 'edit' && onSave && (
        <Button type="button" size="sm" disabled={saving} onClick={onSave}>
          {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
        </Button>
      )}
    </div>
  </div>
);
