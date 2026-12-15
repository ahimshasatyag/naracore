import { create } from 'zustand';
import type { Material, PurchaseOrder, Vendor } from '@/types/erp';

export interface OutlineAgreementDoc {
  contract_no: string;
  agreement_type: 'WK' | 'MK';
  vendor_code: string;
  vendor_name: string;
  material_code: string;
  material_name: string;
  valid_from: string;
  valid_to: string;
  target_value: number;
  released_value: number;
  payment_term: string;
  status: 'ACTIVE' | 'OPEN' | 'EXPIRED';
  notes: string;
}

interface AgreementStoreState {
  customAgreements: OutlineAgreementDoc[];
  overrides: Record<string, Partial<OutlineAgreementDoc>>;
  addAgreement: (doc: OutlineAgreementDoc) => void;
  updateAgreement: (contractNo: string, patch: Partial<OutlineAgreementDoc>) => void;
}

export const useAgreementStore = create<AgreementStoreState>((set) => ({
  customAgreements: [],
  overrides: {},
  addAgreement: (doc) => set((s) => ({ customAgreements: [doc, ...s.customAgreements] })),
  updateAgreement: (contractNo, patch) =>
    set((s) => ({
      customAgreements: s.customAgreements.map((a) =>
        a.contract_no === contractNo ? { ...a, ...patch } : a
      ),
      overrides: {
        ...s.overrides,
        [contractNo]: { ...(s.overrides[contractNo] || {}), ...patch },
      },
    })),
}));

export function buildAllAgreements(
  vendors: Vendor[],
  materials: Material[],
  pos: PurchaseOrder[],
  customAgreements: OutlineAgreementDoc[],
  overrides: Record<string, Partial<OutlineAgreementDoc>>
): OutlineAgreementDoc[] {
  const derived: OutlineAgreementDoc[] = vendors.map((v, idx) => {
    const mat = materials[idx % Math.max(materials.length, 1)];
    const vendorPos = pos.filter((p) => p.vendor_name === v.vendor_name);
    const released = vendorPos.reduce((sum, p) => sum + p.total_amount, 0);
    const target = Math.max(released * 2, 250_000_000);
    return {
      contract_no: `CTR-2026-${String(401 + idx).padStart(4, '0')}`,
      agreement_type: idx % 2 === 0 ? 'WK' : 'MK',
      vendor_code: v.vendor_code,
      vendor_name: v.vendor_name,
      material_code: mat?.material_code || 'MAT-STL-01',
      material_name: mat?.material_name || 'Material Utama',
      valid_from: '2026-01-01',
      valid_to: '2026-12-31',
      target_value: target,
      released_value: released,
      payment_term: v.payment_term,
      status: 'ACTIVE',
      notes: `Kontrak payung tahunan kategori ${v.category} (${v.city}).`,
    };
  });

  return [...customAgreements, ...derived].map((doc) => {
    const patch = overrides[doc.contract_no];
    return patch ? { ...doc, ...patch } : doc;
  });
}
