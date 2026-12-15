import React from 'react';
import { useAuthStore } from '@/stores';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatTimestamp } from '@/lib/api';
import type { RoleMatrixRow, TerminalLog } from '@/types/erp';
import { FioriWorkbench } from '@/components/fiori/FioriWorkbench';
import { FioriMasterDetailFloorplan } from '@/components/fiori/floorplans/FioriMasterDetailFloorplan';
import { FioriTreeCapacityFloorplan } from '@/components/fiori/floorplans/FioriTreeCapacityFloorplan';

export type BasisFioriVariant =
  | 'authorizationcheck'
  | 'abapdictionary'
  | 'transportsystem'
  | 'backgroundjobs';

const SUPABASE_TABLES = [
  { table: 'm_menu', domain: 'Basis / Navigation', type: 'Master Menu', desc: 'Hierarki 102 menu ERP dan folder rute' },
  { table: 'm_roles', domain: 'Basis / RBAC', type: 'Master Role', desc: 'Definisi role (SYSADMIN, DIRECTOR, OPS_STAFF, FINANCE)' },
  { table: 'm_role_menus', domain: 'Basis / RBAC', type: 'Mapping', desc: 'Relasi izin akses menu per role termasuk 11209' },
  { table: 'm_user_profiles', domain: 'Basis / Auth', type: 'Master User', desc: 'Profil pengguna terhubung Supabase Auth' },
  { table: 'm_user_roles', domain: 'Basis / Auth', type: 'Mapping', desc: 'Penetapan role aktif untuk setiap user' },
  { table: 't_approvals', domain: '101 Executive', type: 'Transaction', desc: 'Antrean My Inbox Approval Center lintas modul' },
  { table: 'mm_vendors', domain: '102 MM', type: 'Master Data', desc: 'Master pemasok, kategori, dan termin pembayaran' },
  { table: 'mm_materials', domain: '102 MM / 103 WM', type: 'Master Data', desc: 'Master material, stok berjalan, reorder point, valuasi' },
  { table: 'mm_purchase_orders', domain: '102 MM', type: 'Transaction', desc: 'Dokumen Purchase Order dan status persetujuan' },
  { table: 'wm_stock_movements', domain: '103 WM', type: 'Transaction', desc: 'Mutasi GR, GI, Transfer Posting, dan link jurnal FI' },
  { table: 'sd_customers', domain: '104 SD', type: 'Master Data', desc: 'Master pelanggan, credit limit, dan saldo AR' },
  { table: 'sd_sales_orders', domain: '104 SD', type: 'Transaction', desc: 'Dokumen Sales Order, credit hold, dan billing' },
  { table: 'pp_work_orders', domain: '105 PP', type: 'Transaction', desc: 'Production Order, work center, output, dan COGM' },
  { table: 'qm_inspections', domain: '106 QM', type: 'Transaction', desc: 'Inspection lot IQC/IPQC/FQC dan usage decision' },
  { table: 'pm_tickets', domain: '107 PM', type: 'Transaction', desc: 'Tiket perawatan mesin preventive dan corrective' },
  { table: 'ps_projects', domain: '108 PS', type: 'Transaction', desc: 'Struktur WBS, RAB, realisasi biaya, dan termin' },
  { table: 'fi_coa', domain: '109 FI', type: 'Master Data', desc: 'Chart of Accounts dan saldo berjalan real-time' },
  { table: 'fi_journal_headers', domain: '109 FI', type: 'Transaction', desc: 'Header jurnal Buku Besar manual dan auto-journal' },
  { table: 'fi_journal_lines', domain: '109 FI', type: 'Transaction', desc: 'Baris detail debit dan kredit jurnal ACID' },
  { table: 'co_cost_centers', domain: '110 CO', type: 'Master Data', desc: 'Cost center, profit center, anggaran, dan realisasi' },
  { table: 'hcm_employees', domain: '111 HCM', type: 'Master Data', desc: 'Data karyawan, shift, kehadiran, dan gaji pokok' },
  { table: 't_terminal_logs', domain: '112 Basis', type: 'Audit Trail', desc: 'Rekaman perintah Naracore Core Terminal (11209)' },
];

