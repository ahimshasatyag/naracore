import { create } from 'zustand';
import type { PurchaseOrder, StockMovement } from '@/types/erp';

export interface LogisticsInvoiceDoc {
  invoice_no: string;
  vendor_invoice_ref: string;
  po_no: string;
  gr_doc_no: string;
  vendor_name: string;
  material_code: string;
  material_name: string;
  po_qty: number;
  gr_qty: number;
  billed_qty: number;
  po_amount: number;
  dpp_amount: number;
  ppn_amount: number;
  gross_amount: number;
  invoice_date: string;
  due_date: string;
  match_status: 'MATCHED' | 'VARIANCE_HOLD' | 'POSTED';
  journal_no: string;
  notes: string;
}

interface InvoiceStoreState {
  customInvoices: LogisticsInvoiceDoc[];
  overrides: Record<string, Partial<LogisticsInvoiceDoc>>;
  addInvoice: (doc: LogisticsInvoiceDoc) => void;
  updateInvoice: (invoiceNo: string, patch: Partial<LogisticsInvoiceDoc>) => void;
}

export const useLogisticsInvoiceStore = create<InvoiceStoreState>((set) => ({
  customInvoices: [],
  overrides: {},
  addInvoice: (doc) => set((s) => ({ customInvoices: [doc, ...s.customInvoices] })),
  updateInvoice: (invoiceNo, patch) =>
    set((s) => ({
      customInvoices: s.customInvoices.map((inv) =>
        inv.invoice_no === invoiceNo ? { ...inv, ...patch } : inv
      ),
      overrides: {
        ...s.overrides,
        [invoiceNo]: { ...(s.overrides[invoiceNo] || {}), ...patch },
      },
    })),
}));

export function buildAllInvoices(
  pos: PurchaseOrder[],
  movements: StockMovement[],
  customInvoices: LogisticsInvoiceDoc[],
  overrides: Record<string, Partial<LogisticsInvoiceDoc>>
): LogisticsInvoiceDoc[] {
  const grMovements = movements.filter((m) => m.movement_type === 'GR');

  const derived: LogisticsInvoiceDoc[] = pos
    .filter((p) => p.status !== 'REJECTED')
    .map((po, idx) => {
      const matchedGr = grMovements.find(
        (m) => m.ref_doc === po.po_no || m.material_name === po.material_name
      );
      const grQty = matchedGr ? matchedGr.qty : po.qty;
      const dpp = po.total_amount;
      const ppn = Math.round(dpp * 0.11);
      const isMatched = po.status === 'APPROVED' && grQty > 0;
      return {
        invoice_no: `MIRO-2026-${String(501 + idx).padStart(4, '0')}`,
        vendor_invoice_ref: `FP-010.004-26.${String(140 + idx).padStart(6, '0')}`,
        po_no: po.po_no,
        gr_doc_no: matchedGr?.doc_no || 'MENUNGGU-GR',
        vendor_name: po.vendor_name,
        material_code: po.material_code,
        material_name: po.material_name,
        po_qty: po.qty,
        gr_qty: matchedGr ? matchedGr.qty : 0,
        billed_qty: po.qty,
        po_amount: po.total_amount,
        dpp_amount: dpp,
        ppn_amount: ppn,
        gross_amount: dpp + ppn,
        invoice_date: '2026-12-15',
        due_date: '2027-01-14',
        match_status: isMatched ? 'MATCHED' : 'VARIANCE_HOLD',
        journal_no: matchedGr?.journal_no || '-',
        notes: isMatched
          ? '3-Way Match (PO, GR, Invoice) sesuai dan siap diposting ke AP.'
          : 'Menunggu penerimaan Goods Receipt (GR) atau persetujuan PO.',
      };
    });

  return [...customInvoices, ...derived].map((doc) => {
    const patch = overrides[doc.invoice_no];
    return patch ? { ...doc, ...patch } : doc;
  });
}
