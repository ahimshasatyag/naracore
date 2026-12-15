import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useErpQuery } from '@/hooks/use-erp-query';
import { apiRequest, formatIDR } from '@/lib/api';
import type { WorkOrder } from '@/types/erp';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { ModulePageMeta as MenuFolderMeta } from '@/features/types';
import { ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';

export const PPPage: React.FC<{ meta?: MenuFolderMeta }> = ({ meta }) => {
  const { token } = useAuth();
  const { data, loading, error, setError, reload } = useErpQuery<{ work_orders: WorkOrder[] }>(
    '/api/pp',
    'Gagal memuat Production Planning'
  );
  const [notice, setNotice] = useState<string | null>(null);
  const workOrders = data?.work_orders || [];

  const confirmOutput = async (woNo: string) => {
    setNotice(null);
    try {
      const updated = await apiRequest<WorkOrder>(`/api/pp/work-orders/${woNo}/confirm`, token, {
        method: 'POST',
        body: JSON.stringify({ add_qty: 2 }),
      });
      setNotice(`Konfirmasi produksi ${updated.wo_no}: selesai ${updated.completed_qty} / ${updated.planned_qty} unit.`);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengonfirmasi output produksi');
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
                <TableHead>No. WO</TableHead>
                <TableHead>Produk & Work Center</TableHead>
                <TableHead className="text-right">Progres Unit</TableHead>
                <TableHead className="text-right">Estimasi COGM</TableHead>
                <TableHead>Target</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </tr>
            </TableHeader>
            <TableBody>
              {workOrders.map((wo) => (
                <TableRow key={wo.wo_no}>
                  <TableCell className="font-mono-num font-medium">{wo.wo_no}</TableCell>
                  <TableCell>
                    <div className="font-medium">{wo.product_name}</div>
                    <div className="text-xs text-muted-foreground">{wo.work_center}</div>
                  </TableCell>
                  <TableCell className="font-mono-num text-right">
                    {wo.completed_qty} / {wo.planned_qty}
                  </TableCell>
                  <TableCell className="font-mono-num text-right whitespace-nowrap">{formatIDR(wo.est_cogm)}</TableCell>
                  <TableCell className="font-mono-num text-xs">{wo.due_date}</TableCell>
                  <TableCell><StatusBadge status={wo.status} /></TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" disabled={wo.status === 'COMPLETED'} onClick={() => void confirmOutput(wo.wo_no)}>
                      +2 Konfirmasi
                    </Button>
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

export default PPPage;
