import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useErpQuery } from '@/hooks/use-erp-query';
import { apiRequest } from '@/lib/api';
import type { MaintenanceTicket } from '@/types/erp';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { ModulePageMeta as MenuFolderMeta } from '@/features/types';
import { ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';

export const PMPage: React.FC<{ meta?: MenuFolderMeta }> = ({ meta }) => {
  const { token } = useAuth();
  const { data, loading, error, setError, reload } = useErpQuery<{ tickets: MaintenanceTicket[] }>(
    '/api/pm',
    'Gagal memuat Plant Maintenance'
  );
  const [notice, setNotice] = useState<string | null>(null);
  const tickets = data?.tickets || [];

  const advanceStatus = async (ticketNo: string, nextStatus: string) => {
    setNotice(null);
    try {
      const res = await apiRequest<MaintenanceTicket>(`/api/pm/tickets/${ticketNo}/status`, token, {
        method: 'POST',
        body: JSON.stringify({ status: nextStatus }),
      });
      setNotice(`Tiket ${res.ticket_no} diperbarui menjadi ${res.status}.`);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah status tiket');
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
                <TableHead>Tiket</TableHead>
                <TableHead>Mesin & Lokasi</TableHead>
                <TableHead>Jenis</TableHead>
                <TableHead>Teknisi</TableHead>
                <TableHead>Jadwal</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </tr>
            </TableHeader>
            <TableBody>
              {tickets.map((t) => (
                <TableRow key={t.ticket_no}>
                  <TableCell className="font-mono-num font-medium">{t.ticket_no}</TableCell>
                  <TableCell>
                    <div className="font-medium">{t.equipment_name}</div>
                    <div className="text-xs text-muted-foreground font-mono-num">
                      {t.equipment_id} | {t.location}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs font-medium">{t.maint_type}</TableCell>
                  <TableCell>{t.technician}</TableCell>
                  <TableCell className="font-mono-num text-xs">{t.scheduled_date}</TableCell>
                  <TableCell><StatusBadge status={t.status} /></TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    {t.status !== 'CLOSED' ? (
                      <Button
                        size="sm"
                        onClick={() => void advanceStatus(t.ticket_no, t.status === 'OPEN' ? 'IN_PROGRESS' : 'CLOSED')}
                      >
                        {t.status === 'OPEN' ? 'Mulai Kerjakan' : 'Tutup Tiket'}
                      </Button>
                    ) : (
                      <span className="text-xs text-muted-foreground">Selesai</span>
                    )}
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

export default PMPage;
