import React, { lazy, useEffect, useMemo } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store/useAuthStore';
import { useErpStore } from '@/store/useErpStore';
import type { PageMode } from '@/types/crud.types';

const featurePageModules = import.meta.glob<{ default: React.ComponentType }>(
  '../features/*/*/pages/*.tsx'
);

interface FolderPageSet {
  list?: string;
  create?: string;
  detail?: string;
}

const folderIndex = new Map<string, FolderPageSet>();

Object.keys(featurePageModules).forEach((path) => {
  const match = path.match(/^\.\.\/features\/[^/]+\/([^/]+)\/pages\/([^/]+)\.tsx$/);
  if (!match) return;
  const [, folder, fileName] = match;
  const entry = folderIndex.get(folder) || {};
  if (
    fileName === 'ListPage' ||
    fileName === 'LaunchpadPage' ||
    fileName === 'KpiDashboardPage' ||
    fileName === 'MonitorPage' ||
    fileName === 'StatementsPage' ||
    fileName === 'TerminalPage'
  ) {
    entry.list = path;
  } else if (fileName === 'CreatePage') {
    entry.create = path;
  } else if (fileName === 'DetailEditPage') {
    entry.detail = path;
  }
  folderIndex.set(folder, entry);
});

const lazyCache = new Map<string, React.LazyExoticComponent<React.ComponentType>>();

function getLazyModule(modulePath?: string) {
  if (!modulePath) return null;
  const loader = featurePageModules[modulePath];
  if (!loader) return null;
  let comp = lazyCache.get(modulePath);
  if (!comp) {
    comp = lazy(loader);
    lazyCache.set(modulePath, comp);
  }
  return comp;
}

function parseRoute(pathname: string): { folder: string; mode: PageMode; docId?: string } {
  const segments = pathname.replace(/^\/+/, '').split('/').filter(Boolean);
  if (segments.length === 0 || segments[0] === 'dashboard') {
    return { folder: 'fiorilaunchpad', mode: 'list' };
  }
  if (pathname === '/basis/terminal' || segments[0] === 'systemterminal') {
    return { folder: 'systemterminal', mode: 'list' };
  }
  const folder = segments[0].toLowerCase();
  if (segments.length === 1) {
    return { folder, mode: 'list' };
  }
  if (segments[1].toLowerCase() === 'create') {
    return { folder, mode: 'create' };
  }
  return { folder, mode: 'detail', docId: segments.slice(1).join('/') };
}

export const ModuleRegistry: React.FC = () => {
  const location = useLocation();
  const menus = useAuthStore((s) => s.menus);
  const openTab = useErpStore((s) => s.openTab);

  const parsed = useMemo(() => parseRoute(location.pathname), [location.pathname]);

  const menuTitle = useMemo(() => {
    for (const parent of menus) {
      const child = (parent.children || []).find((c) => c.nm_folder === `/${parsed.folder}`);
      if (child) return child.nm_menu;
    }
    return parsed.folder;
  }, [menus, parsed.folder]);

  useEffect(() => {
    const labelSuffix =
      parsed.mode === 'create' ? ' (Baru)' : parsed.mode === 'detail' && parsed.docId ? ` (${parsed.docId})` : '';
    openTab({
      id: location.pathname,
      folder: parsed.folder,
      title: `${menuTitle}${labelSuffix}`,
      route: location.pathname,
      mode: parsed.mode,
      docId: parsed.docId,
    });
  }, [location.pathname, menuTitle, openTab, parsed.docId, parsed.folder, parsed.mode]);

  const pageSet = folderIndex.get(parsed.folder);
  const targetPath =
    parsed.mode === 'create'
      ? pageSet?.create ?? pageSet?.list
      : parsed.mode === 'detail'
        ? pageSet?.detail ?? pageSet?.list
        : pageSet?.list;

  const ResolvedPage = getLazyModule(targetPath);

  if (!ResolvedPage) {
    if (location.pathname !== '/fiorilaunchpad') {
      return <Navigate to="/fiorilaunchpad" replace />;
    }
    return (
      <div className="max-w-xl mx-auto py-10 space-y-4">
        <div role="alert" className="rounded-2xl border border-border bg-card p-5 space-y-2">
          <h1 className="text-base font-semibold m-0">Halaman Modul Tidak Ditemukan</h1>
          <p className="text-sm text-muted-foreground m-0">
            Rute <span className="font-mono-num font-semibold">{location.pathname}</span> belum terdaftar di folder features.
          </p>
        </div>
        <Link to="/fiorilaunchpad" className="text-xs font-semibold text-primary no-underline hover:underline">
          Kembali ke Fiori Launchpad
        </Link>
      </div>
    );
  }

  return <ResolvedPage />;
};
