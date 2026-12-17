import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatIDR } from '@/lib/api';
import type { Material, Vendor } from '@/types/erp';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/form-controls';
import { haloToast } from '@/components/ui/halo-toast';
import { MorphButton, useMorphAction } from '@/components/ui/morph-button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';

interface MMResponse {
  vendors: Vendor[];
  materials: Material[];
}

interface CreatedPirPayload {
  pirCode: string;
  materialCode: string;
  materialName: string;
  uom: string;
  warehouse: string;
  valuationMethod: string;
  stockQty: number;
  reorderPoint: number;
  vendorCode: string;
  vendorName: string;
  netPrice: number;
  minOrderQty: number;
  leadTimeDays: number;
  paymentTerm: string;
  incoterms: string;
  notes: string;
}

export const DetailEditPage: React.FC = () => {
  const { id: paramId } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useErpQuery<MMResponse>(
    '/api/mm',
    'Gagal memuat detail Purchasing Info Record'
  );

  // Extract document ID from route param OR pathname (ModuleRegistry uses wildcard "*")
  const docId = useMemo(() => {
    if (paramId) return decodeURIComponent(paramId);
    const segments = location.pathname.replace(/^\/+/, '').split('/').filter(Boolean);
    return segments.length >= 2 ? decodeURIComponent(segments.slice(1).join('/')) : '';
  }, [paramId, location.pathname]);

  const savedPir = useMemo<CreatedPirPayload | null>(() => {
    const fromState = (location.state as { createdPir?: CreatedPirPayload } | null)?.createdPir;
    if (fromState) return fromState;
    if (!docId) return null;
    try {
      const normalizedKey = docId.replace(/^PIR-/, '');
      const raw = sessionStorage.getItem(`naracore:pir:${normalizedKey}`);
      return raw ? (JSON.parse(raw) as CreatedPirPayload) : null;
    } catch {
      return null;
    }
  }, [docId, location.state]);

  const record = useMemo(() => {
    const materials = data?.materials || [];
    const vendors = data?.vendors || [];
    const normalizedId = docId.replace(/^PIR-/, '');
    const idx = materials.findIndex(
      (m) => m.material_code === docId || m.material_code === normalizedId || `PIR-${m.material_code}` === docId
    );
    if (idx >= 0) {
      const mat = materials[idx];
      const matchedVendor =
        (savedPir && vendors.find((v) => v.vendor_code === savedPir.vendorCode)) ||
        vendors[idx % Math.max(vendors.length, 1)];
      return {
        pirCode: `PIR-${mat.material_code}`,
        mat,
        vendor: matchedVendor,
        status: mat.stock_qty <= mat.reorder_point ? 'OPEN' : 'ACTIVE',
      };
    }
    if (savedPir) {
      return {
        pirCode: savedPir.pirCode,
        mat: {
          material_code: savedPir.materialCode,
          material_name: savedPir.materialName,
          uom: savedPir.uom,
          warehouse: savedPir.warehouse,
          stock_qty: savedPir.stockQty,
          reorder_point: savedPir.reorderPoint,
          unit_cost: savedPir.netPrice,
          valuation_method: savedPir.valuationMethod,
          batch_managed: false,
        } as Material,
        vendor: {
          vendor_code: savedPir.vendorCode,
          vendor_name: savedPir.vendorName,
          category: '',
          city: '',
          payment_term: savedPir.paymentTerm,
          rating: 5,
          is_active: true,
        } as Vendor,
        status: savedPir.stockQty <= savedPir.reorderPoint ? 'OPEN' : 'ACTIVE',
      };
    }
    return null;
  }, [data, docId, savedPir]);

  const [editing, setEditing] = useState(false);
  const [unitPrice, setUnitPrice] = useState('');
  const [paymentTerm, setPaymentTerm] = useState('');
  const [warehouse, setWarehouse] = useState('');
  const [minOrderQty, setMinOrderQty] = useState('10');
  const [leadTimeDays, setLeadTimeDays] = useState('7');
  const [incoterms, setIncoterms] = useState('CIF Jakarta');
  const [notes, setNotes] = useState('');
  const saveMorph = useMorphAction();

  useEffect(() => {
    if (record) {
      setUnitPrice(String(savedPir?.netPrice ?? record.mat.unit_cost));
      setPaymentTerm(savedPir?.paymentTerm || record.vendor?.payment_term || 'NET 30');
      setWarehouse(savedPir?.warehouse || record.mat.warehouse);
      setMinOrderQty(String(savedPir?.minOrderQty ?? 10));
      setLeadTimeDays(String(savedPir?.leadTimeDays ?? 7));
      setIncoterms(savedPir?.incoterms || 'CIF Jakarta');
      setNotes(savedPir?.notes || '');
    }
  }, [record, savedPir]);

  if (loading && !data) return <LoadingSkeleton rows={4} />;
  if (!loading && error && !data) {
    return (
      <ErrorState
        title="Gagal Memuat Detail Purchasing Info Record"
        message={error}
        onRetry={() => void reload()}
      />
    );
  }
  if (!record) {
    return (
      <Card className="rounded-2xl p-6 space-y-4">
        <EmptyState
          title="Purchasing Info Record Tidak Ditemukan"
          description="Kombinasi material dan vendor yang diminta tidak tersedia."
          action={
            <Button type="button" onClick={() => navigate('/purchasinginforecord')}>
              Kembali ke Daftar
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
        const updated: CreatedPirPayload = {
          pirCode: record.pirCode,
          materialCode: record.mat.material_code,
          materialName: record.mat.material_name,
          uom: record.mat.uom,
          warehouse,
          valuationMethod: record.mat.valuation_method,
          stockQty: record.mat.stock_qty,
          reorderPoint: record.mat.reorder_point,
          vendorCode: record.vendor?.vendor_code || '',
          vendorName: record.vendor?.vendor_name || '-',
          netPrice: Number(unitPrice) || record.mat.unit_cost,
          minOrderQty: Number(minOrderQty) || 1,
          leadTimeDays: Number(leadTimeDays) || 7,
          paymentTerm,
          incoterms,
          notes,
        };
        sessionStorage.setItem(`naracore:pir:${record.mat.material_code}`, JSON.stringify(updated));
      } catch {
        // Ignore storage quota errors
      }
      return true;
    });
    setEditing(false);
    haloToast.success(`Perubahan ${record.pirCode} Disimpan`, 'Kondisi harga pembelian berhasil diperbarui.');
  };

  return (
    <Card className="rounded-2xl p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-lg font-semibold tracking-tight text-foreground m-0 truncate">
                {record.mat.material_name}
              </h1>
              <StatusBadge status={record.status} />
            </div>
            <p className="text-xs text-[var(--ink-secondary)] m-0 mt-0.5">
              <span className="font-mono-num">{record.pirCode}</span> &middot;{' '}
              {record.vendor ? `${record.vendor.vendor_code} - ${record.vendor.vendor_name}` : '-'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button type="button" size="sm" onClick={() => navigate('/purchaseorder/create')}>
            Buat PO (ME21N)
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
          <Label>Kode Material</Label>
          <Input disabled value={record.mat.material_code} className="font-mono-num" />
        </div>
        <div>
          <Label>Vendor Terkait</Label>
          <Input disabled value={record.vendor?.vendor_name || '-'} />
        </div>
        <div>
          <Label>Harga Beli Satuan (IDR)</Label>
          <Input
            type="number"
            disabled={!editing}
            value={unitPrice}
            onChange={(e) => setUnitPrice(e.target.value)}
            className="font-mono-num"
          />
        </div>
        <div>
          <Label>Termin Pembayaran</Label>
          <Input
            disabled={!editing}
            value={paymentTerm}
            onChange={(e) => setPaymentTerm(e.target.value)}
            className="font-mono-num"
          />
        </div>
        <div>
          <Label>Gudang Penerima</Label>
          <Input
            disabled={!editing}
            value={warehouse}
            onChange={(e) => setWarehouse(e.target.value)}
            className="font-mono-num"
          />
        </div>
        <div>
          <Label>Metode Valuasi</Label>
          <Input disabled value={record.mat.valuation_method} className="font-mono-num" />
        </div>
        <div>
          <Label>Min. Order Qty ({record.mat.uom})</Label>
          <Input
            type="number"
            disabled={!editing}
            value={minOrderQty}
            onChange={(e) => setMinOrderQty(e.target.value)}
            className="font-mono-num"
          />
        </div>
        <div>
          <Label>Planned Delivery (Hari)</Label>
          <Input
            type="number"
            disabled={!editing}
            value={leadTimeDays}
            onChange={(e) => setLeadTimeDays(e.target.value)}
            className="font-mono-num"
          />
        </div>
        <div>
          <Label>Incoterms</Label>
          <Input
            disabled={!editing}
            value={incoterms}
            onChange={(e) => setIncoterms(e.target.value)}
          />
        </div>
      </div>

      <div>
        <Label htmlFor="det-pir-notes">Catatan Kondisi Harga</Label>
        <Textarea
          id="det-pir-notes"
          rows={3}
          disabled={!editing}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Belum ada catatan kondisi harga khusus."
        />
      </div>

      <div className="rounded-xl bg-muted/45 border border-border/70 px-4 py-3 text-xs text-[var(--ink-secondary)]">
        Stok saat ini <strong className="font-mono-num text-foreground">{record.mat.stock_qty} {record.mat.uom}</strong> dengan titik reorder{' '}
        <strong className="font-mono-num text-foreground">{record.mat.reorder_point} {record.mat.uom}</strong> &middot; Harga kontrak aktif:{' '}
        <strong className="font-mono-num text-foreground">{formatIDR(Number(unitPrice) || record.mat.unit_cost)}</strong>.
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-foreground m-0">Riwayat Persetujuan Kondisi Harga</h2>
        <div className="rounded-xl border border-border overflow-hidden">
          <Table paginate={false}>
            <TableHeader>
              <tr>
                <TableHead>Level</TableHead>
                <TableHead>Pemeriksa</TableHead>
                <TableHead>Keterangan</TableHead>
                <TableHead>Status</TableHead>
              </tr>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className="font-mono-num text-xs font-semibold">Level 1</TableCell>
                <TableCell className="font-medium">Procurement Officer</TableCell>
                <TableCell className="text-xs text-muted-foreground">Registrasi harga vendor &amp; validasi termin</TableCell>
                <TableCell><StatusBadge status="APPROVED" /></TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-mono-num text-xs font-semibold">Level 2</TableCell>
                <TableCell className="font-medium">Department Head</TableCell>
                <TableCell className="text-xs text-muted-foreground">Review otomatis untuk kontrak &ge; Rp 50 Jt</TableCell>
                <TableCell><StatusBadge status={record.status} /></TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </div>
    </Card>
  );
};

export default DetailEditPage;
