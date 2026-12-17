import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useErpQuery } from '@/hooks/use-erp-query';
import type { Material, Vendor } from '@/types/erp';
import { Badge } from '@/components/ui/badge';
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

export interface SourceListRecord {
  vendorCode: string;
  vendorName: string;
  materialCode: string;
  materialName: string;
  plant: string;
  validFrom: string;
  validTo: string;
  sourceType: 'FIXED' | 'APPROVED' | 'BLOCKED';
  mrpUsage: 'INCLUDE_MRP' | 'AUTO_PO' | 'MANUAL';
  notes: string;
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
  const [plant, setPlant] = useState('JKT1');
  const [validFrom, setValidFrom] = useState('2026-01-01');
  const [validTo, setValidTo] = useState('2026-12-31');
  const [sourceType, setSourceType] = useState<'FIXED' | 'APPROVED' | 'BLOCKED'>('FIXED');
  const [mrpUsage, setMrpUsage] = useState<'INCLUDE_MRP' | 'AUTO_PO' | 'MANUAL'>('INCLUDE_MRP');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!vendorCode && vendors.length > 0) setVendorCode(vendors[0].vendor_code);
    if (!materialCode && materials.length > 0) setMaterialCode(materials[0].material_code);
  }, [vendorCode, materialCode, vendors, materials]);

  const selectedVendor = vendors.find((v) => v.vendor_code === vendorCode) || vendors[0];
  const selectedMaterial = materials.find((m) => m.material_code === materialCode) || materials[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVendor || !selectedMaterial) return;
    const payload: SourceListRecord = {
      vendorCode: selectedVendor.vendor_code,
      vendorName: selectedVendor.vendor_name,
      materialCode: selectedMaterial.material_code,
      materialName: selectedMaterial.material_name,
      plant,
      validFrom,
      validTo,
      sourceType,
      mrpUsage,
      notes: notes.trim(),
    };
    await submitMorph.run(async () => {
      await new Promise((r) => window.setTimeout(r, 240));
      try {
        sessionStorage.setItem(`naracore:sourcelist:${payload.vendorCode}`, JSON.stringify(payload));
      } catch {
        // Ignore storage quota errors
      }
      return true;
    });
    haloToast.success(
      `Source List ${payload.vendorCode} Disimpan`,
      `${payload.vendorName} ditetapkan sebagai pemasok ${payload.sourceType} untuk ${payload.materialCode}.`
    );
    navigate(`/sourcelist/${encodeURIComponent(payload.vendorCode)}`, {
      state: { createdSourceList: payload },
    });
  };

  return (
    <Card className="rounded-2xl p-6 space-y-6">
      <div className="flex items-center gap-3 min-w-0">
        <Link
          to="/sourcelist"
          aria-label="Kembali ke Source List"
          className="w-9 h-9 rounded-xl border border-border bg-background hover:bg-muted text-foreground inline-flex items-center justify-center shrink-0 transition-colors"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
            <path d="m12 19-7-7 7-7" />
            <path d="M19 12H5" />
          </svg>
        </Link>
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-lg font-semibold tracking-tight text-foreground m-0">
              Buat Source List Baru (ME01)
            </h1>
            <Badge variant={sourceType === 'BLOCKED' ? 'destructive' : sourceType === 'FIXED' ? 'success' : 'info'}>
              {sourceType}
            </Badge>
          </div>
          <p className="text-xs text-[var(--ink-secondary)] m-0 mt-0.5">
            Tetapkan pemasok resmi (Fixed / Approved / Blocked), periode validitas, dan aturan MRP per plant.
          </p>
        </div>
      </div>

      {loading && !data && <LoadingSkeleton rows={4} />}
      {!loading && error && !data && (
        <ErrorState title="Gagal Memuat Data Master MM" message={error} onRetry={() => void reload()} />
      )}

      {(!loading || data) && !error && (
        vendors.length === 0 || materials.length === 0 ? (
          <EmptyState
            title="Master Vendor atau Material masih kosong"
            description="Tambahkan minimal satu vendor dan material sebelum mendaftarkan Source List."
          />
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
            <div className="xl:col-span-8 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="sl-vendor">Vendor Pemasok</Label>
                  <Select id="sl-vendor" value={vendorCode} onChange={(e) => setVendorCode(e.target.value)}>
                    {vendors.map((v) => (
                      <option key={v.vendor_code} value={v.vendor_code}>
                        {v.vendor_code} - {v.vendor_name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="sl-mat">Material Terkait</Label>
                  <Select id="sl-mat" value={materialCode} onChange={(e) => setMaterialCode(e.target.value)}>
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
                  <Label htmlFor="sl-plant">Plant / Lokasi</Label>
                  <Select id="sl-plant" value={plant} onChange={(e) => setPlant(e.target.value)}>
                    <option value="JKT1">JKT1 - Plant Jakarta</option>
                    <option value="SBY2">SBY2 - Plant Surabaya</option>
                    <option value="CKR3">CKR3 - Plant Cikarang</option>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="sl-from">Berlaku Dari</Label>
                  <Input
                    id="sl-from"
                    type="date"
                    required
                    value={validFrom}
                    onChange={(e) => setValidFrom(e.target.value)}
                    className="font-mono-num"
                  />
                </div>
                <div>
                  <Label htmlFor="sl-to">Berlaku Sampai</Label>
                  <Input
                    id="sl-to"
                    type="date"
                    required
                    value={validTo}
                    onChange={(e) => setValidTo(e.target.value)}
                    className="font-mono-num"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="sl-type">Status Sumber Pasokan</Label>
                  <Select
                    id="sl-type"
                    value={sourceType}
                    onChange={(e) => setSourceType(e.target.value as 'FIXED' | 'APPROVED' | 'BLOCKED')}
                  >
                    <option value="FIXED">FIXED - Pemasok Utama Terpilih</option>
                    <option value="APPROVED">APPROVED - Pemasok Alternatif Disetujui</option>
                    <option value="BLOCKED">BLOCKED - Diblokir Sementara</option>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="sl-mrp">Integrasi MRP</Label>
                  <Select
                    id="sl-mrp"
                    value={mrpUsage}
                    onChange={(e) => setMrpUsage(e.target.value as 'INCLUDE_MRP' | 'AUTO_PO' | 'MANUAL')}
                  >
                    <option value="INCLUDE_MRP">Sertakan pada MRP Live Run</option>
                    <option value="AUTO_PO">Otomatisasi Generate PO</option>
                    <option value="MANUAL">Pemilihan Manual Buyer</option>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="sl-notes">Catatan Kualifikasi Vendor</Label>
                <Textarea
                  id="sl-notes"
                  rows={4}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Tuliskan hasil audit mutu vendor, SLA pengiriman, atau alasan penunjukan sumber..."
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-border/60 pt-5">
                <Button type="button" variant="outline" onClick={() => navigate('/sourcelist')}>
                  Batal
                </Button>
                <MorphButton
                  type="submit"
                  status={submitMorph.status}
                  idleLabel="Simpan Source List"
                  loadingLabel="Menyimpan..."
                  successLabel="Tersimpan"
                />
              </div>
            </div>

            <aside className="xl:col-span-4 rounded-xl bg-muted/45 border border-border/70 p-5 space-y-4">
              <div className="text-sm font-semibold text-foreground">Ringkasan Source List</div>
              <dl className="space-y-3 text-xs m-0 border-t border-border/60 pt-4">
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Vendor</dt>
                  <dd className="font-medium text-foreground m-0 text-right">{selectedVendor?.vendor_name || '-'}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Material</dt>
                  <dd className="font-mono-num text-foreground m-0 text-right">{selectedMaterial?.material_code || '-'}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Plant &amp; Periode</dt>
                  <dd className="font-mono-num text-foreground m-0 text-right">
                    {plant} ({validFrom} s/d {validTo})
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Aturan MRP</dt>
                  <dd className="font-mono-num text-foreground m-0 text-right">{mrpUsage}</dd>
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
