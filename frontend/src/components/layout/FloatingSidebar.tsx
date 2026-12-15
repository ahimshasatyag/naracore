import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useAuthStore, useErpCacheStore, useUIStore } from '@/stores';
import type { MenuItem } from '@/types/erp';
import { cn } from '@/lib/utils';
import { animateThemeToggle } from '@/lib/theme-transition';
import { ErpIcon } from '@/components/ErpIcon';
import naraCoreBlueLogo from '@/assets/logo/NaraCoreBlueLogo.png';
import naraCoreWhiteLogo from '@/assets/logo/NaraCoreWhiteLogo.png';

interface FloatingSidebarProps {
  isMobileDrawer?: boolean;
  onCloseMobile?: () => void;
}

const SIDEBAR_SPRING = { type: 'spring' as const, stiffness: 380, damping: 34, mass: 0.85 };
const FAST_EASE = { duration: 0.18, ease: [0.16, 1, 0.3, 1] as const };

function getSectionBucket(idMenu: string): 'GENERAL' | 'OPERATIONS' | 'FINANCE & BASIS' {
  if (idMenu === '101') return 'GENERAL';
  if (['102', '103', '104', '105', '106', '107', '108'].includes(idMenu)) return 'OPERATIONS';
  return 'FINANCE & BASIS';
}

function getSubDotClass(index: number): string {
  const palette = [
    'bg-[#3B82F6]',
    'bg-[#10B981]',
    'bg-[#F59E0B]',
    'bg-[#8B5CF6]',
  ];
  return palette[index % palette.length];
}

