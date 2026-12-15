import React, { useId, useMemo } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

export interface AnimatedPaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
}

type PageToken = number | 'ellipsis-left' | 'ellipsis-right';

function buildPageTokens(current: number, total: number): PageToken[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const tokens: PageToken[] = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);

  if (left > 2) tokens.push('ellipsis-left');
  for (let p = left; p <= right; p += 1) {
    tokens.push(p);
  }
  if (right < total - 1) tokens.push('ellipsis-right');
  tokens.push(total);
  return tokens;
}

function formatTwoDigits(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export const AnimatedPagination: React.FC<AnimatedPaginationProps> = ({
  page,
  totalPages,
  onPageChange,
  className,
}) => {
  const layoutId = useId();
  const safeTotal = Math.max(1, totalPages);
  const safePage = Math.min(Math.max(1, page), safeTotal);
  const tokens = useMemo(() => buildPageTokens(safePage, safeTotal), [safePage, safeTotal]);

  return (
    <nav
      aria-label="Navigasi halaman tabel"
      className={cn(
        'flex items-center justify-between gap-3 px-5 py-3.5 border-t border-border/70 bg-card select-none flex-wrap',
        className
      )}
    >
      <button
        type="button"
        disabled={safePage <= 1}
        onClick={() => onPageChange(safePage - 1)}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground disabled:text-muted-foreground/60 hover:text-primary disabled:hover:text-muted-foreground/60 transition-colors cursor-pointer disabled:cursor-not-allowed py-1.5 px-2 rounded-lg focus-visible:outline-2 focus-visible:outline-primary"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5" aria-hidden="true">
          <path d="m15 18-6-6 6-6" />
        </svg>
        <span>Previous</span>
      </button>

      <div className="flex items-center gap-1" role="list">
        {tokens.map((token) => {
          if (typeof token !== 'number') {
            return (
              <span
                key={token}
                aria-hidden="true"
                className="w-8 h-8 inline-flex items-center justify-center text-xs text-muted-foreground font-mono-num"
              >
                ...
              </span>
            );
          }

          const isActive = token === safePage;
          return (
            <button
              key={token}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onPageChange(token)}
              className={cn(
                'relative w-8 h-8 rounded-lg inline-flex items-center justify-center text-xs font-mono-num font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-primary',
                isActive ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-muted/70'
              )}
            >
              {isActive && (
                <motion.span
                  layoutId={`pagination-active-${layoutId}`}
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-lg bg-primary"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">{formatTwoDigits(token)}</span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        disabled={safePage >= safeTotal}
        onClick={() => onPageChange(safePage + 1)}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground disabled:text-muted-foreground/60 hover:text-primary disabled:hover:text-muted-foreground/60 transition-colors cursor-pointer disabled:cursor-not-allowed py-1.5 px-2 rounded-lg focus-visible:outline-2 focus-visible:outline-primary"
      >
        <span>Next</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5" aria-hidden="true">
          <path d="m9 18 6-6-6-6" />
        </svg>
      </button>
    </nav>
  );
};
