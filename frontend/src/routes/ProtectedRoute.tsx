import React, { useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store/useAuthStore';

export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const menus = useAuthStore((s) => s.menus);
  const user = useAuthStore((s) => s.user);
  const hasTerminalAccess = useAuthStore((s) => s.hasTerminalAccess);

  const allowedFolders = useMemo(() => {
    const set = new Set<string>(['', 'dashboard', 'fiorilaunchpad']);
    if (hasTerminalAccess) {
      set.add('basis');
      set.add('systemterminal');
    }
    menus.forEach((group) => {
      (group.children || []).forEach((child) => {
        if (child.nm_folder && child.nm_folder !== '#') {
          set.add(child.nm_folder.replace(/^\/+/, '').toLowerCase());
        }
      });
    });
    return set;
  }, [hasTerminalAccess, menus]);

  const baseSegment = location.pathname.replace(/^\/+/, '').split('/')[0]?.toLowerCase() || '';
  const isTerminalPath = location.pathname === '/basis/terminal' || baseSegment === 'systemterminal';

  if (menus.length > 0 && ((isTerminalPath && !hasTerminalAccess) || !allowedFolders.has(baseSegment))) {
    return (
      <div className="max-w-xl mx-auto py-10 space-y-4">
        <div
          role="alert"
          className="rounded-2xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-5 space-y-2"
        >
          <h1 className="text-base font-semibold text-[var(--status-danger-fg)] m-0">
            Akses Modul Ditolak (RBAC)
          </h1>
          <p className="text-sm text-[var(--status-danger-fg)] m-0">
            Role aktif ({user?.role}) tidak memiliki izin akses untuk rute{' '}
            <span className="font-mono-num font-semibold">{location.pathname}</span>.
          </p>
        </div>
        <Link
          to="/fiorilaunchpad"
          className="inline-flex items-center min-h-[38px] px-4 rounded-xl bg-primary text-primary-foreground text-xs font-semibold no-underline hover:bg-[var(--accent-hover)]"
        >
          Kembali ke Fiori Launchpad
        </Link>
      </div>
    );
  }

  return <>{children}</>;
};
