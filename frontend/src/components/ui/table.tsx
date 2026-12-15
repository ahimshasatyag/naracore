import * as React from 'react';
import { cn } from '@/lib/utils';
import { AnimatedPagination } from '@/components/ui/pagination';

export interface TableProps extends React.TableHTMLAttributes<HTMLTableElement> {
  paginate?: boolean;
  pageSize?: number;
  page?: number;
  onPageChange?: (page: number) => void;
  totalPages?: number;
}

const Table = React.forwardRef<HTMLTableElement, TableProps>(
  (
    {
      className,
      children,
      paginate = true,
      pageSize = 10,
      page: controlledPage,
      onPageChange,
      totalPages: controlledTotalPages,
      ...props
    },
    ref
  ) => {
    const [internalPage, setInternalPage] = React.useState(1);
    const isControlled = controlledPage !== undefined && onPageChange !== undefined;

    let inferredTotalRows = 0;
    const processedChildren = React.Children.map(children, (child) => {
      if (!paginate || isControlled || !React.isValidElement(child)) return child;
      const displayName = (child.type as { displayName?: string })?.displayName;
      if (displayName === 'TableBody') {
        const bodyProps = child.props as { children?: React.ReactNode };
        const rowArray = React.Children.toArray(bodyProps.children);
        inferredTotalRows = rowArray.length;
        const maxPage = Math.max(1, Math.ceil(inferredTotalRows / pageSize));
        const activePage = Math.min(internalPage, maxPage);
        const start = (activePage - 1) * pageSize;
        const sliced = rowArray.slice(start, start + pageSize);
        return React.cloneElement(child, undefined, sliced);
      }
      return child;
    });

    const computedTotalPages = isControlled
      ? Math.max(1, controlledTotalPages ?? 1)
      : Math.max(1, Math.ceil(inferredTotalRows / pageSize));

    const currentPage = isControlled
      ? Math.min(controlledPage, computedTotalPages)
      : Math.min(internalPage, computedTotalPages);

    const handlePageChange = (next: number) => {
      if (isControlled) {
        onPageChange(next);
      } else {
        setInternalPage(next);
      }
    };

    React.useEffect(() => {
      if (!isControlled && internalPage > computedTotalPages) {
        setInternalPage(1);
      }
    }, [computedTotalPages, internalPage, isControlled]);

    return (
      <div className="w-full">
        <div className="w-full overflow-x-auto">
          <table
            ref={ref}
            data-slot="table"
            className={cn('w-full text-left border-collapse text-sm', className)}
            {...props}
          >
            {processedChildren}
          </table>
        </div>
        {paginate && (
          <AnimatedPagination
            page={currentPage}
            totalPages={computedTotalPages}
            onPageChange={handlePageChange}
          />
        )}
      </div>
    );
  }
);
Table.displayName = 'Table';

const TableHeader = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <thead ref={ref} data-slot="table-header" className={cn('bg-card', className)} {...props} />
));
TableHeader.displayName = 'TableHeader';

const TableBody = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tbody
    ref={ref}
    data-slot="table-body"
    className={cn('divide-y divide-border/70 bg-card', className)}
    {...props}
  />
));
TableBody.displayName = 'TableBody';

const TableRow = React.forwardRef<HTMLTableRowElement, React.HTMLAttributes<HTMLTableRowElement>>(
  ({ className, ...props }, ref) => (
    <tr
      ref={ref}
      data-slot="table-row"
      className={cn('hover:bg-muted/40 transition-colors', className)}
      {...props}
    />
  )
);
TableRow.displayName = 'TableRow';

const TableHead = React.forwardRef<
  HTMLTableCellElement,
  React.ThHTMLAttributes<HTMLTableCellElement>
>(({ className, children, ...props }, ref) => (
  <th
    ref={ref}
    data-slot="table-head"
    className={cn(
      'py-3.5 px-5 bg-card border-b border-border/80 text-xs font-medium text-muted-foreground whitespace-nowrap',
      className
    )}
    {...props}
  >
    <span className="inline-flex items-center gap-1.5">
      <span>{children}</span>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-3 h-3 opacity-50 shrink-0"
        aria-hidden="true"
      >
        <path d="m7 15 5 5 5-5" />
        <path d="m7 9 5-5 5 5" />
      </svg>
    </span>
  </th>
));
TableHead.displayName = 'TableHead';

const TableCell = React.forwardRef<
  HTMLTableCellElement,
  React.TdHTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => (
  <td ref={ref} data-slot="table-cell" className={cn('py-3.5 px-5', className)} {...props} />
));
TableCell.displayName = 'TableCell';

export { Table, TableHeader, TableBody, TableRow, TableHead, TableCell };
