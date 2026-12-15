import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatIDR } from '@/lib/api';
import type { Material, Vendor } from '@/types/erp';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { haloToast } from '@/components/ui/halo-toast';
import { Input, Label, Select } from '@/components/ui/form-controls';
import { MorphButton, useMorphAction } from '@/components/ui/morph-button';
import { ErrorState, LoadingSkeleton } from '@/components/UiStates';
import { useAgreementStore } from '@/features/materials/outlineagreement/agreement-store';

interface MMResponse {
  vendors: Vendor[];
  materials: Material[];
}

export const CreatePage: React.FC = () => {
  const navigate = useNavigate();
  const addAgreement = useAgreementStore((s) => s.addAgreement);
  const { data, loading, error } = useErpQuery<MMResponse>('/api/mm', 'Gagal memuat master MM');

  const vendors = data?.vendors || [];
  const materials = data?.materials || [];

  const [agreementType, setAgreementType] = useState<'WK' | 'MK'>('WK');
  const [vendorCode, setVendorCode] = useState('');
  const [materialCode, setMaterialCode] = useState('');
  const [validFrom, setValidFrom] = useState('2026-01-01');
  const [validTo, setValidTo] = useState('2026-12-31');
  const [targetValue, setTargetValue] = useState('500000000');
  const [notes, setNotes] = useState('Kontrak payung pengadaan bahan baku tahunan');
  const submitMorph = useMorphAction();

  useEffect(() => {
    if (!vendorCode && vendors.length > 0) setVendorCode(vendors[0].vendor_code);
    if (!materialCode && materials.length > 0) setMaterialCode(materials[0].material_code);
  }, [materialCode, materials, vendorCode, vendors]);

  const selectedVendor = vendors.find((v) => v.vendor_code === vendorCode) || vendors[0];
  const selectedMat = materials.find((m) => m.material_code === materialCode) || materials[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVendor || !selectedMat) return;
    try {
      const ctrNo = await submitMorph.run(() => {
        const nextNo = `CTR-2026-${String(Date.now()).slice(-4)}`;
        addAgreement({
          contract_no: nextNo,
          agreement_type: agreementType,
          vendor_code: selectedVendor.vendor_code,
          vendor_name: selectedVendor.vendor_name,
          material_code: selectedMat.material_code,
          material_name: selectedMat.material_name,
          valid_from: validFrom,
          valid_to: validTo,
          target_value: Math.max(1, Number(targetValue) || 1),
          released_value: 0,
          payment_term: selectedVendor.payment_term,
          status: 'ACTIVE',
          notes,
        });
        return nextNo;
      });
      if (ctrNo) {
        haloToast.success(
          `Kontrak ${ctrNo} Dibuat`,
          `Kontrak ${agreementType} dengan ${selectedVendor.vendor_name} senilai ${formatIDR(Number(targetValue) || 0)} aktif.`
        );
        navigate(`/outlineagreement/${encodeURIComponent(ctrNo)}`);
      }
    } catch (err) {
      haloToast.error('Gagal Membuat Kontrak', err instanceof Error ? err.message : 'Terjadi kesalahan.');
    }
  };

  return (
    <div className="space-y-4">
      {loading && <LoadingSkeleton rows={3} />}
      {!loading && error && <ErrorState message={error} />}

      {!loading && (
        <Card className="rounded-2xl p-6 space-y-6">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/outlineagreement"
              aria-label="Kembali ke Outline Agreements"
              className="w-9 h-9 rounded-xl border border-border bg-background hover:bg-muted text-foreground inline-flex items-center justify-center shrink-0"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
                <path d="m12 19-7-7 7-7" />
                <path d="M19 12H5" />
              </svg>
            </Link>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-foreground m-0">
                Buat Outline Agreement Baru (ME31K)
              </h1>
              <p className="text-xs text-[var(--ink-secondary)] m-0">
                Susun kontrak payung jangka panjang (Value Contract WK atau Quantity Contract MK) dengan pemasok.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="ctr-type">Jenis Kontrak</Label>
                <Select
                  id="ctr-type"
                  value={agreementType}
                  onChange={(e) => setAgreementType(e.target.value as 'WK' | 'MK')}
                >
                  <option value="WK">WK - Value Contract (Berdasarkan Nilai)</option>
                  <option value="MK">MK - Quantity Contract (Berdasarkan Kuantitas)</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="ctr-vendor">Vendor / Pemasok</Label>
                <Select
                  id="ctr-vendor"
                  value={selectedVendor?.vendor_code || ''}
                  onChange={(e) => setVendorCode(e.target.value)}
                >
                  {vendors.map((v) => (
                    <option key={v.vendor_code} value={v.vendor_code}>
                      {v.vendor_code} - {v.vendor_name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="ctr-mat">Material Utama</Label>
                <Select
                  id="ctr-mat"
                  value={selectedMat?.material_code || ''}
                  onChange={(e) => setMaterialCode(e.target.value)}
                >
                  {materials.map((m) => (
                    <option key={m.material_code} value={m.material_code}>
                      {m.material_code} - {m.material_name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="ctr-from">Berlaku Mulai</Label>
                <Input
                  id="ctr-from"
                  type="date"
                  required
                  value={validFrom}
                  onChange={(e) => setValidFrom(e.target.value)}
                  className="font-mono-num"
                />
              </div>
              <div>
                <Label htmlFor="ctr-to">Berlaku Hingga</Label>
                <Input
                  id="ctr-to"
                  type="date"
                  required
                  value={validTo}
                  onChange={(e) => setValidTo(e.target.value)}
                  className="font-mono-num"
                />
              </div>
              <div>
                <Label htmlFor="ctr-target">Target Nilai Kontrak (IDR)</Label>
                <Input
                  id="ctr-target"
                  type="number"
                  min={1}
                  required
                  value={targetValue}
                  onChange={(e) => setTargetValue(e.target.value)}
                  className="font-mono-num"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="ctr-notes">Klausul & Catatan Kontrak</Label>
              <Input id="ctr-notes" required value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button type="button" variant="outline" onClick={() => navigate('/outlineagreement')}>
                Batal
              </Button>
              <MorphButton
                type="submit"
                status={submitMorph.status}
                idleLabel="Simpan Outline Agreement"
                loadingLabel="Menyimpan Kontrak..."
                successLabel="Kontrak Aktif"
              />
            </div>
          </form>
        </Card>
      )}
    </div>
  );
};

export default CreatePage;