export const FloatingSidebar: React.FC<FloatingSidebarProps> = ({
  isMobileDrawer = false,
  onCloseMobile,
}) => {
  const user = useAuthStore((s) => s.user);
  const menus = useAuthStore((s) => s.menus);
  const supabaseLinked = useAuthStore((s) => s.supabaseLinked);
  const signOut = useAuthStore((s) => s.signOut);
  const invalidateCache = useErpCacheStore((s) => s.invalidate);

  const theme = useUIStore((s) => s.theme);
  const toggleTheme = useUIStore((s) => s.toggleTheme);
  const sidebarCollapsed = useUIStore((s) => s.sidebarCollapsed);
  const toggleSidebarCollapsed = useUIStore((s) => s.toggleSidebarCollapsed);
  const setSidebarCollapsed = useUIStore((s) => s.setSidebarCollapsed);
  const menuQuery = useUIStore((s) => s.menuQuery);
  const setMenuQuery = useUIStore((s) => s.setMenuQuery);
  const expandedGroups = useUIStore((s) => s.expandedGroups);
  const toggleGroup = useUIStore((s) => s.toggleGroup);
  const initExpandedGroups = useUIStore((s) => s.initExpandedGroups);

  const location = useLocation();
  const navigate = useNavigate();
  const searchRef = useRef<HTMLInputElement>(null);

  const collapsed = isMobileDrawer ? false : sidebarCollapsed;
  const [hoveredMenu, setHoveredMenu] = useState<{
    group: MenuItem;
    top: number;
    left: number;
  } | null>(null);
  const hoverCloseTimer = useRef<number | null>(null);
  const [drillGroup, setDrillGroup] = useState<MenuItem | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [floatingSearchAnchor, setFloatingSearchAnchor] = useState<{
    top: number;
    left: number;
  } | null>(null);
  const collapsedSearchBtnRef = useRef<HTMLButtonElement>(null);
  const floatingSearchInputRef = useRef<HTMLInputElement>(null);
  const expandedSearchWrapRef = useRef<HTMLDivElement>(null);

  const clearHoverTimer = useCallback(() => {
    if (hoverCloseTimer.current !== null) {
      window.clearTimeout(hoverCloseTimer.current);
      hoverCloseTimer.current = null;
    }
  }, []);

  const openFloatingMenu = useCallback(
    (group: MenuItem, el: HTMLElement) => {
      if (!collapsed) return;
      clearHoverTimer();
      const rect = el.getBoundingClientRect();
      const clampedTop = Math.min(Math.max(rect.top, 16), window.innerHeight - 160);
      setHoveredMenu({
        group,
        top: clampedTop,
        left: rect.right + 12,
      });
    },
    [clearHoverTimer, collapsed]
  );

  const scheduleCloseFloating = useCallback(() => {
    clearHoverTimer();
    hoverCloseTimer.current = window.setTimeout(() => {
      setHoveredMenu(null);
    }, 140);
  }, [clearHoverTimer]);

  useEffect(() => {
    if (!collapsed) {
      clearHoverTimer();
      setHoveredMenu(null);
    }
    return () => clearHoverTimer();
  }, [clearHoverTimer, collapsed]);

  useEffect(() => {
    if (menus.length === 0) return;
    const activeParent = menus.find((m) =>
      (m.children || []).some((c) => c.nm_folder === location.pathname)
    );
    initExpandedGroups([activeParent ? activeParent.id_menu : menus[0].id_menu]);
  }, [initExpandedGroups, location.pathname, menus]);

  // Flat searchable list of all leaf ERP menu items for instant search dropdown
  const searchableItems = useMemo(() => {
    const list: Array<{
      id_menu: string;
      nm_menu: string;
      nm_folder: string;
      tcode?: string;
      parentName: string;
    }> = [];
    menus.forEach((group) => {
      (group.children || []).forEach((child) => {
        list.push({
          id_menu: child.id_menu,
          nm_menu: child.nm_menu,
          nm_folder: child.nm_folder,
          tcode: child.tcode,
          parentName: group.nm_menu,
        });
      });
    });
    const q = menuQuery.trim().toLowerCase();
    if (!q) return list.slice(0, 7);
    return list
      .filter(
        (item) =>
          item.nm_menu.toLowerCase().includes(q) ||
          item.parentName.toLowerCase().includes(q) ||
          (item.tcode || '').toLowerCase().includes(q) ||
          item.id_menu.includes(q)
      )
      .slice(0, 8);
  }, [menus, menuQuery]);

  const openCollapsedSearch = useCallback(() => {
    const btn = collapsedSearchBtnRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    setHoveredMenu(null);
    setFloatingSearchAnchor({ top: rect.top, left: rect.right + 12 });
    setSearchOpen(true);
    window.setTimeout(() => floatingSearchInputRef.current?.focus(), 40);
  }, []);

  // Close floating/expanded search dropdown on outside click
  useEffect(() => {
    if (!searchOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('[data-floating-search-panel="true"]')) return;
      if (collapsedSearchBtnRef.current?.contains(target)) return;
      if (expandedSearchWrapRef.current?.contains(target)) return;
      setSearchOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [searchOpen]);

  // Shortcut "/" focuses sidebar search (or opens floating search when collapsed)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        e.preventDefault();
        if (collapsed) {
          openCollapsedSearch();
        } else {
          setSearchOpen(true);
          searchRef.current?.focus();
        }
      } else if (e.key === 'Escape') {
        if (searchOpen) setSearchOpen(false);
        if (drillGroup) setDrillGroup(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [collapsed, drillGroup, openCollapsedSearch, searchOpen]);

  const filteredMenus = useMemo(() => {
    const q = menuQuery.trim().toLowerCase();
    if (!q) return menus;
    return menus
      .map((group) => {
        const groupMatch = group.nm_menu.toLowerCase().includes(q) || group.id_menu.includes(q);
        const matchingChildren = (group.children || []).filter(
          (c) =>
            c.nm_menu.toLowerCase().includes(q) ||
            (c.tcode || '').toLowerCase().includes(q) ||
            c.id_menu.includes(q)
        );
        if (groupMatch) return group;
        if (matchingChildren.length > 0) return { ...group, children: matchingChildren };
        return null;
      })
      .filter(Boolean) as MenuItem[];
  }, [menus, menuQuery]);

  const groupedSections = useMemo(() => {
    const sections: Array<{ label: string; items: MenuItem[] }> = [
      { label: 'GENERAL', items: [] },
      { label: 'OPERATIONS', items: [] },
      { label: 'FINANCE & BASIS', items: [] },
    ];
    filteredMenus.forEach((m) => {
      const bucket = getSectionBucket(m.id_menu);
      const target = sections.find((s) => s.label === bucket);
      if (target) target.items.push(m);
    });
    return sections.filter((s) => s.items.length > 0);
  }, [filteredMenus]);

  const isGroupActive = (group: MenuItem) =>
    (group.children || []).some((c) => c.nm_folder === location.pathname);

  const handleGroupClick = (group: MenuItem) => {
    const kids = group.children || [];
    if (collapsed) {
      if (kids.length === 1) {
        navigate(kids[0].nm_folder);
      } else if (kids.length > 1) {
        setSidebarCollapsed(false);
        setDrillGroup(group);
      }
      return;
    }
    if (kids.length === 1) {
      navigate(kids[0].nm_folder);
      return;
    }
    toggleGroup(group.id_menu);
  };

  const userInitials = useMemo(() => {
    if (!user?.full_name) return 'NC';
    const parts = user.full_name.trim().split(/\s+/);
    return (parts[0]?.[0] || 'N') + (parts[1]?.[0] || 'C');
  }, [user]);

  return (
    <MotionConfig reducedMotion="user">
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 68 : 276 }}
        transition={SIDEBAR_SPRING}
        aria-label="Navigasi Utama Naracore ERP"
        className={cn(
          'relative flex flex-col select-none shrink-0 overflow-visible',
          'rounded-[24px] liquid-glass-sidebar',
          isMobileDrawer ? 'h-full w-[280px] rounded-l-none' : 'h-[calc(100vh-24px)] sticky top-3'
        )}
      >
        {/* Liquid Glass specular top-edge sheen & ambient palette refraction */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[24px] overflow-hidden"
        >
          <div
            className="absolute inset-x-4 top-0 h-px opacity-85"
            style={{
              background:
                theme === 'dark'
                  ? 'linear-gradient(90deg, transparent 0%, rgba(224,237,254,0.55) 50%, transparent 100%)'
                  : 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.98) 50%, transparent 100%)',
            }}
          />
          <div
            className="absolute -bottom-16 -left-10 w-56 h-56 rounded-full opacity-40 dark:opacity-60 blur-2xl"
            style={{
              background:
                theme === 'dark'
                  ? 'radial-gradient(circle, rgba(9,7,79,0.9) 0%, rgba(0,3,33,0) 72%)'
                  : 'radial-gradient(circle, rgba(224,237,254,0.98) 0%, rgba(224,237,254,0) 72%)',
            }}
          />
          <div
            className="absolute -top-12 -left-12 w-36 h-36 rounded-full opacity-30 dark:opacity-45 blur-2xl"
            style={{
              background:
                theme === 'dark'
                  ? 'radial-gradient(circle, rgba(9,7,79,0.75) 0%, rgba(0,3,33,0) 70%)'
                  : 'radial-gradient(circle, rgba(224,237,254,0.9) 0%, rgba(224,237,254,0) 70%)',
            }}
          />
        </div>

        {/* Protruding Edge Expand Toggle (Collapsed Desktop State) */}
        {!isMobileDrawer && collapsed && (
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={FAST_EASE}
            onClick={toggleSidebarCollapsed}
            aria-label="Perluas sidebar navigasi"
            className="absolute -right-3.5 top-5 z-50 w-7 h-7 rounded-full border border-border bg-card text-foreground shadow-md flex items-center justify-center hover:bg-accent hover:text-accent-foreground transition-colors"
          >
            <ErpIcon name="chevron-right" className="w-3.5 h-3.5" />
          </motion.button>
        )}

        {/* 1. Header / Brand Row */}
        <div
          className={cn(
            'relative z-10 flex items-center shrink-0 pt-4 pb-3',
            collapsed ? 'justify-center px-2' : 'justify-between px-4'
          )}
        >
          <Link
            to="/dashboard"
            onClick={() => {
              setDrillGroup(null);
              onCloseMobile?.();
            }}
            className="flex items-center gap-2.5 no-underline text-foreground min-w-0"
          >
            <span className="w-9 h-9 rounded-xl bg-muted/80 border border-border/80 flex items-center justify-center p-1 shrink-0 shadow-sm overflow-hidden">
              <AnimatePresence mode="wait" initial={false}>
                <motion.img
                  key={theme}
                  src={theme === 'dark' ? naraCoreWhiteLogo : naraCoreBlueLogo}
                  alt="Naracore ERP"
                  width={28}
                  height={28}
                  initial={{ opacity: 0, scale: 0.82, rotate: -10 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  exit={{ opacity: 0, scale: 0.82, rotate: 10 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="w-7 h-7 object-contain"
                />
              </AnimatePresence>
            </span>
            <AnimatePresence initial={false}>
              {!collapsed && (
                <motion.div
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -6 }}
                  transition={FAST_EASE}
                  className="leading-tight min-w-0 overflow-hidden"
                >
                  <span className="block text-sm font-semibold tracking-[-0.01em] truncate">
                    Naracore
                  </span>
                  <span className="block text-xs text-muted-foreground truncate">
                    ERP workspace
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </Link>

          {!collapsed && !isMobileDrawer && (
            <button
              type="button"
              onClick={toggleSidebarCollapsed}
              aria-label="Ciutkan sidebar ke mode ikon"
              className="w-8 h-8 rounded-lg border border-border bg-muted/80 text-muted-foreground flex items-center justify-center hover:bg-accent hover:text-accent-foreground transition-colors shrink-0"
            >
              <ErpIcon name="chevron-left" className="w-4 h-4" />
            </button>
          )}

          {isMobileDrawer && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Tutup menu navigasi"
              className="min-w-[44px] min-h-[44px] rounded-lg flex items-center justify-center text-muted-foreground hover:bg-foreground/5"
            >
              <ErpIcon name="close" className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* 2. Search Bar (Recessed Pill + instant dropdown when expanded, floating search popover when collapsed) */}
        <div className={cn('relative z-20 pb-3 shrink-0', collapsed ? 'px-3' : 'px-3.5')}>
          {collapsed ? (
            <button
              ref={collapsedSearchBtnRef}
              type="button"
              onClick={() => (searchOpen ? setSearchOpen(false) : openCollapsedSearch())}
              aria-label="Cari modul atau T-Code"
              aria-expanded={searchOpen}
              className={cn(
                'w-10 h-10 mx-auto rounded-xl border flex items-center justify-center transition-colors',
                searchOpen
                  ? 'bg-accent text-accent-foreground border-[var(--accent-border)]'
                  : 'bg-muted border-border text-muted-foreground hover:bg-accent hover:text-accent-foreground'
              )}
            >
              <ErpIcon name="search" className="w-4 h-4" />
            </button>
          ) : (
            <div ref={expandedSearchWrapRef} className="relative">
              <div className="relative flex items-center">
                <label htmlFor="floating-sidebar-search" className="sr-only">
                  Cari modul atau T-Code
                </label>
                <span className="pointer-events-none absolute left-3 text-muted-foreground">
                  <ErpIcon name="search" className="w-4 h-4" />
                </span>
                <input
                  ref={searchRef}
                  id="floating-sidebar-search"
                  type="search"
                  value={menuQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setMenuQuery(e.target.value);
                    setSearchOpen(true);
                    if (drillGroup) setDrillGroup(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && searchableItems.length > 0) {
                      e.preventDefault();
                      navigate(searchableItems[0].nm_folder);
                      setMenuQuery('');
                      setSearchOpen(false);
                      onCloseMobile?.();
                    }
                  }}
                  placeholder="Search..."
                  className="w-full h-10 pl-9 pr-9 rounded-xl bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground"
                />
                <kbd className="pointer-events-none absolute right-2.5 px-1.5 py-0.5 rounded bg-card border border-border font-mono-num text-xs text-muted-foreground">
                  /
                </kbd>
              </div>

              {/* Instant Search Dropdown when Expanded */}
              <AnimatePresence>
                {searchOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -4, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.98 }}
                    transition={FAST_EASE}
                    className="absolute left-0 right-0 top-11 z-50 rounded-2xl liquid-glass-popover p-1.5"
                  >
                    <div className="px-2.5 py-1 text-xs font-semibold text-muted-foreground border-b border-border/70">
                      {menuQuery.trim() ? `Hasil pencarian (${searchableItems.length})` : 'Akses Cepat Modul & T-Code'}
                    </div>
                    {searchableItems.length === 0 ? (
                      <div className="px-2.5 py-3 text-xs text-muted-foreground text-center">
                        Tidak ditemukan modul untuk "{menuQuery}".
                      </div>
                    ) : (
                      <ul className="list-none m-0 p-0 pt-1 max-h-60 overflow-y-auto sidebar-scroll space-y-0.5">
                        {searchableItems.map((item) => (
                          <li key={item.id_menu}>
                            <button
                              type="button"
                              onClick={() => {
                                navigate(item.nm_folder);
                                setMenuQuery('');
                                setSearchOpen(false);
                                onCloseMobile?.();
                              }}
                              className="w-full px-2.5 py-2 rounded-lg text-left flex items-center justify-between gap-2 hover:bg-accent hover:text-accent-foreground transition-colors"
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-foreground truncate">{item.nm_menu}</div>
                                <div className="text-xs text-muted-foreground truncate">{item.parentName}</div>
                              </div>
                              {item.tcode && (
                                <span className="px-1.5 py-0.5 rounded bg-muted font-mono-num text-xs font-semibold text-muted-foreground shrink-0">
                                  {item.tcode}
                                </span>
                              )}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* 3. Main Navigation Body with Cult-UI / Animate-UI Drill-Down Cross-Slide */}
        <div
          onScroll={() => {
            if (hoveredMenu) setHoveredMenu(null);
          }}
          className={cn(
            'relative z-10 flex-1 overflow-y-auto px-2.5 pb-2',
            collapsed ? 'sidebar-scroll-collapsed' : 'sidebar-scroll'
          )}
        >
          <AnimatePresence mode="wait" initial={false}>
            {drillGroup && !collapsed ? (
              <motion.div
                key={`drill-${drillGroup.id_menu}`}
                initial={{ opacity: 0, x: 24, filter: 'blur(4px)' }}
                animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, x: 24, filter: 'blur(4px)' }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-3 pt-1"
              >
                <div className="flex items-center gap-2 px-1.5">
                  <button
                    type="button"
                    onClick={() => setDrillGroup(null)}
                    aria-label="Kembali ke daftar modul utama"
                    className="w-8 h-8 rounded-lg border border-border bg-muted flex items-center justify-center text-foreground hover:bg-accent hover:text-accent-foreground"
                  >
                    <ErpIcon name="chevron-left" className="w-4 h-4" />
                  </button>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-foreground truncate">
                      {drillGroup.nm_menu}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {(drillGroup.children || []).length} sub-modul tersedia
                    </div>
                  </div>
                </div>

                <ul className="list-none m-0 p-0 space-y-1">
                  {(drillGroup.children || []).map((child, idx) => {
                    const active = location.pathname === child.nm_folder;
                    return (
                      <li key={child.id_menu}>
                        <Link
                          to={child.nm_folder}
                          onClick={onCloseMobile}
                          aria-current={active ? 'page' : undefined}
                          className={cn(
                            'min-h-[42px] px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-sm no-underline transition-colors',
                            active
                              ? 'bg-accent text-accent-foreground font-semibold border border-[var(--accent-border)]'
                              : 'text-foreground hover:bg-muted border border-transparent'
                          )}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <span className={cn('w-2 h-2 rounded-full shrink-0', getSubDotClass(idx))} />
                            <span className="truncate">{child.nm_menu}</span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </motion.div>
            ) : (
              <motion.nav
                key="main-nav"
                initial={{ opacity: 0, x: -16, filter: 'blur(3px)' }}
                animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, x: -16, filter: 'blur(3px)' }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                aria-label="Daftar Modul ERP"
                className="space-y-3"
              >
                {groupedSections.length === 0 ? (
                  !collapsed && (
                    <p className="px-3 py-4 text-xs text-muted-foreground">
                      Tidak ada modul cocok dengan "{menuQuery}".
                    </p>
                  )
                ) : (
                  groupedSections.map((section, sectionIdx) => (
                    <div key={section.label} className="space-y-1">
                      {collapsed ? (
                        sectionIdx > 0 && <div className="mx-3 my-2 h-px bg-border" />
                      ) : (
                        <div className="px-2.5 pt-1 pb-0.5 text-xs font-semibold tracking-wider text-muted-foreground">
                          {section.label}
                        </div>
                      )}

                      <ul className="list-none m-0 p-0 space-y-1">
                        {section.items.map((group) => {
                          const kids = group.children || [];
                          const active = isGroupActive(group);
                          const isOpen =
                            !collapsed &&
                            (!!expandedGroups[group.id_menu] || menuQuery.trim().length > 0);
                          const hasMultiple = kids.length > 1;

                          return (
                            <li
                              key={group.id_menu}
                              className="relative"
                              onMouseEnter={(e) => openFloatingMenu(group, e.currentTarget)}
                              onMouseLeave={scheduleCloseFloating}
                            >
                              <button
                                type="button"
                                onClick={() => handleGroupClick(group)}
                                onFocus={(e) => openFloatingMenu(group, e.currentTarget)}
                                onBlur={scheduleCloseFloating}
                                aria-expanded={hasMultiple && !collapsed ? isOpen : undefined}
                                aria-label={group.nm_menu}
                                className={cn(
                                  'relative w-full min-h-[40px] rounded-xl flex items-center transition-colors',
                                  collapsed ? 'justify-center px-0' : 'justify-between px-2.5 gap-2',
                                  active
                                    ? 'text-accent-foreground font-semibold'
                                    : 'text-foreground hover:bg-muted/90'
                                )}
                              >
                                {active && (
                                  <motion.span
                                    layoutId="naracore-active-nav"
                                    transition={SIDEBAR_SPRING}
                                    className="absolute inset-0 rounded-xl liquid-glass-active -z-10"
                                  />
                                )}

                                <span
                                  className={cn(
                                    'relative flex items-center min-w-0',
                                    collapsed ? 'justify-center' : 'gap-2.5'
                                  )}
                                >
                                  <span className="relative flex items-center justify-center w-5 h-5 shrink-0">
                                    <ErpIcon
                                      name={group.nm_icon}
                                      className={cn(
                                        'w-[18px] h-[18px]',
                                        active ? 'text-accent-foreground' : 'text-muted-foreground'
                                      )}
                                    />
                                    {/* Badge-to-dot degradation in collapsed state */}
                                    {collapsed && hasMultiple && (
                                      <span
                                        aria-hidden="true"
                                        className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-brand-navy dark:bg-brand-ice ring-2 ring-card"
                                      />
                                    )}
                                  </span>

                                  <AnimatePresence initial={false}>
                                    {!collapsed && (
                                      <motion.span
                                        initial={{ opacity: 0, x: -4 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -4 }}
                                        transition={FAST_EASE}
                                        className="text-[13px] truncate"
                                      >
                                        {group.nm_menu}
                                      </motion.span>
                                    )}
                                  </AnimatePresence>
                                </span>

                                {!collapsed && hasMultiple && (
                                  <span className="flex items-center shrink-0">
                                    <ErpIcon
                                      name="chevron-down"
                                      className={cn(
                                        'w-3.5 h-3.5 text-muted-foreground transition-transform duration-150',
                                        isOpen && 'rotate-180'
                                      )}
                                    />
                                  </span>
                                )}
                              </button>

                              {/* Animated Indented Submenu Accordion (Single-open enforced by Zustand store) */}
                              <AnimatePresence initial={false}>
                                {isOpen && hasMultiple && (
                                  <motion.ul
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                                    className="list-none m-0 pl-5 pr-1 overflow-hidden space-y-0.5 pt-1"
                                  >
                                    {kids.map((child, idx) => {
                                      const childActive = location.pathname === child.nm_folder;
                                      return (
                                        <li key={child.id_menu}>
                                          <Link
                                            to={child.nm_folder}
                                            onClick={onCloseMobile}
                                            aria-current={childActive ? 'page' : undefined}
                                            className={cn(
                                              'min-h-[36px] px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2 text-[13px] no-underline transition-colors',
                                              childActive
                                                ? 'bg-accent/80 text-accent-foreground font-semibold'
                                                : 'text-[var(--ink-secondary)] hover:bg-muted hover:text-foreground'
                                            )}
                                          >
                                            <span className="flex items-center gap-2 min-w-0">
                                              <span
                                                className={cn(
                                                  'w-1.5 h-1.5 rounded-full shrink-0',
                                                  getSubDotClass(idx)
                                                )}
                                              />
                                              <span className="truncate">{child.nm_menu}</span>
                                            </span>
                                          </Link>
                                        </li>
                                      );
                                    })}
                                  </motion.ul>
                                )}
                              </AnimatePresence>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))
                )}
              </motion.nav>
            )}
          </AnimatePresence>
        </div>

        {/* 4. Bottom Utility (Animated Night Mode Switch) & Workspace Footer */}
        <div className="relative z-10 border-t border-border px-3 py-3 space-y-2.5 shrink-0">
          {collapsed ? (
            <button
              type="button"
              onClick={(e) => animateThemeToggle(toggleTheme, e)}
              aria-label={theme === 'dark' ? 'Aktifkan Light Mode' : 'Aktifkan Dark Mode'}
              aria-pressed={theme === 'dark'}
              className="w-10 h-10 mx-auto rounded-xl flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={theme}
                  initial={{ opacity: 0, rotate: -45, scale: 0.7 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: 45, scale: 0.7 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="inline-flex items-center justify-center"
                >
                  <ErpIcon name={theme === 'dark' ? 'sun' : 'moon'} className="w-[18px] h-[18px]" />
                </motion.span>
              </AnimatePresence>
            </button>
          ) : (
            <div className="flex items-center justify-between gap-2 px-1.5 py-1">
              <span className="flex items-center gap-2.5 text-xs font-medium text-foreground">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={theme}
                    initial={{ opacity: 0, rotate: -45, scale: 0.7 }}
                    animate={{ opacity: 1, rotate: 0, scale: 1 }}
                    exit={{ opacity: 0, rotate: 45, scale: 0.7 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="inline-flex items-center justify-center text-muted-foreground"
                  >
                    <ErpIcon name={theme === 'dark' ? 'sun' : 'moon'} className="w-4 h-4" />
                  </motion.span>
                </AnimatePresence>
                <span>Night mode</span>
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={theme === 'dark'}
                aria-label="Toggle Night mode"
                onClick={(e) => animateThemeToggle(toggleTheme, e)}
                className={cn(
                  'relative w-10 h-6 rounded-full p-0.5 transition-colors flex items-center',
                  theme === 'dark' ? 'bg-brand-navy border border-[#3A418C]' : 'bg-secondary border border-border'
                )}
              >
                <motion.span
                  layout
                  transition={SIDEBAR_SPRING}
                  className={cn(
                    'w-4 h-4 rounded-full shadow-sm block',
                    theme === 'dark' ? 'bg-brand-ice ml-auto' : 'bg-card ml-0'
                  )}
                />
              </button>
            </div>
          )}

          {/* Workspace / User Footer + Sign Out */}
          <div
            className={cn(
              'flex items-center gap-2 rounded-xl p-1.5',
              collapsed ? 'flex-col justify-center' : 'justify-between bg-muted/60 border border-border/70'
            )}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-full bg-brand-navy text-brand-ice flex items-center justify-center font-mono-num text-xs font-semibold shrink-0">
                {userInitials}
              </span>
              {!collapsed && user && (
                <div className="min-w-0 leading-tight">
                  <div className="text-xs font-semibold text-foreground truncate">{user.full_name}</div>
                  <div className="text-xs text-muted-foreground truncate">
                    {user.role} | {supabaseLinked ? 'Supabase' : 'Local Dev'}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={async () => {
                invalidateCache();
                await signOut();
                onCloseMobile?.();
                navigate('/login', { replace: true });
              }}
              aria-label="Keluar dari sesi Naracore ERP"
              title="Keluar (Sign Out)"
              className={cn(
                'rounded-lg flex items-center justify-center text-muted-foreground hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger-fg)] transition-colors shrink-0',
                collapsed ? 'w-9 h-9' : 'w-8 h-8'
              )}
            >
              <ErpIcon name="logout" className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.aside>

      {/* Portal-rendered Floating Menu / Tooltip for Collapsed Rail (escapes overflow-y-auto clipping) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {collapsed && hoveredMenu && (
              <motion.div
                key={`float-${hoveredMenu.group.id_menu}`}
                initial={{ opacity: 0, x: -6, scale: 0.97 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: -6, scale: 0.97 }}
                transition={FAST_EASE}
                onMouseEnter={clearHoverTimer}
                onMouseLeave={scheduleCloseFloating}
                style={{
                  position: 'fixed',
                  top: hoveredMenu.top,
                  left: hoveredMenu.left,
                }}
                className="z-[100] min-w-[210px] max-w-[260px] rounded-2xl liquid-glass-sidebar text-card-foreground p-2"
              >
                <div className="px-2.5 py-1.5 flex items-center justify-between gap-2 border-b border-border/80">
                  <span className="text-xs font-semibold text-foreground truncate">
                    {hoveredMenu.group.nm_menu}
                  </span>
                </div>

                {(hoveredMenu.group.children || []).length > 0 && (
                  <ul className="list-none m-0 p-0 pt-1.5 space-y-0.5">
                    {(hoveredMenu.group.children || []).map((child, idx) => {
                      const active = location.pathname === child.nm_folder;
                      return (
                        <li key={child.id_menu}>
                          <Link
                            to={child.nm_folder}
                            onClick={() => setHoveredMenu(null)}
                            aria-current={active ? 'page' : undefined}
                            className={cn(
                              'min-h-[34px] px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2 text-xs no-underline transition-colors',
                              active
                                ? 'bg-accent text-accent-foreground font-semibold'
                                : 'text-[var(--ink-secondary)] hover:bg-muted hover:text-foreground'
                            )}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', getSubDotClass(idx))} />
                              <span className="truncate">{child.nm_menu}</span>
                            </span>
                          </Link>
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

      {/* Portal-rendered Floating Search Panel when Collapsed */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {collapsed && searchOpen && floatingSearchAnchor && (
              <motion.div
                data-floating-search-panel="true"
                initial={{ opacity: 0, x: -8, scale: 0.97 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: -8, scale: 0.97 }}
                transition={FAST_EASE}
                style={{
                  position: 'fixed',
                  top: floatingSearchAnchor.top,
                  left: floatingSearchAnchor.left,
                }}
                className="z-[110] w-[280px] rounded-2xl liquid-glass-sidebar text-card-foreground p-2.5"
              >
                <div className="relative flex items-center">
                  <label htmlFor="collapsed-floating-search" className="sr-only">
                    Cari modul atau T-Code
                  </label>
                  <span className="pointer-events-none absolute left-3 text-muted-foreground">
                    <ErpIcon name="search" className="w-4 h-4" />
                  </span>
                  <input
                    ref={floatingSearchInputRef}
                    id="collapsed-floating-search"
                    type="search"
                    value={menuQuery}
                    onChange={(e) => setMenuQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && searchableItems.length > 0) {
                        e.preventDefault();
                        navigate(searchableItems[0].nm_folder);
                        setMenuQuery('');
                        setSearchOpen(false);
                      } else if (e.key === 'Escape') {
                        setSearchOpen(false);
                      }
                    }}
                    placeholder="Cari modul / T-Code..."
                    className="w-full h-9 pl-9 pr-3 rounded-xl bg-muted border border-border text-xs text-foreground placeholder:text-muted-foreground"
                  />
                </div>

                <div className="mt-2 pt-1.5 border-t border-border/70">
                  {searchableItems.length === 0 ? (
                    <div className="px-2 py-3 text-xs text-muted-foreground text-center">
                      Tidak ditemukan untuk "{menuQuery}".
                    </div>
                  ) : (
                    <ul className="list-none m-0 p-0 max-h-60 overflow-y-auto sidebar-scroll space-y-0.5">
                      {searchableItems.map((item) => (
                        <li key={item.id_menu}>
                          <button
                            type="button"
                            onClick={() => {
                              navigate(item.nm_folder);
                              setMenuQuery('');
                              setSearchOpen(false);
                            }}
                            className="w-full px-2.5 py-2 rounded-lg text-left flex items-center justify-between gap-2 hover:bg-accent hover:text-accent-foreground transition-colors"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-foreground truncate">
                                {item.nm_menu}
                              </div>
                              <div className="text-xs text-muted-foreground truncate">
                                {item.parentName}
                              </div>
                            </div>
                            {item.tcode && (
                              <span className="px-1.5 py-0.5 rounded bg-muted font-mono-num text-xs font-semibold text-muted-foreground shrink-0">
                                {item.tcode}
                              </span>
                            )}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </MotionConfig>
  );
};
