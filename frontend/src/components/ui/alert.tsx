import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const alertVariants = cva('rounded-md border px-4 py-2.5 text-sm', {
  variants: {
    variant: {
      success: 'bg-[var(--status-success-bg)] border-[var(--accent-border)] text-[var(--status-success-fg)]',
      destructive: 'bg-[var(--status-danger-bg)] border-[var(--status-danger-border)] text-[var(--status-danger-fg)]',
      warning: 'bg-[var(--status-warn-bg)] border-[var(--status-warn-border)] text-[var(--status-warn-fg)]',
    },
  },
  defaultVariants: {
    variant: 'success',
  },
});

export interface AlertProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof alertVariants> {}

const Alert = React.forwardRef<HTMLDivElement, AlertProps>(
  ({ className, variant, role = 'status', ...props }, ref) => (
    <div
      ref={ref}
      role={role}
      data-slot="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  )
);
Alert.displayName = 'Alert';

function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="skeleton"
      className={cn('rounded bg-secondary animate-pulse', className)}
      {...props}
    />
  );
}

export { Alert, Skeleton };
