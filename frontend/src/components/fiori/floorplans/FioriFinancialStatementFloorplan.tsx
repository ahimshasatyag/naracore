import React from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useUIStore } from '@/stores';
import { formatCompactIDR, formatIDR } from '@/lib/api';
import type { COAAccount } from '@/types/erp';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';

export const BalanceSheetAndPLView: React.FC<{
  coa: COAAccount[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}> = ({ coa, loading, error, onRetry }) => {
  const assets = coa.filter((a) => a.account_type === 'ASSET');
  const liabilities = coa.filter((a) => a.account_type === 'LIABILITY');
  const equity = coa.filter((a) => a.account_type === 'EQUITY');
  const revenue = coa.filter((a) => a.account_type === 'REVENUE');
  const expenses = coa.filter((a) => a.account_type === 'EXPENSE');

  const sum = (list: COAAccount[]) => list.reduce((a, b) => a + b.balance, 0);
  const totalAsset = sum(assets);
  const totalLiab = sum(liabilities);
  const totalEquity = sum(equity);
  const totalRev = sum(revenue);
  const totalExp = sum(expenses);
  const netIncome = totalRev - totalExp;

  return (
    <div className="space-y-5">
      {loading && <LoadingSkeleton rows={4} />}
      {!loading && error && <ErrorState message={error} onRetry={onRetry} />}

      {!loading && !error && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card className="overflow-hidden">
              <CardHeader>
                <CardTitle>Neraca - Aktiva (Assets)</CardTitle>
              </CardHeader>
              <div className="divide-y divide-border">
                {assets.map((a) => (
                  <div key={a.account_code} className="px-4 py-2.5 flex justify-between items-center text-sm gap-2">
                    <span>
                      <span className="font-mono-num text-xs text-muted-foreground mr-2">{a.account_code}</span>
                      {a.account_name}
                    </span>
                    <span className="font-mono-num font-semibold whitespace-nowrap">{formatIDR(a.balance)}</span>
                  </div>
                ))}
                <div className="px-4 py-3 bg-muted flex justify-between items-center text-sm font-semibold">
                  <span>Total Aktiva</span>
                  <span className="font-mono-num">{formatIDR(totalAsset)}</span>
                </div>
              </div>
            </Card>

            <Card className="overflow-hidden">
              <CardHeader>
                <CardTitle>Neraca - Pasiva (Liabilities & Equity)</CardTitle>
              </CardHeader>
              <div className="divide-y divide-border">
                {[...liabilities, ...equity].map((a) => (
                  <div key={a.account_code} className="px-4 py-2.5 flex justify-between items-center text-sm gap-2">
                    <span>
                      <span className="font-mono-num text-xs text-muted-foreground mr-2">{a.account_code}</span>
                      {a.account_name}
                    </span>
                    <span className="font-mono-num font-semibold whitespace-nowrap">{formatIDR(a.balance)}</span>
                  </div>
                ))}
                <div className="px-4 py-2.5 flex justify-between items-center text-sm gap-2">
                  <span className="text-[var(--ink-secondary)]">Laba Tahun Berjalan (Current Earnings)</span>
                  <span className="font-mono-num font-semibold whitespace-nowrap">{formatIDR(netIncome)}</span>
                </div>
                <div className="px-4 py-3 bg-muted flex justify-between items-center text-sm font-semibold">
                  <span>Total Pasiva</span>
                  <span className="font-mono-num">{formatIDR(totalLiab + totalEquity + netIncome)}</span>
                </div>
              </div>
            </Card>
          </div>

          <Card className="overflow-hidden">
            <CardHeader>
              <CardTitle>Laporan Laba Rugi (Profit & Loss Statement)</CardTitle>
            </CardHeader>
            <div className="divide-y divide-border">
              {revenue.map((a) => (
                <div key={a.account_code} className="px-4 py-2.5 flex justify-between text-sm">
                  <span>
                    <span className="font-mono-num text-xs text-muted-foreground mr-2">{a.account_code}</span>
                    {a.account_name}
                  </span>
                  <span className="font-mono-num font-semibold text-[var(--status-success-fg)]">+{formatIDR(a.balance)}</span>
                </div>
              ))}
              {expenses.map((a) => (
                <div key={a.account_code} className="px-4 py-2.5 flex justify-between text-sm">
                  <span>
                    <span className="font-mono-num text-xs text-muted-foreground mr-2">{a.account_code}</span>
                    {a.account_name}
                  </span>
                  <span className="font-mono-num font-semibold text-[var(--status-danger-fg)]">-{formatIDR(a.balance)}</span>
                </div>
              ))}
              <div className="px-4 py-3 bg-muted flex justify-between text-base font-semibold">
                <span>Laba Bersih (Net Income)</span>
                <span className="font-mono-num">{formatIDR(netIncome)}</span>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export const ClosingCockpitView: React.FC<{
  checks: Array<{ id: string; step: string; module: string; detail: string; passed: boolean }>;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}> = ({ checks, loading, error, onRetry }) => {
  const passedCount = checks.filter((c) => c.passed).length;

  return (
    <div className="space-y-5">
      {loading && <LoadingSkeleton rows={4} />}
      {!loading && error && <ErrorState message={error} onRetry={onRetry} />}

      {!loading && !error && (
        <div className="space-y-4">
          <Card className="p-4 flex items-center justify-between flex-wrap gap-3">
            <div>
              <div className="text-xs text-[var(--ink-secondary)]">Kesiapan Tutup Buku</div>
              <div className="text-lg font-semibold font-mono-num">
                {passedCount} / {checks.length} Pemeriksaan Lulus
              </div>
            </div>
            <StatusBadge status={passedCount === checks.length ? 'APPROVED' : 'OPEN'} />
          </Card>

          <div className="space-y-2.5">
            {checks.map((c) => (
              <Card key={c.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num text-xs font-semibold text-primary">{c.module}</span>
                    <span className="text-sm font-semibold text-foreground">{c.step}</span>
                  </div>
                  <p className="text-xs text-muted-foreground m-0">{c.detail}</p>
                </div>
                <StatusBadge status={c.passed ? 'COMPLETED' : 'OPEN'} />
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const DepreciationCurveView: React.FC<{
  coa: COAAccount[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}> = ({ coa, loading, error, onRetry }) => {
  const theme = useUIStore((s) => s.theme);
  const isDark = theme === 'dark';
  const assets = coa.filter((a) => a.account_type === 'ASSET');
  const totalAsset = assets.reduce((a, b) => a + b.balance, 0);
  const monthlyDep = Math.round(totalAsset / 60);

  const schedule = Array.from({ length: 12 }, (_, idx) => {
    const month = idx + 1;
    const accumulated = monthlyDep * month;
    return {
      bulan: `Bln ${month}`,
      nilaiBuku: Math.max(0, totalAsset - accumulated),
      akumulasi: accumulated,
    };
  });

  return (
    <div className="space-y-5">
      {loading && <LoadingSkeleton rows={4} />}
      {!loading && error && <ErrorState message={error} onRetry={onRetry} />}

      {!loading && !error && (
        <div className="space-y-5">
          <Card className="p-4">
            <CardHeader className="px-0 pt-0 pb-3 border-0">
              <CardTitle>Kurva Penurunan Nilai Buku Aset 12 Bulan (IDR)</CardTitle>
            </CardHeader>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={schedule} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(224,237,254,0.12)' : 'rgba(9,7,79,0.1)'} />
                  <XAxis dataKey="bulan" tick={{ fontSize: 11, fill: isDark ? '#E0E0E0' : '#1C1C1C' }} />
                  <YAxis tickFormatter={(v: number) => formatCompactIDR(v)} tick={{ fontSize: 11 }} width={86} />
                  <Tooltip formatter={(value) => formatIDR(Number(value ?? 0))} />
                  <Area
                    type="monotone"
                    dataKey="nilaiBuku"
                    name="Nilai Buku Bersih"
                    stroke={isDark ? '#E0EDFE' : '#09074F'}
                    fill={isDark ? 'rgba(224,237,254,0.2)' : 'rgba(9,7,79,0.14)'}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {assets.map((a) => (
              <Card key={a.account_code} className="p-4 space-y-2">
                <div className="font-mono-num text-xs font-semibold text-primary">{a.account_code}</div>
                <div className="text-sm font-semibold text-foreground">{a.account_name}</div>
                <div className="pt-2 border-t border-border space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Saldo Aset</span>
                    <span className="font-mono-num font-semibold">{formatIDR(a.balance)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Depresiasi / Bln</span>
                    <span className="font-mono-num font-semibold">{formatIDR(Math.round(a.balance / 60))}</span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
