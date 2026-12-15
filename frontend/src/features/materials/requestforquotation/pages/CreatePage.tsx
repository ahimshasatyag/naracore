import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useErpQuery } from '@/hooks/use-erp-query';
import type { Material, Vendor } from '@/types/erp';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { haloToast } from '@/components/ui/halo-toast';
import { Input, Label, Select } from '@/components/ui/form-controls';
import { MorphButton, useMorphAction } from '@/components/ui/morph-button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ErrorState, LoadingSkeleton } from '@/components/UiStates';
import { useRfqStore } from '@/features/materials/requestforquotation/rfq-store';

interface MMResponse {
  materials: Material[];
  vendors: Vendor[];
}

export const CreatePage: React.FC = () => {
  const navigate = useNavigate();
  const addRfq = useRfqStore((s) => s.addRfq);
  const { data, loading, error } = useErpQuery<MMResponse>('/api/mm', 'Gagal memuat master MM');

  const materials = data?.materials || [];
  const vendors = data?.vendors || [];

  const [collectiveNo, setCollectiveNo] = useState('COLL-2026-Q4');
  const [materialCode, setMaterialCode] = useState('');
  const [qty, setQty] = useState('100');
  const [deadlineDate, setDeadlineDate] = useState('2026-12-26');
  const [notes, setNotes] = useState('Harap sertakan harga franco gudang dan waktu pengiriman.');
  const [invitedVendors, setInvitedVendors] = useState<Record<string, boolean>>({});
  const [createdRfq, setCreatedRfq] = useState<string | null>(null);
  const submitMorph = useMorphAction();

  useEffect(() => {
    if (!materialCode && materials.length > 0) {
      setMaterialCode(materials[0].material_code);
    }
  }, [materialCode, materials]);

  const selectedMat = materials.find((m) => m.material_code === materialCode) || materials[0];
  const selectedVendors = vendors.filter((v) => invitedVendors[v.vendor_code] ?? true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMat || selectedVendors.length === 0) return;
    try {
      const rfqNo = await submitMorph.run(() => {
        const nextRfq = `RFQ-2026-${String(Date.now()).slice(-4)}`;
        addRfq({
          rfq_no: nextRfq,
          collective_no: collectiveNo,
          material_code: selectedMat.material_code,
          material_name: selectedMat.material_name,
          qty: Math.max(1, Number(qty) || 1),
          uom: selectedMat.uom,
          deadline_date: deadlineDate,
          status: 'SENT',
          notes,
          bids: selectedVendors.map((v) => ({
            vendor_code: v.vendor_code,
            vendor_name: v.vendor_name,
            quoted_price: selectedMat.unit_cost,
            lead_time_days: 7,
            bid_status: 'PENDING',
          })),
        });
        return nextRfq;
      });
      if (rfqNo) {
        setCreatedRfq(rfqNo);
        haloToast.success(`RFQ ${rfqNo} Terkirim`, `Undangan penawaran dikirim ke ${selectedVendors.length} vendor.`);
      }
    } catch (err) {
      haloToast.error('Gagal Mengirim RFQ', err instanceof Error ? err.message : 'Terjadi kesalahan.');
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
              to="/requestforquotation"
              aria-label="Kembali ke Request For Quotation"
              className="w-9 h-9 rounded-xl border border-border bg-background hover:bg-muted text-foreground inline-flex items-center justify-center shrink-0"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
                <path d="m12 19-7-7 7-7" />
                <path d="M19 12H5" />
              </svg>
            </Link>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-foreground m-0">
                Buat Request For Quotation Baru (ME41)
              </h1>
              <p className="text-xs text-[var(--ink-secondary)] m-0">
                Tentukan spesifikasi material, batas waktu penawaran, dan centang daftar vendor peserta tender.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <Label htmlFor="rfq-coll">Nomor Kolektif Tender</Label>
                <Input
                  id="rfq-coll"
                  required
                  value={collectiveNo}
                  onChange={(e) => setCollectiveNo(e.target.value)}
                  className="font-mono-num"
                />
              </div>
              <div>
                <Label htmlFor="rfq-mat">Material</Label>
                <Select
                  id="rfq-mat"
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
                <Label htmlFor="rfq-qty">Kuantitas ({selectedMat?.uom || 'Unit'})</Label>
                <Input
                  id="rfq-qty"
                  type="number"
                  min={1}
                  required
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                  className="font-mono-num"
                />
              </div>
              <div>
                <Label htmlFor="rfq-deadline">Batas Pemasukan Penawaran</Label>
                <Input
                  id="rfq-deadline"
                  type="date"
                  required
                  value={deadlineDate}
                  onChange={(e) => setDeadlineDate(e.target.value)}
                  className="font-mono-num"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="rfq-notes">Syarat & Catatan Tender</Label>
              <Input id="rfq-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>

            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-foreground m-0">
                Pilih Vendor Peserta RFQ ({selectedVendors.length} dipilih)
              </h2>
              <div className="rounded-xl border border-border overflow-hidden">
                <Table paginate={false}>
                  <TableHeader>
                    <tr>
                      <TableHead>Undang</TableHead>
                      <TableHead>Kode Vendor</TableHead>
                      <TableHead>Nama Pemasok</TableHead>
                      <TableHead>Kategori</TableHead>
                      <TableHead>Kota</TableHead>
                      <TableHead>Termin</TableHead>
                    </tr>
                  </TableHeader>
                  <TableBody>
                    {vendors.map((v) => {
                      const checked = invitedVendors[v.vendor_code] ?? true;
                      return (
                        <TableRow key={v.vendor_code}>
                          <TableCell>
                            <input
                              type="checkbox"
                              checked={checked}
                              aria-label={`Undang ${v.vendor_name}`}
                              onChange={(e) =>
                                setInvitedVendors((prev) => ({ ...prev, [v.vendor_code]: e.target.checked }))
                              }
                              className="w-4 h-4 accent-primary cursor-pointer"
                            />
                          </TableCell>
                          <TableCell className="font-mono-num font-semibold">{v.vendor_code}</TableCell>
                          <TableCell className="font-medium">{v.vendor_name}</TableCell>
                          <TableCell>{v.category}</TableCell>
                          <TableCell>{v.city}</TableCell>
                          <TableCell className="font-mono-num">{v.payment_term}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button type="button" variant="outline" onClick={() => navigate('/requestforquotation')}>
                Batal
              </Button>
              <MorphButton
                type="submit"
                status={submitMorph.status}
                disabled={!selectedMat || selectedVendors.length === 0}
                idleLabel={`Kirim RFQ ke ${selectedVendors.length} Vendor`}
                loadingLabel="Mengirim RFQ..."
                successLabel="RFQ Terkirim"
                errorLabel="Gagal"
              />
            </div>
          </form>
        </Card>
      )}
    </div>
  );
};

export default CreatePage;
