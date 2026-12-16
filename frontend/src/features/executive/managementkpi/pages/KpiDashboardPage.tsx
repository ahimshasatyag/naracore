import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '@/context/AuthContext';
import { useErpQuery } from '@/hooks/use-erp-query';
import { apiRequest } from '@/lib/api';
import type { DashboardSummary } from '@/types/erp';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input, Label, Select } from '@/components/ui/form-controls';
import { haloToast } from '@/components/ui/halo-toast';
import { MorphButton, useMorphAction } from '@/components/ui/morph-button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';
import {
  evaluateKpiHealth,
  formatKpiMetric,
  resolveLiveMeasureValue,
  type KpiGroup,
  type KpiItem,
  type KpiKind,
  type KpiStatus,
  type KpiWorkspaceResponse,
} from '../stores/kpiStore';

const HEALTH_STYLE: Record<'GREEN' | 'YELLOW' | 'RED', { dot: string; label: string; text: string }> = {
  GREEN: { dot: 'bg-[var(--status-success-fg)]', label: 'Sesuai Target', text: 'text-[var(--status-success-fg)]' },
  YELLOW: { dot: 'bg-[var(--status-warn-fg)]', label: 'Toleransi', text: 'text-[var(--status-warn-fg)]' },
  RED: { dot: 'bg-[var(--status-danger-fg)]', label: 'Deviasi Kritis', text: 'text-[var(--status-danger-fg)]' },
};

