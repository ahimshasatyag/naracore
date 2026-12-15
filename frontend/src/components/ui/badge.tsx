import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center px-3 py-1 rounded-full text-xs font-medium tracking-normal',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground',
        secondary: 'bg-secondary text-[var(--ink-secondary)] border border-border',
        success: 'bg-[var(--status-success-bg)] text-[var(--status-success-fg)]',
        warning: 'bg-[var(--status-warn-bg)] text-[var(--status-warn-fg)]',
        destructive: 'bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)]',
        info: 'bg-[var(--status-info-bg)] text-[var(--status-info-fg)]',
      },
    },
    defaultVariants: {
      variant: 'info',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
