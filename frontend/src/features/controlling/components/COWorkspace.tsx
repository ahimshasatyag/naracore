import React from 'react';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatIDR } from '@/lib/api';
import type { CostCenter } from '@/types/erp';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { ModulePageMeta as MenuFolderMeta } from '@/features/types';
import { ErrorState, LoadingSkeleton } from '@/components/UiStates';

export const COPage: React.FC<{ meta?: MenuFolderMeta }> = ({ meta }) => {
  const { data, loading, error, reload } = useErpQuery<{ cost_centers: CostCenter[] }>(
    '/api/co',
    'Gagal memuat Controlling'
  );
  const centers = data?.cost_centers || [];

  return (
    <div className="space-y-5">
      {loading && <LoadingSkeleton rows={3} />}
      {!loading && error && <ErrorState message={error} onRetry={() => void reload()} />}
      {!loading && !error && (
        <Card className="overflow-hidden">
          {meta && (
            <CardHeader>
              <CardTitle>{meta.title}</CardTitle>
              <CardDescription>{meta.subtitle}</CardDescription>
            </CardHeader>
          )}
          <Table>
            <TableHeader>
              <tr>
                <TableHead>Cost Center</TableHead>
                <TableHead>Unit / Departemen</TableHead>
                <TableHead>Profit Center</TableHead>
                <TableHead className="text-right">Anggaran Tahunan</TableHead>
                <TableHead className="text-right">Realisasi</TableHead>
                <TableHead className="text-right">Serapan</TableHead>
              </tr>
            </TableHeader>
            <TableBody>
              {centers.map((c) => {
                const pct = Math.round((c.actual_spend / Math.max(c.annual_budget, 1)) * 100);
                return (
                  <TableRow key={c.cc_code}>
                    <TableCell className="font-mono-num font-medium">{c.cc_code}</TableCell>
                    <TableCell className="font-medium">{c.cc_name}</TableCell>
                    <TableCell className="font-mono-num text-xs">{c.profit_center}</TableCell>
                    <TableCell className="font-mono-num text-right whitespace-nowrap">{formatIDR(c.annual_budget)}</TableCell>
                    <TableCell className="font-mono-num text-right whitespace-nowrap">{formatIDR(c.actual_spend)}</TableCell>
                    <TableCell className={`font-mono-num text-right font-semibold ${pct >= 85 ? 'text-[var(--status-warn-fg)]' : 'text-[var(--status-success-fg)]'}`}>
                      {pct}%
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
};

export default COPage;
