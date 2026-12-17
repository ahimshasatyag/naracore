import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatIDR } from '@/lib/api';
import type { Material, Vendor } from '@/types/erp';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/form-controls';
import { haloToast } from '@/components/ui/halo-toast';
import { MorphButton, useMorphAction } from '@/components/ui/morph-button';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/UiStates';

interface MMResponse {
  vendors: Vendor[];
  materials: Material[];
}

export const CreatePage: React.FC = () => {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useErpQuery<MMResponse>(
    '/api/mm',
    'Gagal memuat master vendor & material'
  );
  const vendors = data?.vendors || [];
  const materials = data?.materials || [];
  const submitMorph = useMorphAction();

  const [vendorCode, setVendorCode] = useState('');
  const [materialCode, setMaterialCode] = useState('');
  const [netPrice, setNetPrice] = useState('');
  const [minOrderQty, setMinOrderQty] = useState('10');
  const [leadTimeDays, setLeadTimeDays] = useState('7');
  const [paymentTerm, setPaymentTerm] = useState('NET 30');
  const [incoterms, setIncoterms] = useState('CIF Jakarta');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!vendorCode && vendors.length > 0) {
      setVendorCode(vendors[0].vendor_code);
      setPaymentTerm(vendors[0].payment_term || 'NET 30');
    }
    if (!materialCode && materials.length > 0) {
      setMaterialCode(materials[0].material_code);
      setNetPrice(String(materials[0].unit_cost));
    }
  }, [vendorCode, materialCode, vendors, materials]);

  const selectedVendor = vendors.find((v) => v.vendor_code === vendorCode) || vendors[0];
  const selectedMaterial = materials.find((m) => m.material_code === materialCode) || materials[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMaterial || !selectedVendor) return;
    const createdPir = {
      pirCode: `PIR-${selectedMaterial.material_code}`,
      materialCode: selectedMaterial.material_code,
      materialName: selectedMaterial.material_name,
      uom: selectedMaterial.uom,
      warehouse: selectedMaterial.warehouse,
      valuationMethod: selectedMaterial.valuation_method,
      stockQty: selectedMaterial.stock_qty,
      reorderPoint: selectedMaterial.reorder_point,
      vendorCode: selectedVendor.vendor_code,
      vendorName: selectedVendor.vendor_name,
      netPrice: Number(netPrice) || selectedMaterial.unit_cost,
      minOrderQty: Number(minOrderQty) || 1,
      leadTimeDays: Number(leadTimeDays) || 7,
      paymentTerm: paymentTerm.trim() || 'NET 30',
      incoterms: incoterms.trim() || 'CIF Jakarta',
      notes: notes.trim(),
    };
    await submitMorph.run(async () => {
      await new Promise((r) => window.setTimeout(r, 260));
      try {
        sessionStorage.setItem(`naracore:pir:${createdPir.materialCode}`, JSON.stringify(createdPir));
      } catch {
        // Ignore storage quota errors
      }
      return true;
    });
    haloToast.success(
      `${createdPir.pirCode} Disimpan`,
      `Harga beli ${formatIDR(createdPir.netPrice)} untuk ${createdPir.vendorName} berhasil dicatat.`
    );
    navigate(`/purchasinginforecord/${encodeURIComponent(createdPir.materialCode)}`, {
      state: { createdPir },
    });
  };

  return (
    <Card className="rounded-2xl p-6 space-y-6">
      <div className="flex items-center gap-3 min-w-0">
        <Link
          to="/purchasinginforecord"
          aria-label="Kembali ke Purchasing Info Record"
          className="w-9 h-9 rounded-xl border border-border bg-background hover:bg-muted text-foreground inline-flex items-center justify-center shrink-0 transition-colors"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
            <path d="m12 19-7-7 7-7" />
            <path d="M19 12H5" />
          </svg>
        </Link>
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-foreground m-0">
            Buat Purchasing Info Record Baru (ME11)
          </h1>
          <p className="text-xs text-[var(--ink-secondary)] m-0 mt-0.5">
            Tetapkan harga kontrak, termin pembayaran, dan lead time pengiriman per kombinasi Vendor &amp; Material.
          </p>
        </div>
      </div>

      {loading && !data && <LoadingSkeleton rows={4} />}
      {!loading && error && !data && (
        <ErrorState
          title="Gagal Memuat Data Master MM"
          message={error}
          onRetry={() => void reload()}
        />
      )}

      {(!loading || data) && !error && (
        materials.length === 0 || vendors.length === 0 ? (
          <EmptyState
            title="Master Vendor atau Material masih kosong"
            description="Tambahkan minimal satu vendor dan material terlebih dahulu sebelum membuat Purchasing Info Record."
          />
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
            <div className="xl:col-span-8 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="pir-vendor">Vendor Pemasok</Label>
                  <Select
                    id="pir-vendor"
                    value={vendorCode}
                    onChange={(e) => {
                      setVendorCode(e.target.value);
                      const v = vendors.find((x) => x.vendor_code === e.target.value);
                      if (v) setPaymentTerm(v.payment_term);
                    }}
                  >
                    {vendors.map((v) => (
                      <option key={v.vendor_code} value={v.vendor_code}>
                        {v.vendor_code} - {v.vendor_name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="pir-mat">Material</Label>
                  <Select
                    id="pir-mat"
                    value={materialCode}
                    onChange={(e) => {
                      setMaterialCode(e.target.value);
                      const m = materials.find((x) => x.material_code === e.target.value);
                      if (m) setNetPrice(String(m.unit_cost));
                    }}
                  >
                    {materials.map((m) => (
                      <option key={m.material_code} value={m.material_code}>
                        {m.material_code} - {m.material_name}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="pir-price">Harga Beli Netto (IDR)</Label>
                  <Input
                    id="pir-price"
                    type="number"
                    min={1}
                    required
                    value={netPrice}
                    onChange={(e) => setNetPrice(e.target.value)}
                    className="font-mono-num"
                  />
                </div>
                <div>
                  <Label htmlFor="pir-moq">Min. Order Qty ({selectedMaterial?.uom || 'Unit'})</Label>
                  <Input
                    id="pir-moq"
                    type="number"
                    min={1}
                    required
                    value={minOrderQty}
                    onChange={(e) => setMinOrderQty(e.target.value)}
                    className="font-mono-num"
                  />
                </div>
                <div>
                  <Label htmlFor="pir-lead">Planned Delivery (Hari)</Label>
                  <Input
                    id="pir-lead"
                    type="number"
                    min={1}
                    required
                    value={leadTimeDays}
                    onChange={(e) => setLeadTimeDays(e.target.value)}
                    className="font-mono-num"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="pir-term">Termin Pembayaran</Label>
                  <Input id="pir-term" value={paymentTerm} onChange={(e) => setPaymentTerm(e.target.value)} className="font-mono-num" />
                </div>
                <div>
                  <Label htmlFor="pir-inco">Incoterms</Label>
                  <Input id="pir-inco" value={incoterms} onChange={(e) => setIncoterms(e.target.value)} />
                </div>
              </div>

              <div>
                <Label htmlFor="pir-notes">Catatan Kondisi Harga</Label>
                <Textarea
                  id="pir-notes"
                  rows={4}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Tuliskan ketentuan diskon volume, syarat pengiriman, atau validitas kontrak harga..."
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-border/60 pt-5">
                <Button type="button" variant="outline" onClick={() => navigate('/purchasinginforecord')}>
                  Batal
                </Button>
                <MorphButton
                  type="submit"
                  status={submitMorph.status}
                  idleLabel="Simpan Info Record"
                  loadingLabel="Menyimpan..."
                  successLabel="Tersimpan"
                />
              </div>
            </div>

            <aside className="xl:col-span-4 rounded-xl bg-muted/45 border border-border/70 p-5 space-y-4">
              <div className="text-sm font-semibold text-foreground">Ringkasan Info Record</div>
              <dl className="space-y-3 text-xs m-0 border-t border-border/60 pt-4">
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Kode PIR</dt>
                  <dd className="font-mono-num font-semibold text-primary m-0">
                    PIR-{selectedMaterial?.material_code || '-'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Vendor</dt>
                  <dd className="font-medium text-foreground m-0 text-right">{selectedVendor?.vendor_name || '-'}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Harga Netto</dt>
                  <dd className="font-mono-num font-semibold text-foreground m-0">
                    {formatIDR(Number(netPrice) || 0)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Lead Time &amp; Termin</dt>
                  <dd className="font-mono-num text-foreground m-0">
                    {leadTimeDays} hari &middot; {paymentTerm}
                  </dd>
                </div>
              </dl>
            </aside>
          </form>
        )
      )}
    </Card>
  );
};

export default CreatePage;
