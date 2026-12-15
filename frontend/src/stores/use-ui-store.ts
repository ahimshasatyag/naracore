import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemeMode = 'light' | 'dark';

function applyThemeToDocument(theme: ThemeMode) {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', theme === 'dark');
}

interface UIStoreState {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  mobileOpen: boolean;
  menuQuery: string;
  expandedGroups: Record<string, boolean>;

  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebarCollapsed: () => void;
  setMobileOpen: (open: boolean) => void;
  setMenuQuery: (query: string) => void;
  toggleGroup: (idMenu: string) => void;
  initExpandedGroups: (menuIds: string[]) => void;
}

export const useUIStore = create<UIStoreState>()(
  persist(
    (set, get) => ({
      theme: 'light',
      sidebarCollapsed: false,
      mobileOpen: false,
      menuQuery: '',
      expandedGroups: {},

      setTheme: (theme) => {
        applyThemeToDocument(theme);
        set({ theme });
      },

      toggleTheme: () => {
        const next: ThemeMode = get().theme === 'dark' ? 'light' : 'dark';
        applyThemeToDocument(next);
        set({ theme: next });
      },

      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
      toggleSidebarCollapsed: () =>
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

      setMobileOpen: (open) => set({ mobileOpen: open }),
      setMenuQuery: (query) => set({ menuQuery: query }),

      toggleGroup: (idMenu) =>
        set((state) => ({
          expandedGroups: state.expandedGroups[idMenu] ? {} : { [idMenu]: true },
        })),

      initExpandedGroups: (menuIds) => {
        const currentOpen = Object.keys(get().expandedGroups).filter(
          (k) => get().expandedGroups[k]
        );
        if (menuIds.length === 0 || currentOpen.length === 1) {
          return;
        }
        set({ expandedGroups: { [menuIds[0]]: true } });
      },
    }),
    {
      name: 'naracore-ui-preferences',
      partialize: (state) => ({
        theme: state.theme,
        sidebarCollapsed: state.sidebarCollapsed,
        expandedGroups: state.expandedGroups,
      }),
      onRehydrateStorage: () => (state) => {
        if (state?.theme) {
          applyThemeToDocument(state.theme);
        }
      },
    }
  )
);
