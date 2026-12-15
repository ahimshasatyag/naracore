import { create } from 'zustand';
import type { TerminalConnectionStatus } from '@/types/terminal.types';

interface TerminalStoreState {
  status: TerminalConnectionStatus;
  drawerOpen: boolean;
  setStatus: (status: TerminalConnectionStatus) => void;
  setDrawerOpen: (open: boolean) => void;
  toggleDrawer: () => void;
}

export const useTerminalStore = create<TerminalStoreState>((set) => ({
  status: 'disconnected',
  drawerOpen: false,
  setStatus: (status) => set({ status }),
  setDrawerOpen: (drawerOpen) => set({ drawerOpen }),
  toggleDrawer: () => set((s) => ({ drawerOpen: !s.drawerOpen })),
}));
