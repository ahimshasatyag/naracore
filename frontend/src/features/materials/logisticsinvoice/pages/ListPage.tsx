import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatIDR } from '@/lib/api';
import type { PurchaseOrder, StockMovement } from '@/types/erp';
import { Card } from '@/components/ui/card';
import { TableToolbar } from '@/components/ui/data-table';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';
import {
  buildAllInvoices,
  useLogisticsInvoiceStore,
} from '@/features/materials/logisticsinvoice/invoice-store';

export const ListPage: React.FC = () => {
  const navigate = useNavigate();
  const mm = useErpQuery<{ purchase_orders: PurchaseOrder[] }>('/api/mm', 'Gagal memuat data PO');
  const wm = useErpQuery<{ movements: StockMovement[] }>('/api/wm', 'Gagal memuat data Goods Receipt');
  const customInvoices = useLogisticsInvoiceStore((s) => s.customInvoices);
  const overrides = useLogisticsInvoiceStore((s) => s.overrides);

  const [pageSize, setPageSize] = useState(10);
  const [filterOpen, setFilterOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const invoices = useMemo(
    () =>
      buildAllInvoices(
        mm.data?.purchase_orders || [],
        wm.data?.movements || [],
        customInvoices,
        overrides
      ),
    [customInvoices, mm.data, overrides, wm.data]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (statusFilter !== 'ALL' && inv.match_status !== statusFilter) return false;
      if (!q) return true;
      return (
        inv.invoice_no.toLowerCase().includes(q) ||
        inv.vendor_invoice_ref.toLowerCase().includes(q) ||
        inv.po_no.toLowerCase().includes(q) ||
        inv.vendor_name.toLowerCase().includes(q)
      );
    });
  }, [invoices, searchQuery, statusFilter]);

  const exportCsv = () => {
    const lines = [
      'No. MIRO,Faktur Vendor,No. PO,No. GR,Vendor,DPP,PPN 11%,Total Bruto,Status',
      ...filtered.map(
        (i) =>
          `${i.invoice_no},${i.vendor_invoice_ref},${i.po_no},${i.gr_doc_no},"${i.vendor_name}",${i.dpp_amount},${i.ppn_amount},${i.gross_amount},${i.match_status}`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'logistics-invoices-miro.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {(mm.loading || wm.loading) && <LoadingSkeleton rows={4} />}
      {!mm.loading && !wm.loading && (mm.error || wm.error) && (
        <ErrorState
          message={mm.error || wm.error || 'Gagal memuat data MIRO'}
          onRetry={() => {
            void mm.reload();
            void wm.reload();
          }}
        />
      )}

      {!mm.loading && !wm.loading && !mm.error && !wm.error && (
        <div className="space-y-3.5">
          <TableToolbar
            title="Logistics Invoice Verification (MIRO)"
            pageSize={pageSize}
            onPageSizeChange={setPageSize}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            filterOpen={filterOpen}
            onToggleFilter={() => setFilterOpen((v) => !v)}
            onExport={exportCsv}
            exportDisabled={filtered.length === 0}
            createLink={{ label: 'Verifikasi Faktur Baru', to: '/logisticsinvoice/create' }}
            filterContent={
              <div className="flex items-center gap-1.5 flex-wrap" role="group" aria-label="Filter status 3-Way Match">
                {['ALL', 'MATCHED', 'VARIANCE_HOLD', 'POSTED'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      statusFilter === st
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-background text-[var(--ink-secondary)] border-border hover:bg-muted'
                    }`}
                  >
                    {st === 'ALL' ? 'Semua' : st}
                  </button>
                ))}
              </div>
            }
          />

          <Card className="rounded-2xl overflow-hidden">
            {filtered.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title="Belum ada faktur verifikasi MIRO"
                  description="Klik Verifikasi Faktur Baru untuk mencocokkan tagihan vendor terhadap PO dan GR."
                />
              </div>
            ) : (
              <Table pageSize={pageSize}>
                <TableHeader>
                  <tr>
                    <TableHead>No. MIRO</TableHead>
                    <TableHead>No. Faktur Vendor</TableHead>
                    <TableHead>Ref. PO / GR</TableHead>
                    <TableHead>Vendor</TableHead>
                    <TableHead className="text-right">DPP (IDR)</TableHead>
                    <TableHead className="text-right">PPN 11%</TableHead>
                    <TableHead className="text-right">Total Bruto</TableHead>
                    <TableHead>3-Way Match</TableHead>
                  </tr>
                </TableHeader>
                <TableBody>
                  {filtered.map((inv) => (
                    <TableRow
                      key={inv.invoice_no}
                      role="button"
                      tabIndex={0}
                      onClick={() => navigate(`/logisticsinvoice/${encodeURIComponent(inv.invoice_no)}`)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          navigate(`/logisticsinvoice/${encodeURIComponent(inv.invoice_no)}`);
                        }
                      }}
                      className="cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
                    >
                      <TableCell className="font-mono-num font-semibold text-primary whitespace-nowrap">
                        {inv.invoice_no}
                      </TableCell>
                      <TableCell className="font-mono-num text-xs whitespace-nowrap">
                        {inv.vendor_invoice_ref}
                      </TableCell>
                      <TableCell className="font-mono-num text-xs whitespace-nowrap">
                        <div>{inv.po_no}</div>
                        <div className="text-muted-foreground">{inv.gr_doc_no}</div>
                      </TableCell>
                      <TableCell className="font-medium">{inv.vendor_name}</TableCell>
                      <TableCell className="font-mono-num text-right whitespace-nowrap">
                        {formatIDR(inv.dpp_amount)}
                      </TableCell>
                      <TableCell className="font-mono-num text-right whitespace-nowrap">
                        {formatIDR(inv.ppn_amount)}
                      </TableCell>
                      <TableCell className="font-mono-num text-right font-semibold whitespace-nowrap">
                        {formatIDR(inv.gross_amount)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          status={
                            inv.match_status === 'POSTED'
                              ? 'APPROVED'
                              : inv.match_status === 'MATCHED'
                                ? 'ACTIVE'
                                : 'CREDIT_HOLD'
                          }
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Card>
        </div>
      )}
    </div>
  );
};

export default ListPage;