export const BasisFioriView: React.FC<{ variant: BasisFioriVariant }> = ({ variant }) => {
  const user = useAuthStore((s) => s.user);
  const menus = useAuthStore((s) => s.menus);
  const hasTerminalAccess = useAuthStore((s) => s.hasTerminalAccess);

  const rbac = useErpQuery<{ roles: RoleMatrixRow[] }>('/api/basis/rbac', 'Gagal memuat matriks RBAC');
  const logs = useErpQuery<{ logs: TerminalLog[] }>('/api/basis/terminal-logs', 'Gagal memuat audit log');

  if (variant === 'authorizationcheck') {
    const nodes = menus.map((group) => {
      const childCount = (group.children || []).length;
      return {
        id: group.id_menu,
        code: `MODUL ${group.id_menu}`,
        title: group.nm_menu,
        subtitle: `Role aktif: ${user?.role || '-'} (${user?.email || ''})`,
        progressPct: 100,
        primaryMetric: `${childCount} sub-menu`,
        secondaryMetric: group.id_menu === '112' ? (hasTerminalAccess ? 'Terminal 11209 Aktif' : 'Terminal Terkunci') : 'Otorisasi Penuh',
        status: 'ACTIVE',
        children: (group.children || []).slice(0, 3).map((c) => ({
          label: c.nm_menu,
          value: c.nm_folder,
          mono: true,
        })),
      };
    });

    return (
      <FioriTreeCapacityFloorplan
        title="Authorization Check (SU53)"
        subtitle="Cakupan izin akses modul yang aktif untuk sesi pengguna saat ini berdasarkan matriks RBAC Supabase."
        tcode="SU53"
        nodes={nodes}
        loading={rbac.loading}
        error={rbac.error}
        onRetry={() => void rbac.reload()}
      />
    );
  }

  if (variant === 'abapdictionary') {
    return (
      <FioriMasterDetailFloorplan
        title="Data Dictionary / Supabase Schema"
        subtitle="Inspektor skema 22 tabel aktif pada proyek Supabase PostgreSQL Naracore ERP."
        tcode="SE11"
        activeRoute="/abapdictionary"
        searchPlaceholder="Cari nama tabel atau domain ERP..."
        items={SUPABASE_TABLES.map((t) => ({
          id: t.table,
          code: `public.${t.table}`,
          title: t.table,
          subtitle: `${t.domain} | ${t.type}`,
          status: t.type,
          fields: [
            { label: 'Nama Tabel', value: `public.${t.table}`, mono: true },
            { label: 'Domain Modul', value: t.domain },
            { label: 'Kategori Tabel', value: t.type },
            { label: 'Database Engine', value: 'Supabase PostgreSQL', mono: true },
          ],
          notes: t.desc,
        }))}
      />
    );
  }

  const isTransport = variant === 'transportsystem';
  const logRows = logs.data?.logs || [];

  return (
    <FioriWorkbench
      title={isTransport ? 'Transport Management System (STMS)' : 'Background Jobs Monitor (SM37)'}
      subtitle={
        isTransport
          ? 'Riwayat eksekusi perintah sistem dan transport yang tercatat pada tabel t_terminal_logs.'
          : 'Pemantauan eksekusi job latar belakang, sinkronisasi auto-journal, dan audit aktivitas sistem.'
      }
      tcode={isTransport ? 'STMS' : 'SM37'}
      activeRoute={isTransport ? '/transportsystem' : '/backgroundjobs'}
      loading={logs.loading}
      error={logs.error}
      onRetry={() => void logs.reload()}
      metrics={[
        { label: 'Total Log Eksekusi', value: String(logRows.length), detail: 'Tabel t_terminal_logs' },
        { label: 'Role Terdaftar', value: String(rbac.data?.roles?.length ?? 0), detail: 'Tabel m_roles' },
        { label: 'Operator Tercatat', value: String(new Set(logRows.map((l) => l.user_email)).size), detail: 'Pengguna unik' },
        { label: 'Status Sistem', value: 'ONLINE', detail: 'Supabase + GoFiber' },
      ]}
      rows={logRows}
      rowKey={(r) => String(r.id_log)}
      columns={[
        { key: 'executed_at', header: 'Waktu', mono: true, render: (r) => formatTimestamp(r.executed_at) },
        { key: 'user_email', header: 'Operator', render: (r) => r.user_email },
        { key: 'command_text', header: isTransport ? 'Perintah Transport' : 'Job / Perintah', mono: true, render: (r) => <span className="font-semibold">{r.command_text}</span> },
        { key: 'session_id', header: 'Session ID', mono: true, render: (r) => r.session_id.slice(0, 12) },
        { key: 'client_ip', header: 'Client IP', mono: true, render: (r) => r.client_ip },
      ]}
    />
  );
};
