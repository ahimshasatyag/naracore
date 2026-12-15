import React, { useMemo } from 'react';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatCompactIDR, formatIDR } from '@/lib/api';
import type { Employee } from '@/types/erp';
import { FioriWorkbench, StatusBadge } from '@/components/fiori/FioriWorkbench';
import { FioriKanbanFloorplan } from '@/components/fiori/floorplans/FioriKanbanFloorplan';
import { FioriMasterDetailFloorplan } from '@/components/fiori/floorplans/FioriMasterDetailFloorplan';
import { FioriTreeCapacityFloorplan } from '@/components/fiori/floorplans/FioriTreeCapacityFloorplan';
import HCMWorkspace from '@/features/hcm/components/HCMWorkspace';

export type HCMFioriVariant =
  | 'personnelactions'
  | 'hrinfotypes'
  | 'workschedule'
  | 'timeevaluation'
  | 'payrolldriver'
  | 'payrollposting';

export const HCMFioriView: React.FC<{ variant: HCMFioriVariant }> = ({ variant }) => {
  const { data, loading, error, reload } = useErpQuery<{ employees: Employee[] }>(
    '/api/hcm',
    'Gagal memuat Human Capital Management'
  );
  const employees = data?.employees || [];

  const shiftColumns = useMemo(() => {
    const groups = new Map<string, Employee[]>();
    employees.forEach((e) => {
      const list = groups.get(e.shift_group) || [];
      list.push(e);
      groups.set(e.shift_group, list);
    });
    return Array.from(groups.entries()).map(([shift, list]) => ({
      key: shift,
      title: `Shift ${shift}`,
      items: list.map((emp) => ({
        id: emp.emp_id,
        code: emp.emp_id,
        title: emp.full_name,
        subtitle: `${emp.position} (${emp.department})`,
        amountLabel: `${emp.attendance_pct.toFixed(1)}% Hadir`,
        metaText: formatCompactIDR(emp.base_salary),
        status: emp.status,
      })),
    }));
  }, [employees]);

  if (variant === 'payrolldriver' || variant === 'payrollposting') {
    const isPosting = variant === 'payrollposting';
    return (
      <HCMWorkspace
        meta={{
          title: isPosting ? 'Payroll Posting to Accounting' : 'Payroll Driver Execution',
          subtitle: isPosting
            ? 'Jalankan posting jurnal beban gaji, PPh 21, dan BPJS otomatis ke Buku Besar Financial Accounting.'
            : 'Eksekusi perhitungan gaji bulanan seluruh karyawan aktif beserta auto-journal FI.',
          tcode: isPosting ? 'PC00_P' : 'PC00',
        }}
      />
    );
  }

  if (variant === 'hrinfotypes') {
    return (
      <FioriMasterDetailFloorplan
        title="HR Master Infotypes"
        subtitle="Master-Detail profil karyawan lengkap dengan jabatan, grup shift, kehadiran, dan simulasi komponen gaji."
        tcode="PA30"
        activeRoute="/hrinfotypes"
        loading={loading}
        error={error}
        onRetry={() => void reload()}
        searchPlaceholder="Cari ID, nama, atau departemen karyawan..."
        items={employees.map((e) => ({
          id: e.emp_id,
          code: e.emp_id,
          title: e.full_name,
          subtitle: `${e.position} | ${e.department}`,
          highlightValue: formatCompactIDR(e.base_salary),
          status: e.status,
          nextAction: { label: 'Jalankan Payroll (PC00)', route: '/payrolldriver' },
          fields: [
            { label: 'ID Karyawan', value: e.emp_id, mono: true },
            { label: 'Departemen', value: e.department },
            { label: 'Jabatan', value: e.position },
            { label: 'Grup Shift', value: e.shift_group, mono: true },
            { label: 'Tingkat Kehadiran', value: `${e.attendance_pct.toFixed(1)}%`, mono: true },
            { label: 'Gaji Pokok', value: formatIDR(e.base_salary), mono: true },
            { label: 'Estimasi PPh 21 (5%)', value: formatIDR(Math.round(e.base_salary * 0.05)), mono: true },
            { label: 'Estimasi BPJS (4%)', value: formatIDR(Math.round(e.base_salary * 0.04)), mono: true },
          ],
        }))}
      />
    );
  }

  if (variant === 'workschedule') {
    return (
      <FioriKanbanFloorplan
        title="Work Schedule & Shift Roster Board"
        subtitle="Distribusi penjadwalan karyawan berdasarkan grup shift operasional dari tabel hcm_employees."
        tcode="PT01"
        loading={loading}
        error={error}
        onRetry={() => void reload()}
        primaryLink={{ label: 'Evaluasi Kehadiran (PT60)', route: '/timeevaluation' }}
        columns={shiftColumns}
      />
    );
  }

  if (variant === 'timeevaluation') {
    return (
      <FioriTreeCapacityFloorplan
        title="Time Evaluation & Attendance Scorecard"
        subtitle="Pemantauan persentase kehadiran karyawan sebagai dasar perhitungan tunjangan dan payroll."
        tcode="PT60"
        loading={loading}
        error={error}
        onRetry={() => void reload()}
        nodes={employees.map((e) => ({
          id: e.emp_id,
          code: e.emp_id,
          title: e.full_name,
          subtitle: `${e.position} | ${e.department} | Shift ${e.shift_group}`,
          progressPct: e.attendance_pct,
          primaryMetric: `${e.attendance_pct.toFixed(1)}%`,
          secondaryMetric: formatIDR(e.base_salary),
          status: e.status,
        }))}
      />
    );
  }

  const totalGross = employees.reduce((a, b) => a + b.base_salary, 0);
  const avgAtt =
    employees.length > 0
      ? (employees.reduce((a, b) => a + b.attendance_pct, 0) / employees.length).toFixed(1)
      : '0.0';

  return (
    <FioriWorkbench
      title="Personnel Actions Register (PA40)"
      subtitle="Daftar tindakan kepegawaian, penempatan unit kerja, dan status aktif karyawan."
      tcode="PA40"
      activeRoute="/personnelactions"
      loading={loading}
      error={error}
      onRetry={() => void reload()}
      metrics={[
        { label: 'Total Karyawan', value: String(employees.length), detail: 'Tabel hcm_employees' },
        { label: 'Rata-rata Kehadiran', value: `${avgAtt}%`, detail: 'Periode berjalan' },
        { label: 'Total Gaji Pokok', value: formatCompactIDR(totalGross), detail: 'Komponen tetap' },
        { label: 'Grup Shift', value: String(shiftColumns.length), detail: 'Jadwal aktif' },
      ]}
      rows={employees}
      rowKey={(r) => r.emp_id}
      statusAccessor={(r) => r.status}
      columns={[
        { key: 'emp_id', header: 'ID', mono: true, render: (r) => <span className="font-semibold">{r.emp_id}</span> },
        { key: 'full_name', header: 'Nama & Jabatan', render: (r) => `${r.full_name} (${r.position})` },
        { key: 'department', header: 'Departemen', render: (r) => r.department },
        { key: 'shift_group', header: 'Shift', mono: true, render: (r) => r.shift_group },
        { key: 'attendance_pct', header: 'Kehadiran', align: 'right', mono: true, render: (r) => `${r.attendance_pct.toFixed(1)}%` },
        { key: 'base_salary', header: 'Gaji Pokok', align: 'right', mono: true, render: (r) => formatIDR(r.base_salary) },
        { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]}
    />
  );
};
