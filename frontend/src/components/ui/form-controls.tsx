import * as React from 'react';
import { cn } from '@/lib/utils';

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      data-slot="input"
      className={cn(
        'w-full h-9 px-2.5 rounded-md border border-input bg-card text-sm text-foreground placeholder:text-muted-foreground',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';

const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select
      ref={ref}
      data-slot="select"
      className={cn(
        'w-full h-9 px-2.5 rounded-md border border-input bg-card text-sm text-foreground',
        className
      )}
      {...props}
    >
      {children}
    </select>
  )
);
Select.displayName = 'Select';

const Label = React.forwardRef<HTMLLabelElement, React.LabelHTMLAttributes<HTMLLabelElement>>(
  ({ className, ...props }, ref) => (
    <label
      ref={ref}
      data-slot="label"
      className={cn('block text-xs font-semibold text-[var(--ink-secondary)] mb-1', className)}
      {...props}
    />
  )
);
Label.displayName = 'Label';

const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      data-slot="textarea"
      className={cn(
        'w-full min-h-[96px] px-2.5 py-2 rounded-md border border-input bg-card text-sm text-foreground placeholder:text-muted-foreground disabled:opacity-70 resize-y',
        className
      )}
      {...props}
    />
  )
);
Textarea.displayName = 'Textarea';

export { Input, Select, Textarea, Label };
