import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useErpQuery } from '@/hooks/use-erp-query';
import { apiRequest, formatTimestamp } from '@/lib/api';
import type { QualityInspection } from '@/types/erp';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { ModulePageMeta as MenuFolderMeta } from '@/features/types';
import { ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';

export const QMPage: React.FC<{ meta?: MenuFolderMeta }> = ({ meta }) => {
  const { token } = useAuth();
  const { data, loading, error, setError, reload } = useErpQuery<{ inspections: QualityInspection[] }>(
    '/api/qm',
    'Gagal memuat Quality Management'
  );
  const [notice, setNotice] = useState<string | null>(null);
  const items = data?.inspections || [];

  const decide = async (inspNo: string, decision: 'RELEASED' | 'NCR_HOLD') => {
    setNotice(null);
    try {
      const res = await apiRequest<QualityInspection>(`/api/qm/inspections/${inspNo}/decide`, token, {
        method: 'POST',
        body: JSON.stringify({ decision }),
      });
      setNotice(`Lot inspeksi ${res.insp_no} ditetapkan sebagai ${res.decision}.`);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan keputusan QC');
    }
  };

  return (
    <div className="space-y-5">
      {notice && <Alert variant="success">{notice}</Alert>}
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
                <TableHead>No. Lot</TableHead>
                <TableHead>Tahap</TableHead>
                <TableHead>Material & Referensi</TableHead>
                <TableHead className="text-right">Sampel / Cacat</TableHead>
                <TableHead>Keputusan</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </tr>
            </TableHeader>
            <TableBody>
              {items.map((q) => (
                <TableRow key={q.insp_no}>
                  <TableCell className="font-mono-num font-medium">{q.insp_no}</TableCell>
                  <TableCell className="font-mono-num text-xs font-semibold">{q.stage}</TableCell>
                  <TableCell>
                    <div className="font-medium">{q.material_name}</div>
                    <div className="text-xs text-muted-foreground font-mono-num">
                      Ref: {q.ref_doc} ({formatTimestamp(q.inspected_at)})
                    </div>
                  </TableCell>
                  <TableCell className="font-mono-num text-right">
                    {q.sample_size} / <span className={q.defect_count > 0 ? 'text-[var(--status-danger-fg)] font-semibold' : ''}>{q.defect_count}</span>
                  </TableCell>
                  <TableCell><StatusBadge status={q.decision} /></TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <div className="inline-flex gap-1.5">
                      <Button size="sm" onClick={() => void decide(q.insp_no, 'RELEASED')}>
                        Rilis Stok
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => void decide(q.insp_no, 'NCR_HOLD')}>
                        NCR Hold
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
};

export default QMPage;
