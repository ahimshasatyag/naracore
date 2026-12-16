import React, { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatIDR } from '@/lib/api';
import type { Material, Project, PurchaseOrder } from '@/types/erp';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/form-controls';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';

export const DetailEditPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const psQuery = useErpQuery<{ projects: Project[] }>('/api/ps', 'Gagal memuat detail proyek BI');
  const mmQuery = useErpQuery<{ purchase_orders: PurchaseOrder[]; materials: Material[] }>(
    '/api/mm',
    'Gagal memuat komitmen PO'
  );

  const projects = psQuery.data?.projects || [];
  const project = useMemo(
    () => projects.find((p) => p.project_code === id) || null,
    [projects, id]
  );

  if (psQuery.loading && !psQuery.data) return <LoadingSkeleton rows={4} />;
  if (!psQuery.loading && psQuery.error && !psQuery.data) {
    return (
      <ErrorState
        title="Gagal Memuat Detail Proyek BI"
        message={psQuery.error}
        onRetry={() => void psQuery.reload()}
      />
    );
  }
  if (!project) {
    return (
      <Card className="rounded-2xl p-6 space-y-4">
        <EmptyState
          title="Proyek Tidak Ditemukan"
          description="Kode proyek yang diminta tidak tersedia di tabel ps_projects."
          action={
            <Button type="button" onClick={() => navigate('/businessintelligence')}>
              Kembali ke Business Intelligence
            </Button>
          }
        />
      </Card>
    );
  }

  const openPoTotal = (mmQuery.data?.purchase_orders || [])
    .filter((po) => po.status === 'PENDING' || po.status === 'APPROVED')
    .reduce((acc, po) => acc + po.total_amount, 0);
  const totalBudgetAll = projects.reduce((acc, p) => acc + p.budget_rab, 0) || 1;
  const allocatedCommitment = Math.round(openPoTotal * (project.budget_rab / totalBudgetAll));
  const remaining = project.budget_rab - project.actual_cost - allocatedCommitment;
  const spendPct = project.budget_rab > 0 ? Math.round((project.actual_cost / project.budget_rab) * 100) : 0;
  const variancePct = spendPct - project.progress_pct;

  const wbsBreakdown = [
    { wbs: `${project.wbs_root}.10`, name: 'Engineering & Perencanaan', share: 0.2 },
    { wbs: `${project.wbs_root}.20`, name: 'Pengadaan Material & Komitmen PO', share: 0.45 },
    { wbs: `${project.wbs_root}.30`, name: 'Konstruksi & Instalasi Lapangan', share: 0.25 },
    { wbs: `${project.wbs_root}.40`, name: 'Commissioning & Serah Terima', share: 0.1 },
  ].map((row) => {
    const plan = Math.round(project.budget_rab * row.share);
    const actual = Math.round(project.actual_cost * row.share);
    const commit = Math.round(allocatedCommitment * row.share);
    return { ...row, plan, actual, commit, balance: plan - actual - commit };
  });

  return (
    <Card className="rounded-2xl p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/businessintelligence"
            aria-label="Kembali ke Business Intelligence"
            className="w-9 h-9 rounded-xl border border-border bg-background hover:bg-muted text-foreground inline-flex items-center justify-center shrink-0"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
              <path d="m12 19-7-7 7-7" />
              <path d="M19 12H5" />
            </svg>
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-semibold tracking-tight text-foreground m-0 truncate">
                {project.project_name}
              </h1>
              <StatusBadge status={project.status} />
              <Badge variant={variancePct > 15 ? 'destructive' : variancePct > 5 ? 'warning' : 'success'}>
                Variansi {variancePct > 0 ? `+${variancePct}%` : `${variancePct}%`}
              </Badge>
            </div>
            <p className="text-xs text-[var(--ink-secondary)] m-0">
              <span className="font-mono-num">{project.project_code}</span> • WBS Root:{' '}
              <span className="font-mono-num">{project.wbs_root}</span> • Progres Fisik {project.progress_pct}%
            </p>
          </div>
        </div>

        <Button type="button" variant="outline" size="sm" onClick={() => navigate('/projectbuilder')}>
          Buka Project Builder (CJ20N)
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <Label>Anggaran Plan (RAB)</Label>
          <div className="px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm font-mono-num font-semibold">
            {formatIDR(project.budget_rab)}
          </div>
        </div>
        <div>
          <Label>Biaya Aktual</Label>
          <div className="px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm font-mono-num font-semibold">
            {formatIDR(project.actual_cost)} ({spendPct}%)
          </div>
        </div>
        <div>
          <Label>Komitmen PO Terbuka</Label>
          <div className="px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm font-mono-num font-semibold">
            {formatIDR(allocatedCommitment)}
          </div>
        </div>
        <div>
          <Label>Sisa Anggaran</Label>
          <div
            className={`px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm font-mono-num font-semibold ${
              remaining < 0 ? 'text-[var(--status-danger-fg)]' : 'text-[var(--status-success-fg)]'
            }`}
          >
            {formatIDR(remaining)}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-foreground m-0">Rincian Elemen WBS (Plan vs Aktual vs Komitmen)</h2>
        <div className="rounded-xl border border-border overflow-hidden">
          <Table paginate={false}>
            <TableHeader>
              <tr>
                <TableHead>Elemen WBS</TableHead>
                <TableHead>Deskripsi Pekerjaan</TableHead>
                <TableHead className="text-right">Plan (RAB)</TableHead>
                <TableHead className="text-right">Aktual</TableHead>
                <TableHead className="text-right">Komitmen PO</TableHead>
                <TableHead className="text-right">Sisa Anggaran</TableHead>
              </tr>
            </TableHeader>
            <TableBody>
              {wbsBreakdown.map((w) => (
                <TableRow key={w.wbs}>
                  <TableCell className="font-mono-num text-xs font-semibold text-primary">{w.wbs}</TableCell>
                  <TableCell className="text-sm font-medium">{w.name}</TableCell>
                  <TableCell className="text-right font-mono-num">{formatIDR(w.plan)}</TableCell>
                  <TableCell className="text-right font-mono-num">{formatIDR(w.actual)}</TableCell>
                  <TableCell className="text-right font-mono-num">{formatIDR(w.commit)}</TableCell>
                  <TableCell className="text-right font-mono-num font-semibold">{formatIDR(w.balance)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </Card>
  );
};

export default DetailEditPage;
