import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatIDR } from '@/lib/api';
import type { PurchaseOrder, Vendor } from '@/types/erp';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/form-controls';
import { haloToast } from '@/components/ui/halo-toast';
import { MorphButton, useMorphAction } from '@/components/ui/morph-button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';
import type { SourceListRecord } from './CreatePage';

interface MMResponse {
  vendors: Vendor[];
  purchase_orders: PurchaseOrder[];
}

export const DetailEditPage: React.FC = () => {
  const { id: paramId } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useErpQuery<MMResponse>(
    '/api/mm',
    'Gagal memuat detail Source List'
  );

  const docId = useMemo(() => {
    if (paramId) return decodeURIComponent(paramId);
    const segments = location.pathname.replace(/^\/+/, '').split('/').filter(Boolean);
    return segments.length >= 2 ? decodeURIComponent(segments.slice(1).join('/')) : '';
  }, [paramId, location.pathname]);

  const savedSource = useMemo<SourceListRecord | null>(() => {
    const fromState = (location.state as { createdSourceList?: SourceListRecord } | null)?.createdSourceList;
    if (fromState) return fromState;
    if (!docId) return null;
    try {
      const raw = sessionStorage.getItem(`naracore:sourcelist:${docId}`);
      return raw ? (JSON.parse(raw) as SourceListRecord) : null;
    } catch {
      return null;
    }
  }, [docId, location.state]);

  const vendor = useMemo(() => {
    const list = data?.vendors || [];
    const found = list.find((v) => v.vendor_code === docId);
    if (found) return found;
    if (savedSource) {
      return {
        vendor_code: savedSource.vendorCode,
        vendor_name: savedSource.vendorName,
        category: 'Approved Vendor',
        city: '-',
        payment_term: 'NET 30',
        rating: 5,
        is_active: savedSource.sourceType !== 'BLOCKED',
      } as Vendor;
    }
    return null;
  }, [data?.vendors, docId, savedSource]);

  const vendorPos = useMemo(() => {
    if (!vendor) return [];
    return (data?.purchase_orders || []).filter(
      (p) => p.vendor_code === vendor.vendor_code || p.vendor_name === vendor.vendor_name
    );
  }, [data?.purchase_orders, vendor]);

  const [editing, setEditing] = useState(false);
  const [plant, setPlant] = useState('JKT1');
  const [validFrom, setValidFrom] = useState('2026-01-01');
  const [validTo, setValidTo] = useState('2026-12-31');
  const [sourceType, setSourceType] = useState<'FIXED' | 'APPROVED' | 'BLOCKED'>('FIXED');
  const [mrpUsage, setMrpUsage] = useState<'INCLUDE_MRP' | 'AUTO_PO' | 'MANUAL'>('INCLUDE_MRP');
  const [notes, setNotes] = useState('');
  const saveMorph = useMorphAction();

  useEffect(() => {
    if (savedSource) {
      setPlant(savedSource.plant);
      setValidFrom(savedSource.validFrom);
      setValidTo(savedSource.validTo);
      setSourceType(savedSource.sourceType);
      setMrpUsage(savedSource.mrpUsage);
      setNotes(savedSource.notes);
    }
  }, [savedSource]);

  if (loading && !data && !savedSource) return <LoadingSkeleton rows={4} />;
  if (!loading && error && !data && !savedSource) {
    return <ErrorState title="Gagal Memuat Detail Source List" message={error} onRetry={() => void reload()} />;
  }
  if (!vendor) {
    return (
      <Card className="rounded-2xl p-6 space-y-4">
        <EmptyState
          title="Source List Tidak Ditemukan"
          description="Kode vendor yang diminta tidak tersedia dalam daftar sumber pasokan."
          action={
            <Button type="button" onClick={() => navigate('/sourcelist')}>
              Kembali ke Source List
            </Button>
          }
        />
      </Card>
    );
  }

  const handleSave = async () => {
    await saveMorph.run(async () => {
      await new Promise((r) => window.setTimeout(r, 240));
      try {
        const updated: SourceListRecord = {
          vendorCode: vendor.vendor_code,
          vendorName: vendor.vendor_name,
          materialCode: savedSource?.materialCode || 'ALL',
          materialName: savedSource?.materialName || vendor.category,
          plant,
          validFrom,
          validTo,
          sourceType,
          mrpUsage,
          notes,
        };
        sessionStorage.setItem(`naracore:sourcelist:${vendor.vendor_code}`, JSON.stringify(updated));
      } catch {
        // Ignore storage errors
      }
      return true;
    });
    setEditing(false);
    haloToast.success(`Source List ${vendor.vendor_code} Diperbarui`, 'Perubahan aturan pasokan berhasil disimpan.');
  };

  return (
    <Card className="rounded-2xl p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-lg font-semibold tracking-tight text-foreground m-0 truncate">
                {vendor.vendor_name}
              </h1>
              <StatusBadge status={sourceType === 'BLOCKED' ? 'REJECTED' : 'ACTIVE'} />
            </div>
            <p className="text-xs text-[var(--ink-secondary)] m-0 mt-0.5">
              <span className="font-mono-num">{vendor.vendor_code}</span> &middot; {vendor.category} ({vendor.city})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button type="button" size="sm" onClick={() => navigate('/quotationcomparison')}>
            Bandingkan RFQ
          </Button>
          {editing ? (
            <>
              <Button type="button" size="sm" variant="outline" onClick={() => setEditing(false)}>
                Batal
              </Button>
              <MorphButton
                type="button"
                size="sm"
                status={saveMorph.status}
                onClick={() => void handleSave()}
                idleLabel="Simpan Perubahan"
                loadingLabel="Menyimpan..."
                successLabel="Tersimpan"
              />
            </>
          ) : (
            <Button type="button" size="sm" variant="outline" onClick={() => setEditing(true)}>
              Mode Ubah
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <Label>Plant / Lokasi</Label>
          <Input disabled={!editing} value={plant} onChange={(e) => setPlant(e.target.value)} className="font-mono-num" />
        </div>
        <div>
          <Label>Berlaku Dari</Label>
          <Input type="date" disabled={!editing} value={validFrom} onChange={(e) => setValidFrom(e.target.value)} className="font-mono-num" />
        </div>
        <div>
          <Label>Berlaku Sampai</Label>
          <Input type="date" disabled={!editing} value={validTo} onChange={(e) => setValidTo(e.target.value)} className="font-mono-num" />
        </div>
        <div>
          <Label>Status Sumber Pasokan</Label>
          <Select
            disabled={!editing}
            value={sourceType}
            onChange={(e) => setSourceType(e.target.value as 'FIXED' | 'APPROVED' | 'BLOCKED')}
          >
            <option value="FIXED">FIXED - Pemasok Utama</option>
            <option value="APPROVED">APPROVED - Pemasok Disetujui</option>
            <option value="BLOCKED">BLOCKED - Diblokir</option>
          </Select>
        </div>
        <div>
          <Label>Integrasi MRP</Label>
          <Select
            disabled={!editing}
            value={mrpUsage}
            onChange={(e) => setMrpUsage(e.target.value as 'INCLUDE_MRP' | 'AUTO_PO' | 'MANUAL')}
          >
            <option value="INCLUDE_MRP">Sertakan pada MRP</option>
            <option value="AUTO_PO">Otomatis Generate PO</option>
            <option value="MANUAL">Pemilihan Manual</option>
          </Select>
        </div>
        <div>
          <Label>Termin Pembayaran</Label>
          <Input disabled value={vendor.payment_term} className="font-mono-num" />
        </div>
      </div>

      <div>
        <Label htmlFor="det-sl-notes">Catatan Kualifikasi Vendor</Label>
        <Textarea
          id="det-sl-notes"
          rows={3}
          disabled={!editing}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Belum ada catatan kualifikasi tambahan."
        />
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-foreground m-0">Riwayat Purchase Order Pemasok</h2>
        <div className="rounded-xl border border-border overflow-hidden">
          {vendorPos.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="Belum ada PO tercatat untuk vendor ini"
                description="Terbitkan Purchase Order (ME21N) untuk mulai melacak realisasi pembelian pemasok."
              />
            </div>
          ) : (
            <Table paginate={false}>
              <TableHeader>
                <tr>
                  <TableHead>No. PO</TableHead>
                  <TableHead>Material</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead className="text-right">Total Nilai</TableHead>
                  <TableHead>Status</TableHead>
                </tr>
              </TableHeader>
              <TableBody>
                {vendorPos.map((po) => (
                  <TableRow key={po.po_no}>
                    <TableCell className="font-mono-num font-semibold text-primary">{po.po_no}</TableCell>
                    <TableCell className="font-medium">{po.material_name}</TableCell>
                    <TableCell className="text-right font-mono-num">{po.qty}</TableCell>
                    <TableCell className="text-right font-mono-num font-semibold">{formatIDR(po.total_amount)}</TableCell>
                    <TableCell><StatusBadge status={po.status} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </div>
    </Card>
  );
};

export default DetailEditPage;
