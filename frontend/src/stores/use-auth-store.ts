import { create } from 'zustand';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { apiRequest } from '@/lib/api';
import type { MenuItem, TCodeDef, UserContext } from '@/types/erp';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || '';
const SUPABASE_ANON = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || '';

const supabase: SupabaseClient | null =
  SUPABASE_URL && SUPABASE_ANON ? createClient(SUPABASE_URL, SUPABASE_ANON) : null;

const STORAGE_KEY = 'naracore_dev_role';
const SIGNED_OUT_KEY = 'naracore_signed_out';

export interface AuthStoreState {
  token: string;
  user: UserContext | null;
  personas: UserContext[];
  menus: MenuItem[];
  tcodes: TCodeDef[];
  hasTerminalAccess: boolean;
  devMode: boolean;
  supabaseLinked: boolean;
  loading: boolean;
  error: string | null;

  bootstrap: () => Promise<void>;
  loadSession: (activeToken: string) => Promise<void>;
  switchDevPersona: (role: string) => Promise<void>;
  refreshMenus: () => Promise<void>;
  signInSupabase: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

function getInitialDevToken(): string {
  if (localStorage.getItem(SIGNED_OUT_KEY) === '1') {
    return '';
  }
  const saved = localStorage.getItem(STORAGE_KEY) || 'SYSADMIN';
  return `dev:${saved}`;
}

export const useAuthStore = create<AuthStoreState>((set, get) => ({
  token: getInitialDevToken(),
  user: null,
  personas: [],
  menus: [],
  tcodes: [],
  hasTerminalAccess: false,
  devMode: true,
  supabaseLinked: false,
  loading: true,
  error: null,

  loadSession: async (activeToken: string) => {
    set({ loading: true, error: null });
    try {
      const health = await apiRequest<{ dev_mode: boolean; supabase_linked: boolean }>(
        '/api/health',
        ''
      );
      let personas: UserContext[] = get().personas;
      if (health.dev_mode) {
        const pRes = await apiRequest<{ personas: UserContext[] }>('/api/auth/personas', '');
        personas = pRes.personas || [];
      }

      if (!activeToken) {
        set({
          devMode: health.dev_mode,
          supabaseLinked: health.supabase_linked,
          personas,
          user: null,
          menus: [],
          hasTerminalAccess: false,
          loading: false,
        });
        return;
      }

      const [meRes, menuRes] = await Promise.all([
        apiRequest<{ user: UserContext; has_terminal: boolean }>('/api/me', activeToken),
        apiRequest<{ menus: MenuItem[]; tcodes: TCodeDef[] }>('/api/menus', activeToken),
      ]);

      set({
        devMode: health.dev_mode,
        supabaseLinked: health.supabase_linked,
        personas,
        user: meRes.user,
        hasTerminalAccess: meRes.has_terminal,
        menus: menuRes.menus || [],
        tcodes: menuRes.tcodes || [],
        loading: false,
      });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Gagal terhubung ke Naracore Backend',
        loading: false,
      });
    }
  },

  bootstrap: async () => {
    if (supabase) {
      const { data } = await supabase.auth.getSession();
      const supaToken = data.session?.access_token;
      if (supaToken) {
        set({ token: supaToken });
        await get().loadSession(supaToken);
        return;
      }
    }
    await get().loadSession(get().token);
  },

  switchDevPersona: async (role: string) => {
    const normalized = role.toUpperCase();
    const nextToken = `dev:${normalized}`;
    localStorage.removeItem(SIGNED_OUT_KEY);
    localStorage.setItem(STORAGE_KEY, normalized);
    set({ token: nextToken });
    await get().loadSession(nextToken);
  },

  refreshMenus: async () => {
    const activeToken = get().token;
    if (!activeToken) return;
    const [meRes, menuRes] = await Promise.all([
      apiRequest<{ user: UserContext; has_terminal: boolean }>('/api/me', activeToken),
      apiRequest<{ menus: MenuItem[]; tcodes: TCodeDef[] }>('/api/menus', activeToken),
    ]);
    set({
      user: meRes.user,
      hasTerminalAccess: meRes.has_terminal,
      menus: menuRes.menus || [],
      tcodes: menuRes.tcodes || [],
    });
  },

  signInSupabase: async (email: string, password: string) => {
    if (!supabase) {
      throw new Error('VITE_SUPABASE_URL belum dikonfigurasi pada environment frontend.');
    }
    const { data, error: authErr } = await supabase.auth.signInWithPassword({ email, password });
    if (authErr || !data.session) {
      throw new Error(authErr?.message || 'Login Supabase gagal');
    }
    localStorage.removeItem(SIGNED_OUT_KEY);
    set({ token: data.session.access_token });
    await get().loadSession(data.session.access_token);
  },

  signOut: async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    localStorage.setItem(SIGNED_OUT_KEY, '1');
    localStorage.removeItem(STORAGE_KEY);
    set({
      token: '',
      user: null,
      menus: [],
      hasTerminalAccess: false,
      loading: false,
      error: null,
    });
  },
}));
