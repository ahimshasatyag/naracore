import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useErpQuery } from '@/hooks/use-erp-query';
import { apiRequest, formatIDR, formatTimestamp } from '@/lib/api';
import type { COAAccount, JournalEntry } from '@/types/erp';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { haloToast } from '@/components/ui/halo-toast';
import { Input, Label, Select } from '@/components/ui/form-controls';
import { MorphButton, useMorphAction } from '@/components/ui/morph-button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { ModulePageMeta as MenuFolderMeta } from '@/features/types';
import { ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';

interface FIResponse {
  coa: COAAccount[];
  journals: JournalEntry[];
}

export const FICreateForm: React.FC<{ backRoute?: string }> = ({ backRoute = '/journalentry' }) => {
  const { token } = useAuth();
  const navigate = useNavigate();
  const { data, loading, error, setError, invalidate } = useErpQuery<FIResponse>(
    '/api/fi',
    'Gagal memuat Chart of Accounts'
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [description, setDescription] = useState('Biaya pemeliharaan rutin mesin lini Cikarang');
  const [refDoc, setRefDoc] = useState('DOC-FI-2026');
  const [debitAccount, setDebitAccount] = useState('620100');
  const [creditAccount, setCreditAccount] = useState('110100');
  const [debitAmount, setDebitAmount] = useState('12500000');
  const [creditAmount, setCreditAmount] = useState('12500000');
  const submitMorph = useMorphAction();

  const coa = data?.coa || [];
  const dNum = Number(debitAmount) || 0;
  const cNum = Number(creditAmount) || 0;
  const isBalanced = dNum > 0 && dNum === cNum;

  const handlePostJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setError(null);
    try {
      const created = await submitMorph.run(() =>
        apiRequest<JournalEntry>('/api/fi/journals', token, {
          method: 'POST',
          body: JSON.stringify({
            description,
            ref_doc: refDoc,
            lines: [
              { account_code: debitAccount, debit: dNum, credit: 0, cost_center: 'CC-1000' },
              { account_code: creditAccount, debit: 0, credit: cNum, cost_center: 'CC-1000' },
            ],
          }),
        })
      );
      if (created) {
        const msg = `Jurnal ${created.journal_no} berhasil diposting (ACID Balanced: ${formatIDR(created.total_debit)}).`;
        setNotice(msg);
        haloToast.success(`Jurnal ${created.journal_no} Diposting`, msg);
        invalidate(['/api/fi', '/api/dashboard']);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Posting jurnal gagal';
      setError(msg);
      haloToast.error('Posting Jurnal Gagal', msg);
    }
  };

  return (
    <div className="space-y-5 max-w-2xl">
      <div>
        <Link to={backRoute} className="text-xs font-medium text-primary no-underline hover:underline">
          Kembali ke Daftar Jurnal Buku Besar
        </Link>
        <h1 className="text-lg font-semibold text-foreground m-0 mt-1">Posting Jurnal Manual Baru (FB50)</h1>
        <p className="text-xs text-[var(--ink-secondary)] m-0">
          Pastikan total Debit dan Kredit seimbang (ACID Balanced) sebelum posting ke Buku Besar.
        </p>
      </div>

      {loading && <LoadingSkeleton rows={3} />}
      {!loading && error && <ErrorState message={error} />}

      {!loading && (
        <Card className="p-5">
          <form onSubmit={handlePostJournal} className="space-y-4">
            <div>
              <Label htmlFor="fi-desc">Deskripsi Transaksi</Label>
              <Input id="fi-desc" type="text" required value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="fi-ref">Dokumen Referensi</Label>
              <Input id="fi-ref" type="text" value={refDoc} onChange={(e) => setRefDoc(e.target.value)} className="font-mono-num" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="fi-dr-acct">Akun Debit</Label>
                <Select id="fi-dr-acct" value={debitAccount} onChange={(e) => setDebitAccount(e.target.value)} className="text-xs px-2">
                  {coa.map((a) => (
                    <option key={a.account_code} value={a.account_code}>
                      {a.account_code} - {a.account_name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="fi-dr-amt">Nominal Debit (IDR)</Label>
                <Input id="fi-dr-amt" type="number" min={0} required value={debitAmount} onChange={(e) => setDebitAmount(e.target.value)} className="font-mono-num" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="fi-cr-acct">Akun Kredit</Label>
                <Select id="fi-cr-acct" value={creditAccount} onChange={(e) => setCreditAccount(e.target.value)} className="text-xs px-2">
                  {coa.map((a) => (
                    <option key={a.account_code} value={a.account_code}>
                      {a.account_code} - {a.account_name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="fi-cr-amt">Nominal Kredit (IDR)</Label>
                <Input id="fi-cr-amt" type="number" min={0} required value={creditAmount} onChange={(e) => setCreditAmount(e.target.value)} className="font-mono-num" />
              </div>
            </div>
            <div
              className={`p-3 rounded-lg border text-xs flex justify-between font-mono-num ${
                isBalanced
                  ? 'bg-[var(--status-success-bg)] border-[var(--accent-border)] text-[var(--status-success-fg)]'
                  : 'bg-[var(--status-danger-bg)] border-[var(--status-danger-border)] text-[var(--status-danger-fg)]'
              }`}
            >
              <span>Status Keseimbangan ACID</span>
              <span className="font-semibold">
                {isBalanced ? 'SEIMBANG (Dr = Cr)' : `SELISIH ${formatIDR(Math.abs(dNum - cNum))}`}
              </span>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => navigate(backRoute)}>
                Batal
              </Button>
              <MorphButton
                type="submit"
                status={submitMorph.status}
                disabled={!isBalanced}
                idleLabel="Posting ke Buku Besar (GL)"
                loadingLabel="Memposting Jurnal..."
                successLabel="Jurnal Diposting"
                errorLabel="Gagal"
              />
            </div>
          </form>
        </Card>
      )}
    </div>
  );
};

export const FIPage: React.FC<{ focusCoa?: boolean; meta?: MenuFolderMeta }> = ({
  focusCoa = false,
  meta,
}) => {
  const location = useLocation();
  const effectiveFocusCoa = focusCoa || meta?.variant === 'coa';
  const { data, loading, error, reload } = useErpQuery<FIResponse>(
    '/api/fi',
    'Gagal memuat Financial Accounting'
  );
  const coa = data?.coa || [];
  const journals = data?.journals || [];
  const createPath = `${location.pathname.replace(/\/+$/, '')}/create`;

  return (
    <div className="space-y-5">
      {loading && <LoadingSkeleton rows={4} />}
      {!loading && error && <ErrorState message={error} onRetry={() => void reload()} />}

      {!loading && !error && (
        <div className="space-y-5">
          {!effectiveFocusCoa && (
            <Card className="overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between gap-3 flex-wrap">
                <CardTitle>Jurnal Buku Besar (Manual & Auto-Journal)</CardTitle>
                <Link
                  to={createPath}
                  className="inline-flex items-center min-h-[36px] px-3.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold no-underline hover:bg-[var(--accent-hover)]"
                >
                  + Posting Jurnal Manual
                </Link>
              </CardHeader>
              <div className="divide-y divide-border max-h-[540px] overflow-y-auto">
                {journals.map((j) => (
                  <div key={j.journal_no} className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-num font-semibold text-sm">{j.journal_no}</span>
                        <StatusBadge status={j.source_module} />
                        <span className="text-xs font-mono-num text-muted-foreground">Ref: {j.ref_doc || '-'}</span>
                      </div>
                      <span className="text-xs font-mono-num text-muted-foreground">{formatTimestamp(j.created_at)}</span>
                    </div>
                    <p className="text-sm text-foreground m-0">{j.description}</p>
                    <div className="bg-muted overflow-x-auto">
                      <table className="w-full text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-border text-[var(--ink-secondary)]">
                            <th className="py-1.5 px-3 text-left font-semibold">Akun</th>
                            <th className="py-1.5 px-3 text-right font-semibold">Debit</th>
                            <th className="py-1.5 px-3 text-right font-semibold">Kredit</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {j.lines.map((l, idx) => (
                            <tr key={`${j.journal_no}-${idx}`}>
                              <td className="py-1.5 px-3">
                                <span className="font-mono-num font-medium">{l.account_code}</span> {l.account_name}
                              </td>
                              <td className="py-1.5 px-3 font-mono-num text-right">{l.debit > 0 ? formatIDR(l.debit) : '-'}</td>
                              <td className="py-1.5 px-3 font-mono-num text-right">{l.credit > 0 ? formatIDR(l.credit) : '-'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          <Card className="overflow-hidden">
            <CardHeader>
              <CardTitle>Chart of Accounts (COA) & Saldo Berjalan</CardTitle>
            </CardHeader>
            <Table>
              <TableHeader>
                <tr>
                  <TableHead>Kode Akun</TableHead>
                  <TableHead>Nama Akun</TableHead>
                  <TableHead>Klasifikasi</TableHead>
                  <TableHead>Saldo Normal</TableHead>
                  <TableHead className="text-right">Saldo Berjalan (IDR)</TableHead>
                </tr>
              </TableHeader>
              <TableBody>
                {coa.map((a) => (
                  <TableRow key={a.account_code}>
                    <TableCell className="py-2.5 font-mono-num font-medium">{a.account_code}</TableCell>
                    <TableCell className="py-2.5 font-medium">{a.account_name}</TableCell>
                    <TableCell className="py-2.5 text-xs">{a.account_type}</TableCell>
                    <TableCell className="py-2.5 font-mono-num text-xs">{a.normal_side}</TableCell>
                    <TableCell className="py-2.5 font-mono-num text-right font-semibold whitespace-nowrap">{formatIDR(a.balance)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </div>
      )}
    </div>
  );
};

export default FIPage;
