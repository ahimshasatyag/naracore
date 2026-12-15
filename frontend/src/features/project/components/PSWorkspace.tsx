import React from 'react';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatIDR } from '@/lib/api';
import type { Project } from '@/types/erp';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { ModulePageMeta as MenuFolderMeta } from '@/features/types';
import { ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';

export const PSPage: React.FC<{ meta?: MenuFolderMeta }> = ({ meta }) => {
  const { data, loading, error, reload } = useErpQuery<{ projects: Project[] }>(
    '/api/ps',
    'Gagal memuat Project System'
  );
  const projects = data?.projects || [];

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
                <TableHead>Kode Proyek</TableHead>
                <TableHead>Nama Proyek & WBS</TableHead>
                <TableHead className="text-right">Anggaran RAB</TableHead>
                <TableHead className="text-right">Realisasi Biaya</TableHead>
                <TableHead className="text-right">Termin Tertagih</TableHead>
                <TableHead className="text-right">Progres</TableHead>
                <TableHead>Status</TableHead>
              </tr>
            </TableHeader>
            <TableBody>
              {projects.map((p) => (
                <TableRow key={p.project_code}>
                  <TableCell className="font-mono-num font-medium">{p.project_code}</TableCell>
                  <TableCell>
                    <div className="font-medium">{p.project_name}</div>
                    <div className="text-xs font-mono-num text-muted-foreground">WBS Root: {p.wbs_root}</div>
                  </TableCell>
                  <TableCell className="font-mono-num text-right whitespace-nowrap">{formatIDR(p.budget_rab)}</TableCell>
                  <TableCell className="font-mono-num text-right whitespace-nowrap">{formatIDR(p.actual_cost)}</TableCell>
                  <TableCell className="font-mono-num text-right whitespace-nowrap">{formatIDR(p.billed_amount)}</TableCell>
                  <TableCell className="font-mono-num text-right font-semibold">{p.progress_pct}%</TableCell>
                  <TableCell><StatusBadge status={p.status} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
};

export default PSPage;
