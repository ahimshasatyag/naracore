import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useErpQuery } from '@/hooks/use-erp-query';
import { apiRequest, formatIDR } from '@/lib/api';
import type { Material, PurchaseOrder, Vendor } from '@/types/erp';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { haloToast } from '@/components/ui/halo-toast';
import { Input, Label, Select } from '@/components/ui/form-controls';
import { MorphButton, useMorphAction } from '@/components/ui/morph-button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';

interface MMResponse {
  vendors: Vendor[];
  materials: Material[];
}

interface POLineDraft {
  id: number;
  materialCode: string;
  qty: number;
  unitPrice: number;
}

export const CreatePage: React.FC = () => {
  const { token } = useAuth();
  const navigate = useNavigate();
  const { data, loading, error, setError, invalidate } = useErpQuery<MMResponse>(
    '/api/mm',
    'Gagal memuat master Vendor & Material'
  );

  const vendors = data?.vendors || [];
  const materials = data?.materials || [];

  const [vendorCode, setVendorCode] = useState('VND-001');
  const [purchasingOrg, setPurchasingOrg] = useState('PORG-1000');
  const [incoterms, setIncoterms] = useState('FOB Jakarta');
  const [deliveryDate, setDeliveryDate] = useState('2026-12-28');
  const [lines, setLines] = useState<POLineDraft[]>([
    { id: 1, materialCode: 'MAT-STL-01', qty: 50, unitPrice: 485000 },
  ]);
  const [notice, setNotice] = useState<string | null>(null);
  const submitMorph = useMorphAction();

  useEffect(() => {
    if (vendors.length > 0 && !vendors.some((v) => v.vendor_code === vendorCode)) {
      setVendorCode(vendors[0].vendor_code);
    }
  }, [vendorCode, vendors]);

  const selectedVendor = vendors.find((v) => v.vendor_code === vendorCode);
  const subtotal = lines.reduce((sum, l) => sum + l.qty * l.unitPrice, 0);
  const taxPpn = Math.round(subtotal * 0.11);
  const grandTotal = subtotal + taxPpn;
  const needsApproval = subtotal >= 50_000_000;

  const updateLine = (id: number, patch: Partial<POLineDraft>) => {
    setLines((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  };

  const addLine = () => {
    const nextMat = materials[lines.length % Math.max(materials.length, 1)];
    setLines((prev) => [
      ...prev,
      {
        id: Date.now(),
        materialCode: nextMat?.material_code || 'MAT-STL-01',
        qty: 10,
        unitPrice: nextMat?.unit_cost || 485000,
      },
    ]);
  };

  const removeLine = (id: number) => {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((l) => l.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setError(null);
    try {
      const primary = lines[0];
      const created = await submitMorph.run(() =>
        apiRequest<PurchaseOrder>('/api/mm/purchase-orders', token, {
          method: 'POST',
          body: JSON.stringify({
            vendor_code: vendorCode,
            material_code: primary.materialCode,
            qty: primary.qty,
            unit_price: primary.unitPrice,
          }),
        })
      );
      if (created) {
        const msg =
          created.status === 'OPEN'
            ? `PO ${created.po_no} dibuat (nilai >= Rp 50 Jt, dikirim ke My Inbox Approval Center).`
            : `PO ${created.po_no} disetujui otomatis (APPROVED) dan siap diterima di Gudang (MIGO).`;
        setNotice(msg);
        haloToast.success(`Purchase Order ${created.po_no} Terbit`, msg);
        invalidate(['/api/mm', '/api/dashboard']);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menerbitkan Purchase Order';
      setError(msg);
      haloToast.error('Gagal Menerbitkan PO', msg);
    }
  };

  return (
    <div className="space-y-4">
      {loading && <LoadingSkeleton rows={3} />}
      {!loading && error && <ErrorState message={error} />}

      {!loading && (
        <Card className="rounded-2xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Link
                to="/purchaseorder"
                aria-label="Kembali ke Purchase Orders"
                className="w-9 h-9 rounded-xl border border-border bg-background hover:bg-muted text-foreground inline-flex items-center justify-center shrink-0"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
                  <path d="m12 19-7-7 7-7" />
                  <path d="M19 12H5" />
                </svg>
              </Link>
              <div className="min-w-0">
                <h1 className="text-lg font-semibold tracking-tight text-foreground m-0">
                  Buat Purchase Order Baru (ME21N)
                </h1>
                <p className="text-xs text-[var(--ink-secondary)] m-0">
                  Kontrak pemesanan resmi ke pemasok lengkap dengan termin pembayaran, incoterms, dan kalkulasi PPN 11%.
                </p>
              </div>
            </div>
            <StatusBadge status={needsApproval ? 'OPEN' : 'APPROVED'} />
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <Label htmlFor="po-vendor">Vendor / Pemasok</Label>
                <Select id="po-vendor" value={vendorCode} onChange={(e) => setVendorCode(e.target.value)}>
                  {vendors.map((v) => (
                    <option key={v.vendor_code} value={v.vendor_code}>
                      {v.vendor_code} - {v.vendor_name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="po-org">Purchasing Org</Label>
                <Select id="po-org" value={purchasingOrg} onChange={(e) => setPurchasingOrg(e.target.value)}>
                  <option value="PORG-1000">PORG-1000 - Pusat Jakarta</option>
                  <option value="PORG-2000">PORG-2000 - Pabrik Cikarang</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="po-inco">Incoterms & Termin</Label>
                <Input
                  id="po-inco"
                  type="text"
                  value={`${incoterms} (${selectedVendor?.payment_term || 'NET30'})`}
                  onChange={(e) => setIncoterms(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="po-deliv">Target Pengiriman</Label>
                <Input
                  id="po-deliv"
                  type="date"
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  className="font-mono-num"
                />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-foreground m-0">Item Pesanan Pembelian (PO Line Items)</h2>
                <Button type="button" variant="outline" size="sm" onClick={addLine}>
                  + Tambah Baris Item
                </Button>
              </div>
              <div className="rounded-xl border border-border overflow-hidden">
                <Table paginate={false}>
                  <TableHeader>
                    <tr>
                      <TableHead>Item</TableHead>
                      <TableHead>Material</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead className="text-right">Harga Satuan (IDR)</TableHead>
                      <TableHead className="text-right">Subtotal</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </tr>
                  </TableHeader>
                  <TableBody>
                    {lines.map((line, idx) => (
                      <TableRow key={line.id}>
                        <TableCell className="font-mono-num text-xs text-muted-foreground">
                          {(idx + 1) * 10}
                        </TableCell>
                        <TableCell>
                          <Select
                            aria-label={`Material item ${idx + 1}`}
                            value={line.materialCode}
                            onChange={(e) => {
                              const found = materials.find((m) => m.material_code === e.target.value);
                              updateLine(line.id, {
                                materialCode: e.target.value,
                                unitPrice: found ? found.unit_cost : line.unitPrice,
                              });
                            }}
                            className="h-9 text-xs"
                          >
                            {materials.map((m) => (
                              <option key={m.material_code} value={m.material_code}>
                                {m.material_code} - {m.material_name}
                              </option>
                            ))}
                          </Select>
                        </TableCell>
                        <TableCell className="text-right">
                          <Input
                            type="number"
                            min={1}
                            aria-label={`Qty item ${idx + 1}`}
                            value={line.qty}
                            onChange={(e) => updateLine(line.id, { qty: Math.max(1, Number(e.target.value) || 1) })}
                            className="w-24 ml-auto text-right font-mono-num h-9 text-xs"
                          />
                        </TableCell>
                        <TableCell className="text-right">
                          <Input
                            type="number"
                            min={1}
                            aria-label={`Harga item ${idx + 1}`}
                            value={line.unitPrice}
                            onChange={(e) =>
                              updateLine(line.id, { unitPrice: Math.max(1, Number(e.target.value) || 1) })
                            }
                            className="w-36 ml-auto text-right font-mono-num h-9 text-xs"
                          />
                        </TableCell>
                        <TableCell className="text-right font-mono-num font-semibold whitespace-nowrap">
                          {formatIDR(line.qty * line.unitPrice)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={lines.length <= 1}
                            onClick={() => removeLine(line.id)}
                          >
                            Hapus
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-2">
              <div className="rounded-xl bg-muted/50 border border-border/70 p-4 space-y-1.5 text-xs min-w-[280px]">
                <div className="flex justify-between gap-6">
                  <span className="text-muted-foreground">Subtotal DPP</span>
                  <span className="font-mono-num font-medium">{formatIDR(subtotal)}</span>
                </div>
                <div className="flex justify-between gap-6">
                  <span className="text-muted-foreground">PPN Masukan (11%)</span>
                  <span className="font-mono-num font-medium">{formatIDR(taxPpn)}</span>
                </div>
                <div className="flex justify-between gap-6 pt-2 border-t border-border/70 text-sm font-semibold">
                  <span>Grand Total PO</span>
                  <span className="font-mono-num">{formatIDR(grandTotal)}</span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <Button type="button" variant="outline" onClick={() => navigate('/purchaseorder')}>
                  Batal
                </Button>
                <MorphButton
                  type="submit"
                  status={submitMorph.status}
                  idleLabel="Terbitkan Purchase Order"
                  loadingLabel="Menerbitkan PO..."
                  successLabel="PO Terbit"
                  errorLabel="Gagal"
                />
              </div>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
};

export default CreatePage;
