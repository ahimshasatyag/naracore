import React, { useState } from 'react';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatTimestamp } from '@/lib/api';
import type { TerminalLog } from '@/types/erp';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/form-controls';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { ModulePageMeta as MenuFolderMeta } from '@/features/types';
import { EmptyState, ErrorState, LoadingSkeleton, PageHeader } from '@/components/UiStates';

export const AuditLogsPage: React.FC<{ meta?: MenuFolderMeta }> = ({ meta }) => {
  const { data, loading, error, reload } = useErpQuery<{ logs: TerminalLog[] }>(
    '/api/basis/terminal-logs',
    'Gagal memuat Terminal Audit Logs'
  );
  const [query, setQuery] = useState('');
  const logs = data?.logs || [];

  const filtered = logs.filter((l) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      l.command_text.toLowerCase().includes(q) ||
      l.user_email.toLowerCase().includes(q) ||
      l.session_id.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title={meta?.title || 'Terminal Audit Trail (t_terminal_logs)'}
        subtitle={
          meta?.subtitle ||
          'Perekaman asinkron seluruh baris perintah yang dieksekusi melalui Naracore Core Terminal lengkap dengan user_id, session_id, dan IP klien.'
        }
        tcode={meta?.tcode || 'SM20'}
        actions={
          <div className="flex items-center gap-2">
            <label htmlFor="audit-search" className="sr-only">
              Cari log perintah terminal
            </label>
            <Input
              id="audit-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter perintah / email..."
              className="w-auto text-xs"
            />
            <Button variant="outline" onClick={() => void reload()}>
              Segarkan
            </Button>
          </div>
        }
      />
      {loading && <LoadingSkeleton rows={4} />}
      {!loading && error && <ErrorState message={error} onRetry={() => void reload()} />}
      {!loading && !error && (
        <Card className="overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-4">
              <EmptyState title="Belum ada entri audit" description="Jalankan perintah pada Core Terminal (11209) untuk merekam jejak audit." />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <tr>
                  <TableHead>Waktu Eksekusi</TableHead>
                  <TableHead>Pengguna</TableHead>
                  <TableHead>Perintah (command_text)</TableHead>
                  <TableHead>Session ID</TableHead>
                  <TableHead>Client IP</TableHead>
                </tr>
              </TableHeader>
              <TableBody>
                {filtered.map((l) => (
                  <TableRow key={l.id_log}>
                    <TableCell className="py-2.5 font-mono-num text-xs whitespace-nowrap">{formatTimestamp(l.executed_at)}</TableCell>
                    <TableCell className="py-2.5 text-xs">{l.user_email}</TableCell>
                    <TableCell className="py-2.5 font-mono-num text-xs font-semibold text-foreground">{l.command_text}</TableCell>
                    <TableCell className="py-2.5 font-mono-num text-xs text-muted-foreground">{l.session_id.slice(0, 12)}</TableCell>
                    <TableCell className="py-2.5 font-mono-num text-xs text-muted-foreground">{l.client_ip}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      )}
    </div>
  );
};

export default AuditLogsPage;
