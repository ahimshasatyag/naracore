import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useErpQuery } from '@/hooks/use-erp-query';
import { apiRequest, formatIDR } from '@/lib/api';
import type { Employee, JournalEntry } from '@/types/erp';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/form-controls';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { ModulePageMeta as MenuFolderMeta } from '@/features/types';
import { ErrorState, LoadingSkeleton, PageHeader, StatusBadge } from '@/components/UiStates';

export const HCMPage: React.FC<{ meta?: MenuFolderMeta }> = ({ meta }) => {
  const { token } = useAuth();
  const { data, loading, error, setError, reload, invalidate } = useErpQuery<{ employees: Employee[] }>(
    '/api/hcm',
    'Gagal memuat Human Capital'
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [period, setPeriod] = useState('2026-12');
  const [running, setRunning] = useState(false);
  const employees = data?.employees || [];

  const handleRunPayroll = async () => {
    setRunning(true);
    setNotice(null);
    setError(null);
    try {
      const journal = await apiRequest<JournalEntry>('/api/hcm/payroll/run', token, {
        method: 'POST',
        body: JSON.stringify({ period }),
      });
      setNotice(
        `Payroll periode ${period} berhasil dijalankan. Jurnal Beban Gaji, PPh 21 & BPJS (${journal.journal_no}, total ${formatIDR(journal.total_debit)}) otomatis diposting ke FI.`
      );
      invalidate(['/api/fi', '/api/dashboard']);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses penggajian');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={meta?.title || 'Human Capital Management (HCM & Payroll)'}
        subtitle={
          meta?.subtitle ||
          'Database karyawan, jadwal shift, kehadiran, perhitungan gaji (Payroll), pemotongan PPh 21 & BPJS, serta jurnal beban gaji otomatis ke FI.'
        }
        tcode={meta?.tcode || 'PA30'}
        actions={
          <div className="flex items-center gap-2">
            <label htmlFor="payroll-period" className="sr-only">
              Periode Penggajian
            </label>
            <Input
              id="payroll-period"
              type="month"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="w-auto font-mono-num text-xs"
            />
            <Button disabled={running} onClick={() => void handleRunPayroll()}>
              {running ? 'Memproses...' : 'Jalankan Payroll & Auto-Journal'}
            </Button>
          </div>
        }
      />

      {notice && <Alert variant="success">{notice}</Alert>}
      {loading && <LoadingSkeleton rows={4} />}
      {!loading && error && <ErrorState message={error} onRetry={() => void reload()} />}
      {!loading && !error && (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <tr>
                <TableHead>ID</TableHead>
                <TableHead>Nama & Jabatan</TableHead>
                <TableHead>Departemen</TableHead>
                <TableHead>Shift</TableHead>
                <TableHead className="text-right">Kehadiran</TableHead>
                <TableHead className="text-right">Gaji Pokok (IDR)</TableHead>
                <TableHead>Status</TableHead>
              </tr>
            </TableHeader>
            <TableBody>
              {employees.map((emp) => (
                <TableRow key={emp.emp_id}>
                  <TableCell className="font-mono-num font-medium">{emp.emp_id}</TableCell>
                  <TableCell>
                    <div className="font-medium">{emp.full_name}</div>
                    <div className="text-xs text-muted-foreground">{emp.position}</div>
                  </TableCell>
                  <TableCell>{emp.department}</TableCell>
                  <TableCell className="font-mono-num text-xs">{emp.shift_group}</TableCell>
                  <TableCell className="font-mono-num text-right">{emp.attendance_pct.toFixed(1)}%</TableCell>
                  <TableCell className="font-mono-num text-right whitespace-nowrap">{formatIDR(emp.base_salary)}</TableCell>
                  <TableCell><StatusBadge status={emp.status} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
};

export default HCMPage;
