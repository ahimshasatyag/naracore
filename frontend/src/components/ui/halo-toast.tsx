import React from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { create } from 'zustand';

export type HaloToastVariant = 'success' | 'error' | 'info';

export interface HaloToastItem {
  id: string;
  variant: HaloToastVariant;
  title: string;
  description?: string;
  durationMs: number;
}

interface HaloToastStore {
  toasts: HaloToastItem[];
  push: (item: Omit<HaloToastItem, 'id'>) => string;
  dismiss: (id: string) => void;
}

export const useHaloToastStore = create<HaloToastStore>((set) => ({
  toasts: [],
  push: (item) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { ...item, id }] }));
    window.setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, item.durationMs);
    return id;
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

export const haloToast = {
  success: (title: string, description?: string, durationMs = 4200) =>
    useHaloToastStore.getState().push({ variant: 'success', title, description, durationMs }),
  error: (title: string, description?: string, durationMs = 5200) =>
    useHaloToastStore.getState().push({ variant: 'error', title, description, durationMs }),
  info: (title: string, description?: string, durationMs = 3800) =>
    useHaloToastStore.getState().push({ variant: 'info', title, description, durationMs }),
};

const VARIANT_STYLES: Record<
  HaloToastVariant,
  { halo: string; badge: string; bar: string }
> = {
  success: {
    halo: 'shadow-[0_0_24px_rgba(16,185,129,0.38)] border-emerald-500/40',
    badge: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
    bar: 'bg-emerald-500',
  },
  error: {
    halo: 'shadow-[0_0_24px_rgba(239,68,68,0.38)] border-red-500/40',
    badge: 'bg-red-500/15 text-red-600 dark:text-red-400',
    bar: 'bg-red-500',
  },
  info: {
    halo: 'shadow-[0_0_24px_rgba(59,130,246,0.32)] border-primary/40',
    badge: 'bg-primary/15 text-primary',
    bar: 'bg-primary',
  },
};

export const HaloToaster: React.FC = () => {
  const toasts = useHaloToastStore((s) => s.toasts);
  const dismiss = useHaloToastStore((s) => s.dismiss);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed top-4 right-4 z-[100] flex flex-col gap-2.5 w-[min(380px,calc(100vw-2rem))] pointer-events-none"
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => {
          const st = VARIANT_STYLES[t.variant];
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: -16, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 420, damping: 30 }}
              className={`pointer-events-auto relative overflow-hidden rounded-2xl border bg-card/95 backdrop-blur-xl px-4 py-3.5 ${st.halo}`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0 ${st.badge}`}
                  aria-hidden="true"
                >
                  {t.variant === 'success' && (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                  )}
                  {t.variant === 'error' && (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                      <path d="M18 6 6 18" />
                      <path d="m6 6 12 12" />
                    </svg>
                  )}
                  {t.variant === 'info' && (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                      <circle cx="12" cy="12" r="9" />
                      <path d="M12 16v-4" />
                      <path d="M12 8h.01" />
                    </svg>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="text-sm font-semibold text-foreground leading-snug">{t.title}</div>
                  {t.description && (
                    <div className="text-xs text-[var(--ink-secondary)] leading-relaxed">{t.description}</div>
                  )}
                </div>

                <button
                  type="button"
                  aria-label="Tutup notifikasi"
                  onClick={() => dismiss(t.id)}
                  className="w-6 h-6 rounded-lg inline-flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer shrink-0"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5" aria-hidden="true">
                    <path d="M18 6 6 18" />
                    <path d="m6 6 12 12" />
                  </svg>
                </button>
              </div>

              <motion.div
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: t.durationMs / 1000, ease: 'linear' }}
                style={{ transformOrigin: 'left' }}
                className={`absolute bottom-0 left-0 right-0 h-0.5 ${st.bar}`}
              />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>,
    document.body
  );
};
