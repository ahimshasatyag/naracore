import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/useAuthStore';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatIDR } from '@/lib/api';
import type { CostCenter, Material } from '@/types/erp';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { haloToast } from '@/components/ui/halo-toast';
import { Input, Label, Select } from '@/components/ui/form-controls';
import { MorphButton, useMorphAction } from '@/components/ui/morph-button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';
import { usePurchaseRequisitionStore } from '@/features/materials/purchaserequisition/pr-store';

interface PRLineDraft {
  id: number;
  materialCode: string;
  qty: number;
}

export const CreatePage: React.FC = () => {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const addRequisition = usePurchaseRequisitionStore((s) => s.addRequisition);

  const mm = useErpQuery<{ materials: Material[] }>('/api/mm', 'Gagal memuat master material');
  const co = useErpQuery<{ cost_centers: CostCenter[] }>('/api/co', 'Gagal memuat cost center');
  const materials = mm.data?.materials || [];
  const costCenters = co.data?.cost_centers || [];

  const [costCenter, setCostCenter] = useState('CC-1000');
  const [requiredDate, setRequiredDate] = useState('2026-12-25');
  const [priority, setPriority] = useState<'NORMAL' | 'HIGH'>('NORMAL');
  const [justification, setJustification] = useState('Pengisian stok pengaman produksi bulanan');
  const [lines, setLines] = useState<PRLineDraft[]>([{ id: 1, materialCode: 'MAT-STL-01', qty: 100 }]);
  const [createdPrNo, setCreatedPrNo] = useState<string | null>(null);
  const submitMorph = useMorphAction();

  useEffect(() => {
    if (materials.length > 0 && !materials.some((m) => m.material_code === lines[0]?.materialCode)) {
      setLines([{ id: 1, materialCode: materials[0].material_code, qty: 100 }]);
    }
  }, [lines, materials]);

  const addLine = () => {
    const nextMat = materials[lines.length % Math.max(materials.length, 1)];
    setLines((prev) => [
      ...prev,
      { id: Date.now(), materialCode: nextMat?.material_code || 'MAT-STL-01', qty: 20 },
    ]);
  };

  const removeLine = (id: number) => {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((l) => l.id !== id));
  };

  const totalEst = lines.reduce((sum, l) => {
    const mat = materials.find((m) => m.material_code === l.materialCode);
    return sum + l.qty * (mat?.unit_cost || 0);
  }, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const first = lines[0];
    const mat = materials.find((m) => m.material_code === first.materialCode) || materials[0];
    if (!mat) return;
    try {
      const prNo = await submitMorph.run(() => {
        const nextPr = `PR-2026-${String(Date.now()).slice(-4)}`;
        addRequisition({
          pr_no: nextPr,
          material_code: mat.material_code,
          material_name: mat.material_name,
          warehouse: mat.warehouse,
          qty: first.qty,
          uom: mat.uom,
          est_unit_cost: mat.unit_cost,
          est_total: totalEst,
          required_date: requiredDate,
          requester: `${user?.full_name || 'Operator ERP'} (${costCenter})`,
          priority,
          status: 'OPEN',
          notes: justification.trim() || 'Permintaan pengadaan internal',
        });
        return nextPr;
      });
      if (prNo) {
        setCreatedPrNo(prNo);
        haloToast.success(`PR ${prNo} Diajukan`, `${mat.material_name} (${first.qty} ${mat.uom}) masuk antrean pengadaan.`);
      }
    } catch (err) {
      haloToast.error('Gagal Mengajukan PR', err instanceof Error ? err.message : 'Terjadi kesalahan.');
    }
  };

  return (
    <div className="space-y-4">
      {mm.loading && <LoadingSkeleton rows={3} />}
      {!mm.loading && mm.error && <ErrorState message={mm.error} />}

      {!mm.loading && (
        <Card className="rounded-2xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Link
                to="/purchaserequisition"
                aria-label="Kembali ke Purchase Requisitions"
                className="w-9 h-9 rounded-xl border border-border bg-background hover:bg-muted text-foreground inline-flex items-center justify-center shrink-0"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
                  <path d="m12 19-7-7 7-7" />
                  <path d="M19 12H5" />
                </svg>
              </Link>
              <div className="min-w-0">
                <h1 className="text-lg font-semibold tracking-tight text-foreground m-0">
                  Buat Purchase Requisition Baru (ME51N)
                </h1>
                <p className="text-xs text-[var(--ink-secondary)] m-0">
                  Permintaan pengadaan internal departemen berbasis Cost Center dan kebutuhan stok gudang.
                </p>
              </div>
            </div>
            <StatusBadge status={priority === 'HIGH' ? 'OPEN' : 'ACTIVE'} />
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <Label htmlFor="pr-cc">Cost Center Pemohon</Label>
                <Select id="pr-cc" value={costCenter} onChange={(e) => setCostCenter(e.target.value)}>
                  {costCenters.length > 0 ? (
                    costCenters.map((c) => (
                      <option key={c.cc_code} value={c.cc_code}>
                        {c.cc_code} - {c.cc_name}
                      </option>
                    ))
                  ) : (
                    <option value="CC-1000">CC-1000 - Produksi Utama</option>
                  )}
                </Select>
              </div>
              <div>
                <Label htmlFor="pr-date">Tanggal Dibutuhkan</Label>
                <Input
                  id="pr-date"
                  type="date"
                  required
                  value={requiredDate}
                  onChange={(e) => setRequiredDate(e.target.value)}
                  className="font-mono-num"
                />
              </div>
              <div>
                <Label htmlFor="pr-prio">Urgensi / Prioritas</Label>
                <Select
                  id="pr-prio"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as 'NORMAL' | 'HIGH')}
                >
                  <option value="NORMAL">NORMAL - Rutin</option>
                  <option value="HIGH">HIGH - Stok Kritis</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="pr-just">Justifikasi Kebutuhan</Label>
                <Input
                  id="pr-just"
                  type="text"
                  required
                  value={justification}
                  onChange={(e) => setJustification(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-foreground m-0">Daftar Kebutuhan Material (PR Items)</h2>
                <Button type="button" variant="outline" size="sm" onClick={addLine}>
                  + Tambah Material
                </Button>
              </div>
              <div className="rounded-xl border border-border overflow-hidden">
                <Table paginate={false}>
                  <TableHeader>
                    <tr>
                      <TableHead>Material</TableHead>
                      <TableHead>Gudang</TableHead>
                      <TableHead className="text-right">Stok / Reorder</TableHead>
                      <TableHead className="text-right">Qty Diminta</TableHead>
                      <TableHead className="text-right">Estimasi Biaya</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </tr>
                  </TableHeader>
                  <TableBody>
                    {lines.map((line, idx) => {
                      const mat = materials.find((m) => m.material_code === line.materialCode);
                      return (
                        <TableRow key={line.id}>
                          <TableCell>
                            <Select
                              aria-label={`Material PR ${idx + 1}`}
                              value={line.materialCode}
                              onChange={(e) =>
                                setLines((prev) =>
                                  prev.map((l) => (l.id === line.id ? { ...l, materialCode: e.target.value } : l))
                                )
                              }
                              className="h-9 text-xs"
                            >
                              {materials.map((m) => (
                                <option key={m.material_code} value={m.material_code}>
                                  {m.material_code} - {m.material_name}
                                </option>
                              ))}
                            </Select>
                          </TableCell>
                          <TableCell className="font-mono-num text-xs">{mat?.warehouse || '-'}</TableCell>
                          <TableCell className="text-right font-mono-num text-xs">
                            {mat ? `${mat.stock_qty} / ${mat.reorder_point} ${mat.uom}` : '-'}
                          </TableCell>
                          <TableCell className="text-right">
                            <Input
                              type="number"
                              min={1}
                              aria-label={`Qty PR ${idx + 1}`}
                              value={line.qty}
                              onChange={(e) =>
                                setLines((prev) =>
                                  prev.map((l) =>
                                    l.id === line.id ? { ...l, qty: Math.max(1, Number(e.target.value) || 1) } : l
                                  )
                                )
                              }
                              className="w-24 ml-auto text-right font-mono-num h-9 text-xs"
                            />
                          </TableCell>
                          <TableCell className="text-right font-mono-num font-semibold whitespace-nowrap">
                            {formatIDR(line.qty * (mat?.unit_cost || 0))}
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
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
              <div className="text-sm font-semibold">
                Estimasi Anggaran PR:{' '}
                <span className="font-mono-num text-foreground ml-1">{formatIDR(totalEst)}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Button type="button" variant="outline" onClick={() => navigate('/purchaserequisition')}>
                  Batal
                </Button>
                <MorphButton
                  type="submit"
                  status={submitMorph.status}
                  idleLabel="Ajukan Purchase Requisition"
                  loadingLabel="Mengajukan PR..."
                  successLabel="PR Diajukan"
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
