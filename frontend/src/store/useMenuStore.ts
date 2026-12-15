import { create } from 'zustand';
import type { MenuItem } from '@/types/menu.types';

interface MenuStoreState {
  cachedMenus: MenuItem[];
  activeParentId: string | null;
  setCachedMenus: (menus: MenuItem[]) => void;
  setActiveParentId: (id: string | null) => void;
}

export const useMenuStore = create<MenuStoreState>((set) => ({
  cachedMenus: [],
  activeParentId: null,
  setCachedMenus: (cachedMenus) => set({ cachedMenus }),
  setActiveParentId: (activeParentId) => set({ activeParentId }),
}));
