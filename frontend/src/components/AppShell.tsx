import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useAuthStore, useErpCacheStore, useUIStore } from '@/stores';
import type { DashboardSummary } from '@/types/erp';
import { ErpIcon } from '@/components/ErpIcon';
import { FloatingSidebar } from '@/components/layout/FloatingSidebar';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const user = useAuthStore((s) => s.user);
  const menus = useAuthStore((s) => s.menus);
  const tcodes = useAuthStore((s) => s.tcodes);
  const hasTerminalAccess = useAuthStore((s) => s.hasTerminalAccess);

  const { allowedMenuIds, allowedRoutes } = useMemo(() => {
    const idSet = new Set<string>();
    const routeSet = new Set<string>();
    menus.forEach((group) => {
      idSet.add(group.id_menu);
      (group.children || []).forEach((child) => {
        idSet.add(child.id_menu);
        if (child.nm_folder && child.nm_folder !== '#') {
          routeSet.add(child.nm_folder);
        }
      });
    });
    return { allowedMenuIds: idSet, allowedRoutes: routeSet };
  }, [menus]);

  const permittedTCodes = useMemo(
    () => tcodes.filter((t) => allowedMenuIds.has(t.menu_id) && allowedRoutes.has(t.route)),
    [allowedMenuIds, allowedRoutes, tcodes]
  );

  const mobileOpen = useUIStore((s) => s.mobileOpen);
  const setMobileOpen = useUIStore((s) => s.setMobileOpen);
  const dashboardSummary = useErpCacheStore(
    (s) => (s.entries['/api/dashboard']?.data as DashboardSummary | undefined) ?? null
  );

  const location = useLocation();
  const navigate = useNavigate();

  const [tcodeInput, setTcodeInput] = useState('');
  const [tcodeError, setTcodeError] = useState<string | null>(null);
  const [searchExpanded, setSearchExpanded] = useState(false);
  const [tcodeOpen, setTcodeOpen] = useState(false);
  const [tcodeRect, setTcodeRect] = useState<{ top: number; left: number; width: number } | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifRect, setNotifRect] = useState<{ top: number; right: number } | null>(null);
  const tcodeInputRef = useRef<HTMLInputElement>(null);
  const tcodeWrapRef = useRef<HTMLFormElement>(null);
  const notifWrapRef = useRef<HTMLDivElement>(null);

  const openSearch = useCallback(() => {
    setSearchExpanded(true);
    setTcodeOpen(true);
    requestAnimationFrame(() => {
      tcodeInputRef.current?.focus();
    });
  }, []);

  const closeSearch = useCallback(() => {
    setTcodeOpen(false);
    setSearchExpanded(false);
    setTcodeError(null);
    tcodeInputRef.current?.blur();
  }, []);

  const updateTcodeRect = useCallback(() => {
    const el = tcodeWrapRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setTcodeRect({ top: r.bottom + 8, left: r.left, width: r.width });
  }, []);

  const updateNotifRect = useCallback(() => {
    const el = notifWrapRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setNotifRect({ top: r.bottom + 8, right: window.innerWidth - r.right });
  }, []);

  useEffect(() => {
    if (!tcodeOpen && !notifOpen) return;
    const onResizeOrScroll = () => {
      if (tcodeOpen) updateTcodeRect();
      if (notifOpen) updateNotifRect();
    };
    window.addEventListener('resize', onResizeOrScroll);
    window.addEventListener('scroll', onResizeOrScroll, true);

    let ro: ResizeObserver | null = null;
    if (tcodeOpen && tcodeWrapRef.current && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => updateTcodeRect());
      ro.observe(tcodeWrapRef.current);
    }

    return () => {
      window.removeEventListener('resize', onResizeOrScroll);
      window.removeEventListener('scroll', onResizeOrScroll, true);
      ro?.disconnect();
    };
  }, [tcodeOpen, notifOpen, updateTcodeRect, updateNotifRect]);

  const notifications = useMemo(() => {
    const items: Array<{ id: string; title: string; detail: string; route: string }> = [];
    if (dashboardSummary) {
      const approvalRoute = allowedRoutes.has('/myinboxapproval')
        ? '/myinboxapproval'
        : allowedRoutes.has('/dashboard/approvals')
          ? '/dashboard/approvals'
          : null;
      if (dashboardSummary.pending_approvals > 0 && approvalRoute) {
        items.push({
          id: 'approvals',
          title: `${dashboardSummary.pending_approvals} Persetujuan Menunggu`,
          detail: 'My Inbox Approval Center memerlukan keputusan Anda.',
          route: approvalRoute,
        });
      }
      const stockRoute = allowedRoutes.has('/stockoverview')
        ? '/stockoverview'
        : allowedRoutes.has('/wm/stock')
          ? '/wm/stock'
          : null;
      if (dashboardSummary.low_stock_count > 0 && stockRoute) {
        items.push({
          id: 'low-stock',
          title: `${dashboardSummary.low_stock_count} Material Di Bawah Reorder Point`,
          detail: 'Periksa stok gudang dan terbitkan Purchase Order.',
          route: stockRoute,
        });
      }
      const salesRoute = allowedRoutes.has('/salesorder')
        ? '/salesorder'
        : allowedRoutes.has('/sd')
          ? '/sd'
          : null;
      if (dashboardSummary.credit_warning_count > 0 && salesRoute) {
        items.push({
          id: 'credit',
          title: `${dashboardSummary.credit_warning_count} Pelanggan Mendekati Batas Kredit`,
          detail: 'Utilisasi piutang usaha >= 80% dari Credit Limit.',
          route: salesRoute,
        });
      }
    }
    return items;
  }, [allowedRoutes, dashboardSummary]);

  const filteredTCodes = useMemo(() => {
    const q = tcodeInput.trim().toLowerCase();
    if (!q) return permittedTCodes.slice(0, 8);
    return permittedTCodes
      .filter(
        (t) =>
          t.code.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.module.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [tcodeInput, permittedTCodes]);

  useEffect(() => {
    if (!tcodeOpen && !searchExpanded && !notifOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (
        (tcodeOpen || searchExpanded) &&
        !tcodeWrapRef.current?.contains(target) &&
        !target.closest('[data-header-tcode-portal="true"]')
      ) {
        closeSearch();
      }
      if (
        notifOpen &&
        !notifWrapRef.current?.contains(target) &&
        !target.closest('[data-header-notif-portal="true"]')
      ) {
        setNotifOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [tcodeOpen, searchExpanded, notifOpen, closeSearch]);

  // Derive active module & page breadcrumb from dynamic m_menu
  const activeBreadcrumb = useMemo(() => {
    for (const parent of menus) {
      const child = (parent.children || []).find((c) => c.nm_folder === location.pathname);
      if (child) {
        return {
          moduleName: parent.nm_menu,
          pageName: child.nm_menu,
          tcode: child.tcode,
        };
      }
    }
    return {
      moduleName: 'Naracore ERP',
      pageName: 'Workspace',
      tcode: undefined,
    };
  }, [location.pathname, menus]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openSearch();
      } else if (e.key === 'Escape') {
        if (mobileOpen) setMobileOpen(false);
        if (searchExpanded || tcodeOpen || tcodeError) closeSearch();
        if (notifOpen) setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, setMobileOpen, searchExpanded, tcodeError, tcodeOpen, notifOpen, openSearch, closeSearch]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, setMobileOpen]);

  const handleTCodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = tcodeInput.trim().toUpperCase();
    if (!code) return;
    const found = permittedTCodes.find((t) => t.code === code);
    if (!found) {
      setTcodeError(`T-Code "${code}" tidak tersedia untuk role ${user?.role || 'aktif'}`);
      return;
    }
    setTcodeInput('');
    closeSearch();
    navigate(found.route);
  };

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Desktop Floating Collapsible Liquid Glass Sidebar (z-40 sits above sticky header z-30 so protruding '>' toggle is never clipped) */}
      <div className="hidden lg:block pl-3 py-3 shrink-0 relative z-40">
        <FloatingSidebar />
      </div>

      {/* Mobile Slide-Over Drawer with Motion */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              aria-label="Tutup overlay navigasi"
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black/45 border-0"
            />
            <motion.div
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="relative z-10 h-full"
            >
              <FloatingSidebar isMobileDrawer onCloseMobile={() => setMobileOpen(false)} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Floating Liquid Glass Header Navbar aligned with top-3 sidebar */}
        <div className="sticky top-0 z-30 px-3 sm:px-5 pt-3 pb-1 pointer-events-none">
          <header className="pointer-events-auto relative min-h-[58px] rounded-2xl liquid-glass-header px-3 sm:px-4 py-2 flex items-center justify-between gap-3">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-6 top-0 h-px opacity-85 bg-gradient-to-r from-transparent via-white/95 dark:via-[#E0EDFE]/55 to-transparent"
            />
            {/* Left: Mobile Trigger + Dynamic ERP Breadcrumb */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Buka menu navigasi"
                className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-border bg-muted text-foreground hover:bg-accent hover:text-accent-foreground transition-colors shrink-0"
              >
                <ErpIcon name="menu" className="w-5 h-5" />
              </button>

              <nav aria-label="Breadcrumb" className="hidden xl:flex items-center gap-2 min-w-0 text-xs">
                <span className="text-muted-foreground font-medium truncate max-w-[180px]">
                  {activeBreadcrumb.moduleName}
                </span>
                <span aria-hidden="true" className="text-border font-semibold">/</span>
                <span className="font-semibold text-foreground truncate max-w-[200px]">
                  {activeBreadcrumb.pageName}
                </span>
                {activeBreadcrumb.tcode && (
                  <span className="px-1.5 py-0.5 rounded-md bg-accent text-accent-foreground font-mono-num text-xs font-semibold shrink-0">
                    {activeBreadcrumb.tcode}
                  </span>
                )}
              </nav>
            </div>

            {/* Right: Expandable Search Icon, Notifications & Icon-only Core Terminal */}
            <div className="flex items-center gap-2 shrink-0 ml-auto">
              {/* Smooth Expandable T-Code Search (Icon-only until clicked or Ctrl+K) */}
              <motion.form
                ref={tcodeWrapRef}
                onSubmit={handleTCodeSubmit}
                initial={false}
                animate={{
                  width: searchExpanded
                    ? typeof window !== 'undefined'
                      ? Math.min(380, Math.max(220, window.innerWidth - 156))
                      : 380
                    : 36,
                }}
                transition={{
                  type: 'spring',
                  stiffness: 380,
                  damping: 32,
                  mass: 0.75,
                }}
                onUpdate={() => {
                  if (tcodeOpen) updateTcodeRect();
                }}
                onAnimationComplete={() => {
                  if (searchExpanded) {
                    updateTcodeRect();
                    tcodeInputRef.current?.focus();
                  }
                }}
                className="relative h-9 flex items-center shrink-0"
              >
                <label htmlFor="tcode-quick-bar" className="sr-only">
                  Jalankan T-Code
                </label>
                <div
                  className={`relative flex items-center w-full h-9 rounded-xl border transition-colors overflow-hidden ${
                    searchExpanded
                      ? 'bg-muted border-border shadow-xs'
                      : 'bg-muted border-border hover:bg-accent hover:text-accent-foreground'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (!searchExpanded) {
                        openSearch();
                      } else {
                        tcodeInputRef.current?.focus();
                      }
                    }}
                    aria-label="Cari T-Code (Ctrl+K)"
                    aria-expanded={searchExpanded}
                    title="Cari T-Code (Ctrl+K)"
                    className="w-9 h-9 flex items-center justify-center shrink-0 text-foreground cursor-pointer bg-transparent border-0"
                  >
                    <ErpIcon name="search" className="w-4 h-4" />
                  </button>

                  <AnimatePresence initial={false}>
                    {searchExpanded && (
                      <motion.div
                        key="tcode-expanded-fields"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.16, ease: 'easeOut' }}
                        className="flex items-center flex-1 min-w-0 pr-1.5 gap-1.5"
                      >
                        <input
                          ref={tcodeInputRef}
                          id="tcode-quick-bar"
                          autoComplete="off"
                          value={tcodeInput}
                          onFocus={() => {
                            updateTcodeRect();
                            setTcodeOpen(true);
                          }}
                          onChange={(e) => {
                            setTcodeInput(e.target.value);
                            updateTcodeRect();
                            setTcodeOpen(true);
                            if (tcodeError) setTcodeError(null);
                          }}
                          placeholder="T-Code (ME21N, MIGO, FB50)..."
                          className="w-full min-w-0 h-8 bg-transparent border-0 outline-none font-mono-num text-xs text-foreground placeholder:font-sans placeholder:text-muted-foreground"
                        />
                        <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md bg-card border border-border font-mono-num text-[11px] text-muted-foreground shrink-0">
                          Ctrl K
                        </kbd>
                        <button
                          type="submit"
                          className="h-7 px-2.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-[var(--accent-hover)] transition-colors shrink-0"
                        >
                          Buka
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {tcodeError && searchExpanded && (
                  <span
                    role="alert"
                    className="absolute right-0 top-11 z-50 px-3 py-1.5 rounded-xl bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] border border-[var(--status-danger-border)] text-xs whitespace-nowrap shadow-md"
                  >
                    {tcodeError}
                  </span>
                )}
              </motion.form>

              {/* Notification Bell */}
              <div ref={notifWrapRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    updateNotifRect();
                    setNotifOpen((prev) => !prev);
                  }}
                  aria-label="Notifikasi ERP"
                  aria-expanded={notifOpen}
                  title="Notifikasi ERP"
                  className="relative w-9 h-9 rounded-xl border border-border bg-muted text-foreground flex items-center justify-center hover:bg-accent hover:text-accent-foreground transition-colors"
                >
                  <ErpIcon name="bell" className="w-4 h-4" />
                  {notifications.length > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[var(--status-danger-fg)] ring-2 ring-card"
                    />
                  )}
                </button>
              </div>

              {/* Icon-only Core Terminal Button (hidden when role lacks id_menu 11209) */}
              {hasTerminalAccess && (
                <Link
                  to="/basis/terminal"
                  aria-label="Buka Naracore Core Terminal (NARA_CMD)"
                  title="Core Terminal (NARA_CMD)"
                  className="w-9 h-9 rounded-xl border border-[var(--term-border)] bg-[var(--term-bg)] text-[var(--term-fg)] flex items-center justify-center no-underline hover:opacity-90 transition-opacity"
                >
                  <ErpIcon name="fa-terminal" className="w-4 h-4" />
                </Link>
              )}
            </div>
          </header>
        </div>

        <main className="flex-1 px-4 sm:px-6 pt-4 pb-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Portal-rendered Liquid Glass T-Code Search Dropdown (matches sidebar flyout blur) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {tcodeOpen && tcodeRect && (
              <motion.div
                data-header-tcode-portal="true"
                initial={{ opacity: 0, y: -6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.97 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  position: 'fixed',
                  top: tcodeRect.top,
                  left: tcodeRect.left,
                  width: tcodeRect.width,
                }}
                className="z-[110] rounded-2xl liquid-glass-sidebar text-card-foreground p-2"
              >
                <div className="px-2.5 py-1.5 flex items-center justify-between gap-2 border-b border-border/80">
                  <span className="text-xs font-semibold text-foreground truncate">
                    {tcodeInput.trim() ? `Hasil T-Code (${filteredTCodes.length})` : 'Daftar T-Code Populer'}
                  </span>
                  <span className="px-1.5 py-0.5 rounded-md bg-accent text-accent-foreground font-mono-num text-xs font-semibold shrink-0">
                    {filteredTCodes.length}
                  </span>
                </div>
                {filteredTCodes.length === 0 ? (
                  <div className="px-2.5 py-3 text-xs text-muted-foreground text-center">
                    Tidak ada T-Code cocok dengan "{tcodeInput}".
                  </div>
                ) : (
                  <ul className="list-none m-0 p-0 pt-1.5 max-h-64 overflow-y-auto sidebar-scroll space-y-0.5">
                    {filteredTCodes.map((tc, idx) => {
                      const dotColors = ['bg-[#3B82F6]', 'bg-[#10B981]', 'bg-[#F59E0B]', 'bg-[#8B5CF6]'];
                      return (
                        <li key={tc.code}>
                          <button
                            type="button"
                            onClick={() => {
                              setTcodeInput('');
                              closeSearch();
                              navigate(tc.route);
                            }}
                            className="w-full min-h-[34px] px-2.5 py-1.5 rounded-lg text-left flex items-center justify-between gap-2 text-xs text-[var(--ink-secondary)] hover:bg-accent hover:text-accent-foreground transition-colors"
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColors[idx % dotColors.length]}`} />
                              <span className="truncate font-medium text-foreground">{tc.description}</span>
                            </span>
                            <span className="font-mono-num text-xs text-muted-foreground shrink-0">
                              {tc.code}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Portal-rendered Liquid Glass Notification Dropdown (matches sidebar flyout blur) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {notifOpen && notifRect && (
              <motion.div
                data-header-notif-portal="true"
                initial={{ opacity: 0, y: -6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.97 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  position: 'fixed',
                  top: notifRect.top,
                  right: notifRect.right,
                }}
                className="z-[110] w-72 sm:w-80 rounded-2xl liquid-glass-sidebar text-card-foreground p-2"
              >
                <div className="px-2.5 py-1.5 flex items-center justify-between border-b border-border/80">
                  <span className="text-xs font-semibold text-foreground">Notifikasi ERP</span>
                  <span className="px-1.5 py-0.5 rounded-md bg-accent text-accent-foreground font-mono-num text-xs font-semibold">
                    {notifications.length}
                  </span>
                </div>
                {notifications.length === 0 ? (
                  <div className="px-2.5 py-4 text-xs text-muted-foreground text-center">
                    Tidak ada peringatan operasional saat ini.
                  </div>
                ) : (
                  <ul className="list-none m-0 p-0 pt-1.5 space-y-0.5">
                    {notifications.map((n, idx) => {
                      const dotColors = ['bg-[#F59E0B]', 'bg-[#EF4444]', 'bg-[#3B82F6]'];
                      return (
                        <li key={n.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              navigate(n.route);
                            }}
                            className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-accent hover:text-accent-foreground transition-colors"
                          >
                            <div className="flex items-center gap-2">
                              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColors[idx % dotColors.length]}`} />
                              <span className="text-xs font-semibold text-foreground">{n.title}</span>
                            </div>
                            <div className="text-xs text-muted-foreground mt-0.5 pl-3.5">{n.detail}</div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
};
