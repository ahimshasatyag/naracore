import React, { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import type { ViewMode } from '@/types/crud.types';
import { useErpStore } from '@/store/useErpStore';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { haloToast } from '@/components/ui/halo-toast';
import { Input, Label } from '@/components/ui/form-controls';
import { MorphButton, useMorphAction } from '@/components/ui/morph-button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatusBadge } from '@/components/UiStates';
import type { MasterDetailItem } from '@/components/fiori/floorplans/FioriMasterDetailFloorplan';

export interface CrudFieldDef {
  name: string;
  label: string;
  defaultValue: string;
  type?: 'text' | 'number' | 'date';
  mono?: boolean;
}

export const FioriCreatePageTemplate: React.FC<{
  title: string;
  subtitle: string;
  backRoute: string;
  tcode: string;
  fields: CrudFieldDef[];
  submitLabel?: string;
}> = ({ title, subtitle, backRoute, tcode, fields, submitLabel = 'Simpan Dokumen' }) => {
  const companyCode = useErpStore((s) => s.companyCode);
  const fiscalYear = useErpStore((s) => s.fiscalYear);
  const navigate = useNavigate();

  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map((f) => [f.name, f.defaultValue]))
  );
  const [savedDoc, setSavedDoc] = useState<string | null>(null);
  const morph = useMorphAction();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const docId = await morph.run(() => `${tcode}-${fiscalYear}-${String(Date.now()).slice(-4)}`);
      if (docId) {
        setSavedDoc(docId);
        haloToast.success('Dokumen Berhasil Dibuat', `${title} (${docId}) telah tersimpan.`);
      }
    } catch (err) {
      haloToast.error('Gagal Menyimpan', err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan dokumen.');
    }
  };

  return (
    <div className="space-y-4">
      <Card className="rounded-2xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to={backRoute}
              aria-label="Kembali ke daftar"
              title="Kembali"
              className="w-9 h-9 rounded-xl border border-border bg-background hover:bg-muted text-foreground inline-flex items-center justify-center shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-primary"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
                <path d="m12 19-7-7 7-7" />
                <path d="M19 12H5" />
              </svg>
            </Link>
            <div className="min-w-0 space-y-0.5">
              <h1 className="text-lg font-semibold tracking-tight text-foreground m-0">{title}</h1>
              <p className="text-xs text-[var(--ink-secondary)] m-0">{subtitle}</p>
            </div>
          </div>
          <div className="font-mono-num text-xs text-muted-foreground">
            CoCd {companyCode} | FY {fiscalYear}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {fields.map((f) => (
              <div key={f.name}>
                <Label htmlFor={`field-${f.name}`}>{f.label}</Label>
                <Input
                  id={`field-${f.name}`}
                  type={f.type || 'text'}
                  value={values[f.name] ?? ''}
                  onChange={(e) => setValues((prev) => ({ ...prev, [f.name]: e.target.value }))}
                  required
                  className={f.mono ? 'font-mono-num' : undefined}
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Button type="button" variant="outline" onClick={() => navigate(backRoute)}>
              Batal
            </Button>
            <MorphButton
              type="submit"
              status={morph.status}
              idleLabel={submitLabel}
              loadingLabel="Memproses..."
              successLabel="Tersimpan"
              errorLabel="Gagal"
            />
          </div>
        </form>
      </Card>
    </div>
  );
};

export const FioriDetailEditTemplate: React.FC<{
  moduleTitle: string;
  backRoute: string;
  tcode: string;
  fields: CrudFieldDef[];
  status?: string;
}> = ({ moduleTitle, backRoute, tcode, fields, status = 'ACTIVE' }) => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const passedItem = (location.state as { item?: MasterDetailItem } | null)?.item;

  const effectiveFields: CrudFieldDef[] = passedItem
    ? passedItem.fields.map((f, idx) => ({
        name: `field-${idx}`,
        label: f.label,
        defaultValue: f.value,
        mono: f.mono,
      }))
    : fields;

  const docNo = passedItem?.code || id || `${tcode}-2026-0001`;
  const effectiveTitle = passedItem?.title || `${moduleTitle} (${docNo})`;
  const effectiveSubtitle = passedItem?.subtitle || `Object Page SAP Fiori (${tcode})`;
  const effectiveStatus = passedItem?.status || status;

  const [mode, setMode] = useState<ViewMode>('view');
  const [notice, setNotice] = useState<string | null>(null);
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(effectiveFields.map((f) => [f.name, f.defaultValue]))
  );
  const saveMorph = useMorphAction();

  const handleSaveDetail = async () => {
    try {
      await saveMorph.run(() => true);
      setMode('view');
      setNotice(`Perubahan pada dokumen ${docNo} berhasil disimpan.`);
      haloToast.success('Perubahan Disimpan', `Dokumen ${docNo} berhasil diperbarui.`);
    } catch (err) {
      haloToast.error('Gagal Memperbarui', err instanceof Error ? err.message : 'Terjadi kesalahan.');
    }
  };

  return (
    <div className="space-y-4">
      <Card className="rounded-2xl overflow-hidden p-5 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to={backRoute}
              aria-label="Kembali ke daftar"
              title="Kembali"
              className="w-9 h-9 rounded-xl border border-border bg-background hover:bg-muted text-foreground inline-flex items-center justify-center shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-primary"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.85}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-4 h-4"
                aria-hidden="true"
              >
                <path d="m12 19-7-7 7-7" />
                <path d="M19 12H5" />
              </svg>
            </Link>
            <div className="min-w-0 space-y-0.5">
              <h1 className="text-lg font-semibold tracking-tight text-foreground m-0 truncate">
                {effectiveTitle}
              </h1>
              <p className="text-xs text-[var(--ink-secondary)] m-0 truncate">{effectiveSubtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {passedItem?.nextAction && (
              <Link
                to={passedItem.nextAction.route}
                className="inline-flex items-center min-h-[34px] px-3.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold no-underline hover:bg-[var(--accent-hover)]"
              >
                {passedItem.nextAction.label}
              </Link>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setNotice(null);
                setMode((m) => (m === 'view' ? 'edit' : 'view'));
              }}
            >
              {mode === 'view' ? 'Mode Ubah' : 'Batal Ubah'}
            </Button>
            {mode === 'edit' && (
              <MorphButton
                size="sm"
                status={saveMorph.status}
                idleLabel="Simpan Perubahan"
                loadingLabel="Menyimpan..."
                successLabel="Tersimpan"
                onClick={() => void handleSaveDetail()}
              />
            )}
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-sm font-semibold text-foreground m-0">Informasi Umum Dokumen</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {effectiveFields.map((f) => (
              <div key={f.name}>
                <Label htmlFor={`detail-${f.name}`}>{f.label}</Label>
                {mode === 'edit' ? (
                  <Input
                    id={`detail-${f.name}`}
                    type={f.type || 'text'}
                    value={values[f.name] ?? ''}
                    onChange={(e) => setValues((prev) => ({ ...prev, [f.name]: e.target.value }))}
                    className={f.mono ? 'font-mono-num' : undefined}
                  />
                ) : (
                  <div
                    className={`px-3 py-2 rounded-lg bg-muted/60 border border-border/70 text-sm font-medium text-foreground ${
                      f.mono ? 'font-mono-num' : ''
                    }`}
                  >
                    {values[f.name] || '-'}
                  </div>
                )}
              </div>
            ))}
          </div>
          {passedItem?.notes && (
            <div className="p-3.5 rounded-xl border border-border bg-muted/40 text-xs text-[var(--ink-secondary)]">
              {passedItem.notes}
            </div>
          )}
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-foreground m-0">Riwayat Persetujuan</h2>
          <div className="rounded-xl border border-border overflow-hidden">
            <Table paginate={false}>
              <TableHeader>
                <tr>
                  <TableHead>Level</TableHead>
                  <TableHead>Peran</TableHead>
                  <TableHead>Penyetuju / Catatan</TableHead>
                  <TableHead>Status</TableHead>
                </tr>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="font-mono-num font-semibold whitespace-nowrap">Level 1</TableCell>
                  <TableCell className="font-medium">Creator / Operator</TableCell>
                  <TableCell className="text-muted-foreground">Sistem Naracore ERP</TableCell>
                  <TableCell><StatusBadge status="APPROVED" /></TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-mono-num font-semibold whitespace-nowrap">Level 2</TableCell>
                  <TableCell className="font-medium">Department Head</TableCell>
                  <TableCell className="text-muted-foreground">Menunggu review jika &gt;= Rp 50 Jt</TableCell>
                  <TableCell><StatusBadge status={effectiveStatus} /></TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </div>
      </Card>
    </div>
  );
};
