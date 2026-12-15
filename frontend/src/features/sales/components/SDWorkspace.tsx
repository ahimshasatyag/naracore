import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useErpQuery } from '@/hooks/use-erp-query';
import { apiRequest, formatIDR } from '@/lib/api';
import type { Customer, Material, SalesOrder } from '@/types/erp';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { haloToast } from '@/components/ui/halo-toast';
import { Input, Label, Select } from '@/components/ui/form-controls';
import { MorphButton, useMorphAction } from '@/components/ui/morph-button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { ModulePageMeta as MenuFolderMeta } from '@/features/types';
import { ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';

interface SDResponse {
  customers: Customer[];
  sales_orders: SalesOrder[];
  materials: Material[];
}

export const SDCreateForm: React.FC<{ backRoute?: string }> = ({ backRoute = '/salesorder' }) => {
  const { token } = useAuth();
  const navigate = useNavigate();
  const { data, loading, error, setError, invalidate } = useErpQuery<SDResponse>(
    '/api/sd',
    'Gagal memuat master Pelanggan & Produk'
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [customerCode, setCustomerCode] = useState('CST-001');
  const [materialCode, setMaterialCode] = useState('FG-PNL-100');
  const [qty, setQty] = useState('4');
  const [unitPrice, setUnitPrice] = useState('24500000');
  const submitMorph = useMorphAction();

  const customers = data?.customers || [];
  const materials = data?.materials || [];

  const handleCreateSO = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setError(null);
    try {
      const so = await submitMorph.run(() =>
        apiRequest<SalesOrder>('/api/sd/sales-orders', token, {
          method: 'POST',
          body: JSON.stringify({
            customer_code: customerCode,
            material_code: materialCode,
            qty: Number(qty),
            unit_price: Number(unitPrice),
          }),
        })
      );
      if (so) {
        const msg =
          so.status === 'CREDIT_HOLD'
            ? `Sales Order ${so.so_no} ditahan (CREDIT_HOLD) karena melebihi Credit Limit.`
            : `Sales Order ${so.so_no} terkonfirmasi (CONFIRMED) dan siap ditagihkan.`;
        setNotice(msg);
        haloToast.success(`Sales Order ${so.so_no} Tersimpan`, msg);
        invalidate(['/api/sd', '/api/dashboard']);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal membuat Sales Order';
      setError(msg);
      haloToast.error('Gagal Membuat SO', msg);
    }
  };

  return (
    <div className="space-y-5 max-w-2xl">
      <div>
        <Link to={backRoute} className="text-xs font-medium text-primary no-underline hover:underline">
          Kembali ke Daftar Sales Orders
        </Link>
        <h1 className="text-lg font-semibold text-foreground m-0 mt-1">Buat Sales Order Baru (VA01)</h1>
        <p className="text-xs text-[var(--ink-secondary)] m-0">
          Pesanan otomatis memeriksa sisa Credit Limit pelanggan sebelum konfirmasi.
        </p>
      </div>

      {loading && <LoadingSkeleton rows={3} />}
      {!loading && error && <ErrorState message={error} />}

      {!loading && (
        <Card className="p-5">
          <form onSubmit={handleCreateSO} className="space-y-4">
            <div>
              <Label htmlFor="sd-cust">Pelanggan</Label>
              <Select id="sd-cust" value={customerCode} onChange={(e) => setCustomerCode(e.target.value)}>
                {customers.map((c) => (
                  <option key={c.customer_code} value={c.customer_code}>
                    {c.customer_name} (Sisa limit: {formatIDR(Math.max(0, c.credit_limit - c.ar_balance))})
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="sd-mat">Produk / Material</Label>
              <Select id="sd-mat" value={materialCode} onChange={(e) => setMaterialCode(e.target.value)}>
                {materials.map((m) => (
                  <option key={m.material_code} value={m.material_code}>
                    {m.material_code} - {m.material_name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="sd-qty">Qty</Label>
                <Input id="sd-qty" type="number" min={1} required value={qty} onChange={(e) => setQty(e.target.value)} className="font-mono-num" />
              </div>
              <div>
                <Label htmlFor="sd-price">Harga Jual (IDR)</Label>
                <Input id="sd-price" type="number" min={1} required value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} className="font-mono-num" />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => navigate(backRoute)}>
                Batal
              </Button>
              <MorphButton
                type="submit"
                status={submitMorph.status}
                idleLabel="Cek Credit Limit & Simpan SO"
                loadingLabel="Menyimpan SO..."
                successLabel="SO Tersimpan"
                errorLabel="Gagal"
              />
            </div>
          </form>
        </Card>
      )}
    </div>
  );
};

export const SDPage: React.FC<{ focusBilling?: boolean; meta?: MenuFolderMeta }> = ({
  focusBilling = false,
  meta,
}) => {
  const { token } = useAuth();
  const location = useLocation();
  const effectiveFocusBilling = focusBilling || meta?.variant === 'billing';
  const { data, loading, error, setError, reload, invalidate } = useErpQuery<SDResponse>(
    '/api/sd',
    'Gagal memuat data Sales & Distribution'
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [busySo, setBusySo] = useState<string | null>(null);

  const customers = data?.customers || [];
  const orders = data?.sales_orders || [];
  const createPath = `${location.pathname.replace(/\/+$/, '')}/create`;

  const handleBill = async (soNo: string) => {
    setBusySo(soNo);
    setNotice(null);
    setError(null);
    try {
      const billed = await apiRequest<SalesOrder>(`/api/sd/sales-orders/${soNo}/bill`, token, {
        method: 'POST',
      });
      setNotice(`Billing ${billed.so_no} selesai. Auto-Journal AR/Pendapatan (${billed.journal_no}) telah diposting ke FI.`);
      invalidate(['/api/sd', '/api/fi', '/api/dashboard']);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal melakukan Billing');
    } finally {
      setBusySo(null);
    }
  };

  return (
    <div className="space-y-5">
      {notice && <Alert variant="success">{notice}</Alert>}
      {loading && <LoadingSkeleton rows={4} />}
      {!loading && error && <ErrorState message={error} onRetry={() => void reload()} />}

      {!loading && !error && (
        <div className="space-y-5">
          <Card className="overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between gap-3 flex-wrap">
              <CardTitle>
                {meta?.title ? `${meta.title} - Sales Orders & Billing` : 'Daftar Sales Orders & Billing'}
              </CardTitle>
              {!effectiveFocusBilling && (
                <Link
                  to={createPath}
                  className="inline-flex items-center min-h-[36px] px-3.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold no-underline hover:bg-[var(--accent-hover)]"
                >
                  + Buat Sales Order
                </Link>
              )}
            </CardHeader>
            <Table>
              <TableHeader>
                <tr>
                  <TableHead>No. SO</TableHead>
                  <TableHead>Pelanggan</TableHead>
                  <TableHead>Produk</TableHead>
                  <TableHead className="text-right">Total (IDR)</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </tr>
              </TableHeader>
              <TableBody>
                {orders.map((so) => (
                  <TableRow key={so.so_no}>
                    <TableCell className="font-mono-num font-medium whitespace-nowrap">{so.so_no}</TableCell>
                    <TableCell>{so.customer_name}</TableCell>
                    <TableCell>
                      {so.material_name} <span className="font-mono-num text-xs text-muted-foreground">({so.qty} unit)</span>
                    </TableCell>
                    <TableCell className="font-mono-num text-right whitespace-nowrap">{formatIDR(so.total_amount)}</TableCell>
                    <TableCell><StatusBadge status={so.status} /></TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      {so.status === 'CONFIRMED' ? (
                        <Button size="sm" disabled={busySo === so.so_no} onClick={() => void handleBill(so.so_no)}>
                          {busySo === so.so_no ? 'Memproses...' : 'Terbitkan Invoice'}
                        </Button>
                      ) : (
                        <span className="font-mono-num text-xs text-muted-foreground">
                          {so.journal_no || (so.status === 'CREDIT_HOLD' ? 'Perlu Rilis Kredit' : '-')}
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader>
              <CardTitle>Master Pelanggan & Monitor Credit Limit</CardTitle>
            </CardHeader>
            <Table>
              <TableHeader>
                <tr>
                  <TableHead>Kode</TableHead>
                  <TableHead>Pelanggan</TableHead>
                  <TableHead className="text-right">Credit Limit</TableHead>
                  <TableHead className="text-right">Saldo Piutang (AR)</TableHead>
                  <TableHead className="text-right">Utilisasi</TableHead>
                </tr>
              </TableHeader>
              <TableBody>
                {customers.map((c) => {
                  const pct = Math.round((c.ar_balance / Math.max(c.credit_limit, 1)) * 100);
                  return (
                    <TableRow key={c.customer_code}>
                      <TableCell className="font-mono-num font-medium">{c.customer_code}</TableCell>
                      <TableCell>
                        <div className="font-medium">{c.customer_name}</div>
                        <div className="text-xs text-muted-foreground">{c.segment} ({c.city})</div>
                      </TableCell>
                      <TableCell className="font-mono-num text-right whitespace-nowrap">{formatIDR(c.credit_limit)}</TableCell>
                      <TableCell className="font-mono-num text-right whitespace-nowrap">{formatIDR(c.ar_balance)}</TableCell>
                      <TableCell className={`font-mono-num text-right font-semibold ${pct >= 80 ? 'text-[var(--status-warn-fg)]' : 'text-[var(--status-success-fg)]'}`}>
                        {pct}%
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
        </div>
      )}
    </div>
  );
};

export default SDPage;