export const KpiDashboardPage: React.FC = () => {
  const { token } = useAuth();
  const navigate = useNavigate();

  const kpiQuery = useErpQuery<KpiWorkspaceResponse>(
    '/api/kpi',
    'Gagal memuat data Management KPI dari Supabase'
  );
  const summaryQuery = useErpQuery<DashboardSummary>(
    '/api/dashboard',
    'Gagal memuat nilai aktual KPI'
  );

  const groups = kpiQuery.data?.groups || [];
  const kpis = kpiQuery.data?.kpis || [];
  const summary = summaryQuery.data;

  const [selectedGroupId, setSelectedGroupId] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<'ALL' | KpiKind>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | KpiStatus>('ALL');
  const [pageSize, setPageSize] = useState(10);

  // Create Group Modal state
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupCode, setGroupCode] = useState('');
  const [groupUnit, setGroupUnit] = useState('Finance & Controlling (FI/CO)');
  const [groupOwner, setGroupOwner] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const groupMorph = useMorphAction();

  useEffect(() => {
    if (!groupModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setGroupModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [groupModalOpen]);

  const groupMap = useMemo(() => {
    const map = new Map<string, string>();
    groups.forEach((g) => map.set(g.id, g.name));
    return map;
  }, [groups]);

  const groupCounts = useMemo(() => {
    const counts = new Map<string, number>();
    kpis.forEach((k) => counts.set(k.group_id, (counts.get(k.group_id) || 0) + 1));
    return counts;
  }, [kpis]);

  const filteredKpis = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return kpis.filter((item) => {
      if (selectedGroupId !== 'ALL' && item.group_id !== selectedGroupId) return false;
      if (kindFilter !== 'ALL' && item.kind !== kindFilter) return false;
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (!q) return true;
      const gName = (groupMap.get(item.group_id) || '').toLowerCase();
      return (
        item.code.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.owner.toLowerCase().includes(q) ||
        item.source_name.toLowerCase().includes(q) ||
        gName.includes(q)
      );
    });
  }, [kpis, selectedGroupId, kindFilter, statusFilter, searchQuery, groupMap]);

  const activeGroupParam = selectedGroupId !== 'ALL' ? `&group=${encodeURIComponent(selectedGroupId)}` : '';

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    try {
      const created = await groupMorph.run(() =>
        apiRequest<KpiGroup>('/api/kpi/groups', token, {
          method: 'POST',
          body: JSON.stringify({
            name: groupName.trim(),
            code: (groupCode.trim() || `GRP-${groups.length + 1}`).toUpperCase(),
            business_unit: groupUnit,
            owner: groupOwner.trim() || 'Executive Owner',
            status: 'ACTIVE',
            description: groupDesc.trim(),
          }),
        })
      );
      if (created) {
        kpiQuery.invalidate(['/api/kpi']);
        await kpiQuery.reload();
        haloToast.success(`Grup ${created.code} Disimpan ke Supabase`, `KPI baru kini dapat dikaitkan ke "${created.name}".`);
        setSelectedGroupId(created.id);
        setGroupName('');
        setGroupCode('');
        setGroupOwner('');
        setGroupDesc('');
        setGroupModalOpen(false);
      }
    } catch (err) {
      haloToast.error('Gagal Menyimpan Grup', err instanceof Error ? err.message : 'Terjadi kesalahan Supabase.');
    }
  };

  const handleDuplicate = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    try {
      const copy = await apiRequest<KpiItem>(`/api/kpi/definitions/${encodeURIComponent(id)}/duplicate`, token, {
        method: 'POST',
      });
      kpiQuery.invalidate(['/api/kpi']);
      await kpiQuery.reload();
      haloToast.success('Salinan KPI Disimpan', `${copy.code} tersimpan di Supabase sebagai DRAFT.`);
    } catch (err) {
      haloToast.error('Gagal Menyalin KPI', err instanceof Error ? err.message : 'Terjadi kesalahan.');
    }
  };

  const handleTransport = async (e: React.MouseEvent, id: string, code: string) => {
    e.stopPropagation();
    try {
      await apiRequest<KpiItem>(`/api/kpi/definitions/${encodeURIComponent(id)}/transport`, token, {
        method: 'POST',
      });
      kpiQuery.invalidate(['/api/kpi']);
      await kpiQuery.reload();
      haloToast.info(`Transport ${code} Selesai`, 'Status diperbarui ke TRANSPORTED di database Supabase.');
    } catch (err) {
      haloToast.error('Gagal Transport KPI', err instanceof Error ? err.message : 'Terjadi kesalahan.');
    }
  };

  return (
    <>
      <Card className="rounded-2xl p-6 space-y-5">
        {/* Header + Primary Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground m-0">
              Management KPI &amp; Reports
            </h1>
            <p className="text-xs text-[var(--ink-secondary)] m-0 mt-0.5">
              Kelola grup indikator, definisi sumber data, ambang batas evaluasi, dan publikasi Launchpad Tile.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Button type="button" variant="outline" size="sm" onClick={() => setGroupModalOpen(true)}>
              + Create Group
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={groups.length === 0}
              onClick={() => navigate(`/managementkpi/create?kind=REPORT${activeGroupParam}`)}
            >
              + Create Report
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={groups.length === 0}
              onClick={() => navigate(`/managementkpi/create?kind=KPI${activeGroupParam}`)}
            >
              + Create KPI
            </Button>
          </div>
        </div>

        {kpiQuery.loading && !kpiQuery.data && <LoadingSkeleton rows={5} />}
        {!kpiQuery.loading && kpiQuery.error && !kpiQuery.data && (
          <ErrorState
            title="Gagal Memuat Data Management KPI dari Supabase"
            message={kpiQuery.error}
            onRetry={() => void kpiQuery.reload()}
          />
        )}

        {(!kpiQuery.loading || kpiQuery.data) && !kpiQuery.error && (
          <>
            {/* Segmented Group Selector */}
            <div className="overflow-x-auto pb-0.5">
              <div
                role="tablist"
                aria-label="Grup KPI dan Unit Bisnis"
                className="inline-flex items-center gap-1 rounded-xl bg-muted/60 border border-border/80 p-1 min-w-max"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedGroupId === 'ALL'}
                  onClick={() => setSelectedGroupId('ALL')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    selectedGroupId === 'ALL'
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'bg-transparent text-muted-foreground hover:text-foreground hover:bg-background/70'
                  }`}
                >
                  Semua Grup ({kpis.length})
                </button>
                {groups.map((grp) => {
                  const active = selectedGroupId === grp.id;
                  const count = groupCounts.get(grp.id) || 0;
                  return (
                    <button
                      key={grp.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedGroupId(grp.id)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer inline-flex items-center gap-2 ${
                        active
                          ? 'bg-primary text-primary-foreground shadow-xs'
                          : 'bg-transparent text-muted-foreground hover:text-foreground hover:bg-background/70'
                      }`}
                    >
                      <span>{grp.name}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-md font-mono-num text-[11px] ${
                          active
                            ? 'bg-primary-foreground/20 text-primary-foreground'
                            : 'bg-background text-muted-foreground'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Search & Filter Bar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-1 min-w-0 flex-wrap">
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari kode, judul KPI/Report, pemilik, atau CDS View..."
                  className="max-w-xs"
                />
                <Select
                  aria-label="Filter Tipe"
                  value={kindFilter}
                  onChange={(e) => setKindFilter(e.target.value as 'ALL' | KpiKind)}
                  className="w-36"
                >
                  <option value="ALL">Semua Tipe</option>
                  <option value="KPI">KPI</option>
                  <option value="REPORT">Report</option>
                </Select>
                <Select
                  aria-label="Filter Status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'ALL' | KpiStatus)}
                  className="w-40"
                >
                  <option value="ALL">Semua Status</option>
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="DRAFT">DRAFT</option>
                  <option value="TRANSPORTED">TRANSPORTED</option>
                </Select>
              </div>

              <div className="flex items-center gap-2 text-xs text-muted-foreground shrink-0">
                <span>Showing</span>
                <Select
                  aria-label="Jumlah baris"
                  value={String(pageSize)}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="w-20"
                >
                  <option value="5">5</option>
                  <option value="10">10</option>
                  <option value="20">20</option>
                </Select>
              </div>
            </div>

            {/* KPIs & Reports Table (compact 6-column layout, zero horizontal clipping) */}
            <div className="rounded-xl border border-border overflow-hidden">
              {groups.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    title="Belum ada Grup KPI di database Supabase"
                    description="Buat Grup KPI pertama Anda terlebih dahulu agar indikator KPI dan laporan analitik dapat dikelompokkan per unit bisnis."
                    action={
                      <Button type="button" size="sm" onClick={() => setGroupModalOpen(true)}>
                        + Create Group Pertama
                      </Button>
                    }
                  />
                </div>
              ) : filteredKpis.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    title="Belum ada KPI atau Report tercatat"
                    description={
                      searchQuery || kindFilter !== 'ALL' || statusFilter !== 'ALL'
                        ? 'Ubah kata kunci pencarian atau reset filter untuk melihat indikator lainnya.'
                        : 'Grup ini belum memiliki indikator di Supabase. Klik Create KPI untuk menambahkan definisi pertama.'
                    }
                    action={
                      <div className="flex items-center gap-2 justify-center">
                        {(searchQuery || kindFilter !== 'ALL' || statusFilter !== 'ALL') && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSearchQuery('');
                              setKindFilter('ALL');
                              setStatusFilter('ALL');
                            }}
                          >
                            Reset Filter
                          </Button>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => navigate(`/managementkpi/create?kind=KPI${activeGroupParam}`)}
                        >
                          + Create KPI
                        </Button>
                      </div>
                    }
                  />
                </div>
              ) : (
                <Table pageSize={pageSize}>
                  <TableHeader>
                    <tr>
                      <TableHead>Indikator &amp; Tipe</TableHead>
                      <TableHead>Grup &amp; Pemilik</TableHead>
                      <TableHead>Data Source</TableHead>
                      <TableHead className="text-right">Aktual vs Target</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </tr>
                  </TableHeader>
                  <TableBody>
                    {filteredKpis.map((item) => {
                      const actual = resolveLiveMeasureValue(summary, item.measure_binding);
                      const health = evaluateKpiHealth(actual, item);
                      const hStyle = HEALTH_STYLE[health];

                      return (
                        <TableRow
                          key={item.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => navigate(`/managementkpi/${encodeURIComponent(item.id)}`)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              navigate(`/managementkpi/${encodeURIComponent(item.id)}`);
                            }
                          }}
                          className="cursor-pointer"
                        >
                          <TableCell>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono-num text-xs font-semibold text-primary whitespace-nowrap">
                                {item.code}
                              </span>
                              <Badge variant={item.kind === 'KPI' ? 'info' : 'secondary'}>{item.kind}</Badge>
                            </div>
                            <div className="font-medium text-foreground mt-0.5">{item.title}</div>
                          </TableCell>
                          <TableCell>
                            <div className="text-xs font-medium text-foreground">
                              {groupMap.get(item.group_id) || 'Unassigned'}
                            </div>
                            <div className="text-xs text-muted-foreground">{item.owner}</div>
                          </TableCell>
                          <TableCell>
                            <div className="font-mono-num text-xs text-foreground truncate max-w-[200px]">
                              {item.source_name}
                            </div>
                            <div className="text-xs text-muted-foreground whitespace-nowrap">
                              {item.source_type.replace('_', ' ')} &middot; {item.tile_type}
                            </div>
                          </TableCell>
                          <TableCell className="text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5 font-mono-num text-sm font-semibold text-foreground">
                              <span className={`w-2 h-2 rounded-full shrink-0 ${hStyle.dot}`} aria-hidden="true" />
                              <span>{formatKpiMetric(actual, item)}</span>
                            </div>
                            <div className={`text-xs font-mono-num ${hStyle.text}`}>
                              Target: {formatKpiMetric(item.target_value, item)}
                            </div>
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            <StatusBadge status={item.status} />
                          </TableCell>
                          <TableCell className="text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={(e) => void handleDuplicate(e, item.id)}
                              >
                                Salin
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={(e) => void handleTransport(e, item.id, item.code)}
                              >
                                Transport
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </div>
          </>
        )}
      </Card>

      {/* Create Group Modal */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {groupModalOpen && (
              <div
                className="fixed inset-0 z-[120] flex items-center justify-center p-4"
                role="dialog"
                aria-modal="true"
                aria-labelledby="create-kpi-group-title"
              >
                <motion.button
                  type="button"
                  aria-label="Tutup modal grup KPI"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.16 }}
                  onClick={() => setGroupModalOpen(false)}
                  className="fixed inset-0 bg-black/55 backdrop-blur-[2px] border-0 cursor-pointer"
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 6 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="relative z-10 w-full max-w-md rounded-2xl border border-border bg-card text-card-foreground shadow-2xl p-6 space-y-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 id="create-kpi-group-title" className="text-base font-semibold text-foreground m-0">
                        Buat Grup KPI Baru
                      </h2>
                      <p className="text-xs text-muted-foreground m-0 mt-0.5">
                        Disimpan langsung ke tabel public.exec_kpi_groups di Supabase.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setGroupModalOpen(false)}
                      aria-label="Tutup"
                      className="w-8 h-8 rounded-lg border border-border bg-muted/60 hover:bg-muted text-foreground inline-flex items-center justify-center cursor-pointer"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
                        <path d="M18 6 6 18" />
                        <path d="m6 6 12 12" />
                      </svg>
                    </button>
                  </div>

                  <form onSubmit={handleCreateGroup} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <Label htmlFor="grp-name">Nama Grup</Label>
                        <Input
                          id="grp-name"
                          required
                          value={groupName}
                          onChange={(e) => setGroupName(e.target.value)}
                          placeholder="Nama grup KPI"
                        />
                      </div>
                      <div>
                        <Label htmlFor="grp-code">Kode Grup</Label>
                        <Input
                          id="grp-code"
                          value={groupCode}
                          onChange={(e) => setGroupCode(e.target.value)}
                          placeholder="GRP-FIN"
                          className="font-mono-num"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <Label htmlFor="grp-unit">Unit Bisnis / Domain</Label>
                        <Select id="grp-unit" value={groupUnit} onChange={(e) => setGroupUnit(e.target.value)}>
                          <option value="Finance & Controlling (FI/CO)">Finance &amp; Controlling (FI/CO)</option>
                          <option value="Warehouse & Materials (MM/WM)">Warehouse &amp; Materials (MM/WM)</option>
                          <option value="Sales & Distribution (SD)">Sales &amp; Distribution (SD)</option>
                          <option value="Production & Quality (PP/QM)">Production &amp; Quality (PP/QM)</option>
                          <option value="Human Capital (HCM)">Human Capital (HCM)</option>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="grp-owner">Pemilik / Konteks</Label>
                        <Input
                          id="grp-owner"
                          value={groupOwner}
                          onChange={(e) => setGroupOwner(e.target.value)}
                          placeholder="Nama PIC atau Divisi"
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="grp-desc">Deskripsi</Label>
                      <Input
                        id="grp-desc"
                        value={groupDesc}
                        onChange={(e) => setGroupDesc(e.target.value)}
                        placeholder="Ringkasan cakupan indikator dalam grup ini"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <Button type="button" variant="outline" onClick={() => setGroupModalOpen(false)}>
                        Batal
                      </Button>
                      <MorphButton
                        type="submit"
                        status={groupMorph.status}
                        idleLabel="Simpan Grup"
                        loadingLabel="Menyimpan..."
                        successLabel="Grup Tersimpan"
                      />
                    </div>
                  </form>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
};

export default KpiDashboardPage;
