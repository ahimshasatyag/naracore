import { create } from 'zustand';
import type { ErpOpenTab, ErpOrgContext } from '@/types/erp.types';

interface ErpStoreState extends ErpOrgContext {
  openTabs: ErpOpenTab[];
  activeTabId: string | null;
  setOrgContext: (patch: Partial<ErpOrgContext>) => void;
  openTab: (tab: ErpOpenTab) => void;
  closeTab: (id: string) => void;
  setActiveTab: (id: string) => void;
}

export const useErpStore = create<ErpStoreState>((set) => ({
  companyCode: '1000',
  companyName: 'PT Naracore Industri Utama',
  plant: 'PLT-JKT-01',
  storageLocation: 'WH-JKT-01',
  fiscalYear: '2026',
  openTabs: [
    {
      id: '/fiorilaunchpad',
      folder: 'fiorilaunchpad',
      title: 'Fiori Launchpad',
      route: '/fiorilaunchpad',
      mode: 'list',
    },
  ],
  activeTabId: '/fiorilaunchpad',

  setOrgContext: (patch) => set((s) => ({ ...s, ...patch })),

  openTab: (tab) =>
    set((s) => {
      const exists = s.openTabs.some((t) => t.id === tab.id);
      const nextTabs = exists ? s.openTabs : [...s.openTabs.slice(-7), tab];
      return { openTabs: nextTabs, activeTabId: tab.id };
    }),

  closeTab: (id) =>
    set((s) => {
      const nextTabs = s.openTabs.filter((t) => t.id !== id);
      const nextActive =
        s.activeTabId === id ? (nextTabs[nextTabs.length - 1]?.id ?? null) : s.activeTabId;
      return { openTabs: nextTabs, activeTabId: nextActive };
    }),

  setActiveTab: (id) => set({ activeTabId: id }),
}));
