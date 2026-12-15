import { create } from 'zustand';
import type { Material, Vendor } from '@/types/erp';

export interface RfqVendorBid {
  vendor_code: string;
  vendor_name: string;
  quoted_price: number;
  lead_time_days: number;
  bid_status: 'PENDING' | 'SUBMITTED' | 'AWARDED';
}

export interface RfqDocument {
  rfq_no: string;
  collective_no: string;
  material_code: string;
  material_name: string;
  qty: number;
  uom: string;
  deadline_date: string;
  status: 'SENT' | 'QUOTED' | 'AWARDED';
  notes: string;
  bids: RfqVendorBid[];
}

interface RfqStoreState {
  customRfqs: RfqDocument[];
  overrides: Record<string, Partial<RfqDocument>>;
  addRfq: (doc: RfqDocument) => void;
  updateRfq: (rfqNo: string, patch: Partial<RfqDocument>) => void;
}

export const useRfqStore = create<RfqStoreState>((set) => ({
  customRfqs: [],
  overrides: {},
  addRfq: (doc) => set((s) => ({ customRfqs: [doc, ...s.customRfqs] })),
  updateRfq: (rfqNo, patch) =>
    set((s) => ({
      customRfqs: s.customRfqs.map((r) => (r.rfq_no === rfqNo ? { ...r, ...patch } : r)),
      overrides: {
        ...s.overrides,
        [rfqNo]: { ...(s.overrides[rfqNo] || {}), ...patch },
      },
    })),
}));

export function buildAllRfqs(
  materials: Material[],
  vendors: Vendor[],
  customRfqs: RfqDocument[],
  overrides: Record<string, Partial<RfqDocument>>
): RfqDocument[] {
  const derived: RfqDocument[] = materials.map((m, idx) => {
    const reqQty = Math.max(m.reorder_point, 20);
    const bids: RfqVendorBid[] = vendors.map((v, vIdx) => ({
      vendor_code: v.vendor_code,
      vendor_name: v.vendor_name,
      quoted_price: Math.round(m.unit_cost * (1 + (vIdx - 1) * 0.03)),
      lead_time_days: 5 + vIdx * 2,
      bid_status: vIdx === 0 ? 'SUBMITTED' : 'PENDING',
    }));
    return {
      rfq_no: `RFQ-2026-${String(301 + idx).padStart(4, '0')}`,
      collective_no: `COLL-2026-Q4`,
      material_code: m.material_code,
      material_name: m.material_name,
      qty: reqQty,
      uom: m.uom,
      deadline_date: '2026-12-24',
      status: idx === 0 ? 'QUOTED' : 'SENT',
      notes: `Permintaan penawaran harga pengadaan ${m.material_name} untuk gudang ${m.warehouse}.`,
      bids,
    };
  });

  return [...customRfqs, ...derived].map((doc) => {
    const patch = overrides[doc.rfq_no];
    return patch ? { ...doc, ...patch } : doc;
  });
}
