import React, { useMemo } from 'react';
import { useErpQuery } from '@/hooks/use-erp-query';
import type { MaintenanceTicket } from '@/types/erp';
import { FioriWorkbench, StatusBadge } from '@/components/fiori/FioriWorkbench';
import { FioriKanbanFloorplan } from '@/components/fiori/floorplans/FioriKanbanFloorplan';
import { FioriMasterDetailFloorplan } from '@/components/fiori/floorplans/FioriMasterDetailFloorplan';
import PMWorkspace from '@/features/maintenance/components/PMWorkspace';

export type PMFioriVariant =
  | 'equipmentmaster'
  | 'installedbase'
  | 'servicenotification'
  | 'maintenanceorder'
  | 'serviceconfirmation'
  | 'servicebilling';

export const PMFioriView: React.FC<{ variant: PMFioriVariant }> = ({ variant }) => {
  const { data, loading, error, reload } = useErpQuery<{ tickets: MaintenanceTicket[] }>(
    '/api/pm',
    'Gagal memuat Plant Maintenance'
  );
  const tickets = data?.tickets || [];

  const equipmentRows = useMemo(() => {
    const map = new Map<
      string,
      { equipment_id: string; equipment_name: string; location: string; technician: string; tickets: number; latestStatus: string; maint_type: string; scheduled_date: string }
    >();
    tickets.forEach((t) => {
      const cur = map.get(t.equipment_id) || {
        equipment_id: t.equipment_id,
        equipment_name: t.equipment_name,
        location: t.location,
        technician: t.technician,
        tickets: 0,
        latestStatus: t.status,
        maint_type: t.maint_type,
        scheduled_date: t.scheduled_date,
      };
      cur.tickets += 1;
      cur.latestStatus = t.status;
      map.set(t.equipment_id, cur);
    });
    return Array.from(map.values());
  }, [tickets]);

  if (variant === 'maintenanceorder' || variant === 'serviceconfirmation') {
    return <PMWorkspace />;
  }

  if (variant === 'equipmentmaster' || variant === 'installedbase') {
    const isIbase = variant === 'installedbase';
    return (
      <FioriMasterDetailFloorplan
        title={isIbase ? 'Installed Base Structure' : 'Equipment Master Registry'}
        subtitle={
          isIbase
            ? 'Pemetaan mesin dan peralatan terpasang per area lokasi pabrik beserta PIC teknisnya.'
            : 'Master-Detail peralatan produksi lengkap dengan riwayat pemeliharaan preventif dan korektif.'
        }
        tcode={isIbase ? 'IB51' : 'IE01'}
        activeRoute={isIbase ? '/installedbase' : '/equipmentmaster'}
        loading={loading}
        error={error}
        onRetry={() => void reload()}
        searchPlaceholder="Cari ID mesin, nama equipment, atau lokasi..."
        items={equipmentRows.map((eq) => ({
          id: eq.equipment_id,
          code: eq.equipment_id,
          title: eq.equipment_name,
          subtitle: eq.location,
          highlightValue: `${eq.tickets} tiket`,
          status: eq.latestStatus,
          nextAction: { label: 'Kelola Maintenance Order', route: '/maintenanceorder' },
          fields: [
            { label: 'Equipment ID', value: eq.equipment_id, mono: true },
            { label: 'Lokasi Instalasi', value: eq.location },
            { label: 'Teknisi Penanggung Jawab', value: eq.technician },
            { label: 'Jenis Perawatan Terakhir', value: eq.maint_type },
            { label: 'Jadwal Terdekat', value: eq.scheduled_date, mono: true },
            { label: 'Total Riwayat Tiket', value: `${eq.tickets} tiket`, mono: true },
          ],
        }))}
      />
    );
  }

  if (variant === 'servicenotification') {
    return (
      <FioriKanbanFloorplan
        title="Service Notification Board"
        subtitle="Papan alur tiket perawatan dari laporan baru (OPEN), pengerjaan teknisi (IN_PROGRESS), hingga selesai (CLOSED)."
        tcode="IW21"
        loading={loading}
        error={error}
        onRetry={() => void reload()}
        primaryLink={{ label: 'Eksekusi Tiket (IW31)', route: '/maintenanceorder' }}
        columns={[
          {
            key: 'open',
            title: 'Open (Laporan Baru)',
            items: tickets
              .filter((t) => t.status === 'OPEN')
              .map((t) => ({
                id: t.ticket_no,
                code: t.ticket_no,
                title: t.equipment_name,
                subtitle: `${t.location} | ${t.maint_type}`,
                amountLabel: t.technician,
                metaText: t.scheduled_date,
                status: t.status,
                actionRoute: '/maintenanceorder',
                actionLabel: 'Mulai Kerjakan',
              })),
          },
          {
            key: 'progress',
            title: 'In Progress',
            items: tickets
              .filter((t) => t.status === 'IN_PROGRESS')
              .map((t) => ({
                id: t.ticket_no,
                code: t.ticket_no,
                title: t.equipment_name,
                subtitle: `${t.location} | ${t.maint_type}`,
                amountLabel: t.technician,
                metaText: t.scheduled_date,
                status: t.status,
                actionRoute: '/serviceconfirmation',
                actionLabel: 'Konfirmasi Selesai',
              })),
          },
          {
            key: 'closed',
            title: 'Closed (Selesai)',
            items: tickets
              .filter((t) => t.status === 'CLOSED')
              .map((t) => ({
                id: t.ticket_no,
                code: t.ticket_no,
                title: t.equipment_name,
                subtitle: `${t.location} | ${t.maint_type}`,
                amountLabel: t.technician,
                metaText: t.scheduled_date,
                status: t.status,
              })),
          },
        ]}
      />
    );
  }

  const closedTickets = tickets.filter((t) => t.status === 'CLOSED');
  return (
    <FioriWorkbench
      title="Service Billing & Settlement (DP90)"
      subtitle="Daftar tiket pemeliharaan berstatus CLOSED yang siap dibebankan ke Cost Center operasional."
      tcode="DP90"
      activeRoute="/servicebilling"
      loading={loading}
      error={error}
      onRetry={() => void reload()}
      metrics={[
        { label: 'Tiket Siap Settlement', value: String(closedTickets.length), detail: 'Status CLOSED' },
        { label: 'Total Tiket PM', value: String(tickets.length), detail: 'Tabel pm_tickets' },
        { label: 'Preventive', value: String(tickets.filter((t) => t.maint_type.toUpperCase().includes('PREV')).length), detail: 'Jadwal berkala' },
        { label: 'Corrective', value: String(tickets.filter((t) => !t.maint_type.toUpperCase().includes('PREV')).length), detail: 'Perbaikan insidental' },
      ]}
      rows={closedTickets}
      rowKey={(r) => r.ticket_no}
      statusAccessor={(r) => r.status}
      columns={[
        { key: 'ticket_no', header: 'No. Tiket', mono: true, render: (r) => <span className="font-semibold">{r.ticket_no}</span> },
        { key: 'equipment_name', header: 'Equipment', render: (r) => `${r.equipment_id} - ${r.equipment_name}` },
        { key: 'location', header: 'Lokasi', render: (r) => r.location },
        { key: 'technician', header: 'Teknisi', render: (r) => r.technician },
        { key: 'scheduled_date', header: 'Tanggal', mono: true, render: (r) => r.scheduled_date },
        { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]}
    />
  );
};
