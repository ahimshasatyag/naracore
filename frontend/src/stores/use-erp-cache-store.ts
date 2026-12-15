import { create } from 'zustand';
import { apiRequest } from '@/lib/api';

interface CacheEntry<T = unknown> {
  data: T;
  fetchedAt: number;
}

interface ERPCacheState {
  entries: Record<string, CacheEntry>;
  loadingMap: Record<string, boolean>;
  errorMap: Record<string, string | null>;

  fetchEndpoint: <T>(endpoint: string, token: string, errorLabel: string, force?: boolean) => Promise<T | null>;
  setEndpointError: (endpoint: string, message: string | null) => void;
  invalidate: (prefixes?: string[]) => void;
}

const STALE_MS = 15_000;

export const useErpCacheStore = create<ERPCacheState>((set, get) => ({
  entries: {},
  loadingMap: {},
  errorMap: {},

  fetchEndpoint: async <T,>(endpoint: string, token: string, errorLabel: string, force = false): Promise<T | null> => {
    const existing = get().entries[endpoint];
    const isFresh = existing && Date.now() - existing.fetchedAt < STALE_MS;
    if (!force && isFresh) {
      return existing.data as T;
    }

    set((s) => ({
      loadingMap: { ...s.loadingMap, [endpoint]: !existing },
      errorMap: { ...s.errorMap, [endpoint]: null },
    }));

    try {
      const res = await apiRequest<T>(endpoint, token);
      set((s) => ({
        entries: { ...s.entries, [endpoint]: { data: res, fetchedAt: Date.now() } },
        loadingMap: { ...s.loadingMap, [endpoint]: false },
        errorMap: { ...s.errorMap, [endpoint]: null },
      }));
      return res;
    } catch (err) {
      const msg = err instanceof Error ? err.message : errorLabel;
      set((s) => ({
        loadingMap: { ...s.loadingMap, [endpoint]: false },
        errorMap: { ...s.errorMap, [endpoint]: msg },
      }));
      return null;
    }
  },

  setEndpointError: (endpoint, message) =>
    set((s) => ({
      errorMap: { ...s.errorMap, [endpoint]: message },
    })),

  invalidate: (prefixes) => {
    if (!prefixes || prefixes.length === 0) {
      set({ entries: {} });
      return;
    }
    set((s) => {
      const next = { ...s.entries };
      Object.keys(next).forEach((key) => {
        if (prefixes.some((p) => key.startsWith(p))) {
          delete next[key];
        }
      });
      return { entries: next };
    });
  },
}));
