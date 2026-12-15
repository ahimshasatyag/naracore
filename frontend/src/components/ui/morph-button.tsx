import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '@/lib/utils';

export type MorphStatus = 'idle' | 'loading' | 'success' | 'error';

export interface MorphButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  status: MorphStatus;
  idleLabel: string;
  loadingLabel?: string;
  successLabel?: string;
  errorLabel?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const MorphButton: React.FC<MorphButtonProps> = ({
  status,
  idleLabel,
  loadingLabel = 'Memproses...',
  successLabel = 'Berhasil',
  errorLabel = 'Gagal',
  size = 'md',
  disabled,
  className,
  type = 'button',
  ...rest
}) => {
  const sizeClass =
    size === 'sm'
      ? 'min-h-[34px] px-3.5 text-xs rounded-xl'
      : size === 'lg'
        ? 'min-h-[42px] px-5 text-sm rounded-xl'
        : 'min-h-[38px] px-4 text-xs rounded-xl';

  const toneClass =
    status === 'success'
      ? 'bg-emerald-600 text-white border-emerald-600'
      : status === 'error'
        ? 'bg-red-600 text-white border-red-600'
        : 'bg-primary text-primary-foreground border-primary hover:bg-[var(--accent-hover)]';

  return (
    <motion.button
      layout
      type={type}
      disabled={disabled || status === 'loading'}
      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-semibold border transition-colors cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
        sizeClass,
        toneClass,
        className
      )}
      {...(rest as React.ComponentProps<typeof motion.button>)}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {status === 'idle' && (
          <motion.span
            key="idle"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.16 }}
            className="inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            {idleLabel}
          </motion.span>
        )}

        {status === 'loading' && (
          <motion.span
            key="loading"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.16 }}
            className="inline-flex items-center gap-2 whitespace-nowrap"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.2}
              strokeLinecap="round"
              className="w-3.5 h-3.5 animate-spin shrink-0"
              aria-hidden="true"
            >
              <path d="M21 12a9 9 0 1 1-6.219-8.56" />
            </svg>
            <span>{loadingLabel}</span>
          </motion.span>
        )}

        {status === 'success' && (
          <motion.span
            key="success"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.18 }}
            className="inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-3.5 h-3.5 shrink-0"
              aria-hidden="true"
            >
              <path d="M20 6 9 17l-5-5" />
            </svg>
            <span>{successLabel}</span>
          </motion.span>
        )}

        {status === 'error' && (
          <motion.span
            key="error"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.18 }}
            className="inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-3.5 h-3.5 shrink-0"
              aria-hidden="true"
            >
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
            <span>{errorLabel}</span>
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
};

export function useMorphAction(resetDelayMs = 1800) {
  const [status, setStatus] = useState<MorphStatus>('idle');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const run = useCallback(
    async <T,>(action: () => Promise<T> | T, minSpinnerMs = 360): Promise<T | undefined> => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      setStatus('loading');
      const start = Date.now();
      try {
        const result = await action();
        const elapsed = Date.now() - start;
        if (elapsed < minSpinnerMs) {
          await new Promise((r) => window.setTimeout(r, minSpinnerMs - elapsed));
        }
        setStatus('success');
        timerRef.current = window.setTimeout(() => setStatus('idle'), resetDelayMs);
        return result;
      } catch (err) {
        setStatus('error');
        timerRef.current = window.setTimeout(() => setStatus('idle'), resetDelayMs + 400);
        throw err;
      }
    },
    [resetDelayMs]
  );

  return { status, setStatus, run };
}
