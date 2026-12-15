import { create } from 'zustand';
import type { Material, PurchaseOrder } from '@/types/erp';

export interface PurchaseRequisitionItem {
  pr_no: string;
  material_code: string;
  material_name: string;
  warehouse: string;
  qty: number;
  uom: string;
  est_unit_cost: number;
  est_total: number;
  required_date: string;
  requester: string;
  priority: 'NORMAL' | 'HIGH';
  status: 'OPEN' | 'APPROVED' | 'CONVERTED';
  notes: string;
}

interface PRStoreState {
  customRequisitions: PurchaseRequisitionItem[];
  overrides: Record<string, Partial<PurchaseRequisitionItem>>;
  addRequisition: (item: PurchaseRequisitionItem) => void;
  updateRequisition: (prNo: string, patch: Partial<PurchaseRequisitionItem>) => void;
}

export const usePurchaseRequisitionStore = create<PRStoreState>((set) => ({
  customRequisitions: [],
  overrides: {},
  addRequisition: (item) =>
    set((s) => ({ customRequisitions: [item, ...s.customRequisitions] })),
  updateRequisition: (prNo, patch) =>
    set((s) => ({
      customRequisitions: s.customRequisitions.map((r) =>
        r.pr_no === prNo ? { ...r, ...patch } : r
      ),
      overrides: {
        ...s.overrides,
        [prNo]: { ...(s.overrides[prNo] || {}), ...patch },
      },
    })),
}));

export function buildAllRequisitions(
  materials: Material[],
  pos: PurchaseOrder[],
  customRequisitions: PurchaseRequisitionItem[],
  overrides: Record<string, Partial<PurchaseRequisitionItem>>
): PurchaseRequisitionItem[] {
  const derivedFromMaterials: PurchaseRequisitionItem[] = materials.map((m, idx) => {
    const shortage = m.stock_qty <= m.reorder_point;
    const reqQty = shortage ? Math.max(m.reorder_point * 2 - m.stock_qty, 10) : Math.max(m.reorder_point, 10);
    return {
      pr_no: `PR-2026-${String(101 + idx).padStart(4, '0')}`,
      material_code: m.material_code,
      material_name: m.material_name,
      warehouse: m.warehouse,
      qty: reqQty,
      uom: m.uom,
      est_unit_cost: m.unit_cost,
      est_total: reqQty * m.unit_cost,
      required_date: '2026-12-22',
      requester: 'PPIC / Warehouse Planning',
      priority: shortage ? 'HIGH' : 'NORMAL',
      status: shortage ? 'OPEN' : 'APPROVED',
      notes: shortage
        ? `Stok (${m.stock_qty} ${m.uom}) di bawah reorder point (${m.reorder_point} ${m.uom}).`
        : `Permintaan pengisian stok berkala gudang ${m.warehouse}.`,
    };
  });

  const derivedFromPOs: PurchaseRequisitionItem[] = pos.map((p, idx) => ({
    pr_no: `PR-2026-${String(201 + idx).padStart(4, '0')}`,
    material_code: p.material_code,
    material_name: p.material_name,
    warehouse: 'WH-JKT-01',
    qty: p.qty,
    uom: 'UNIT',
    est_unit_cost: p.unit_price,
    est_total: p.total_amount,
    required_date: '2026-12-20',
    requester: p.vendor_name,
    priority: p.status === 'OPEN' ? 'HIGH' : 'NORMAL',
    status: p.status === 'APPROVED' ? 'CONVERTED' : 'OPEN',
    notes: `Terkait dengan dokumen ${p.po_no}.`,
  }));

  return [...customRequisitions, ...derivedFromMaterials, ...derivedFromPOs].map((item) => {
    const patch = overrides[item.pr_no];
    return patch ? { ...item, ...patch } : item;
  });
}
