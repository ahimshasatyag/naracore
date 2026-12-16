import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { apiRequest } from '@/lib/api';
import type { Project } from '@/types/erp';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Label, Select } from '@/components/ui/form-controls';
import { haloToast } from '@/components/ui/halo-toast';
import { MorphButton, useMorphAction } from '@/components/ui/morph-button';
import type { BIScheduledReport } from './ListPage';

interface ScheduleReportFormProps {
  projects: Project[];
  onCreated: () => void;
}

export const ScheduleReportForm: React.FC<ScheduleReportFormProps> = ({ projects, onCreated }) => {
  const { token } = useAuth();
  const navigate = useNavigate();
  const submitMorph = useMorphAction();

  const [reportCode, setReportCode] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('PROJECT_COST');
  const [format, setFormat] = useState<'PDF' | 'XLSX' | 'CSV'>('PDF');
  const [frequency, setFrequency] = useState<'DAILY' | 'WEEKLY' | 'MONTHLY'>('WEEKLY');
  const [runTime, setRunTime] = useState('07:00 WIB');
  const [recipient, setRecipient] = useState('');

  // Prompts
  const [companyCode, setCompanyCode] = useState('1000');
  const [fiscalYear, setFiscalYear] = useState('2026');
  const [projectCode, setProjectCode] = useState('ALL');
  const [period, setPeriod] = useState('Q4-2026');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      const created = await submitMorph.run(() =>
        apiRequest<BIScheduledReport>('/api/bi/reports', token, {
          method: 'POST',
          body: JSON.stringify({
            report_code: reportCode.trim().toUpperCase(),
            title: title.trim(),
            category,
            format,
            schedule: `${frequency} (${runTime})`,
            platform_source: 'Naracore Scheduler',
            owner: recipient.trim() || 'Executive Distribution List',
            status: 'SCHEDULED',
            prompts: { companyCode, fiscalYear, projectCode, period },
          }),
        })
      );
      if (created) {
        onCreated();
        haloToast.success(
          `Jadwal ${created.report_code} Aktif`,
          `Laporan ${created.format} dijadwalkan ${created.schedule} di Supabase.`
        );
        navigate('/businessintelligence');
      }
    } catch (err) {
      haloToast.error('Gagal Menyimpan Jadwal', err instanceof Error ? err.message : 'Terjadi kesalahan Supabase.');
    }
  };

  return (
    <Card className="rounded-2xl p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/businessintelligence"
            aria-label="Kembali ke Business Intelligence"
            className="w-9 h-9 rounded-xl border border-border bg-background hover:bg-muted text-foreground inline-flex items-center justify-center shrink-0 transition-colors"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
              <path d="m12 19-7-7 7-7" />
              <path d="M19 12H5" />
            </svg>
          </Link>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-semibold tracking-tight text-foreground m-0">
                Jadwalkan Laporan BI Otomatis
              </h1>
              <Badge variant="info">SCHEDULED</Badge>
            </div>
            <p className="text-xs text-[var(--ink-secondary)] m-0 mt-0.5">
              Atur distribusi berkala (harian, mingguan, bulanan) untuk laporan proyek, kapasitas SDM, dan risiko portofolio.
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => navigate('/businessintelligence/create?mode=external')}
        >
          Beralih ke Tambah Dokumen Eksternal
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        <div className="xl:col-span-8 space-y-8">
          <section className="space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-foreground m-0">Pengaturan Jadwal &amp; Distribusi</h2>
              <p className="text-xs text-muted-foreground m-0 mt-0.5">
                Tentukan nama paket laporan, frekuensi kirim otomatis, jam eksekusi, dan penerima.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="sch-code">Kode Jadwal</Label>
                <Input
                  id="sch-code"
                  value={reportCode}
                  onChange={(e) => setReportCode(e.target.value)}
                  placeholder="SCH-BI-001"
                  className="font-mono-num"
                />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="sch-title">Nama Paket Laporan Berkala</Label>
                <Input
                  id="sch-title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ringkasan Biaya Proyek & Komitmen PO Mingguan"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="sch-freq">Frekuensi Kirim</Label>
                <Select
                  id="sch-freq"
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value as 'DAILY' | 'WEEKLY' | 'MONTHLY')}
                >
                  <option value="DAILY">Harian</option>
                  <option value="WEEKLY">Mingguan (Setiap Senin)</option>
                  <option value="MONTHLY">Bulanan (Akhir Periode)</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="sch-time">Jam Eksekusi</Label>
                <Select id="sch-time" value={runTime} onChange={(e) => setRunTime(e.target.value)}>
                  <option value="07:00 WIB">07:00 WIB (Pagi)</option>
                  <option value="12:00 WIB">12:00 WIB (Siang)</option>
                  <option value="18:00 WIB">18:00 WIB (Tutup Hari)</option>
                  <option value="23:00 WIB">23:00 WIB (Batch Malam)</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="sch-fmt">Format Lampiran</Label>
                <Select
                  id="sch-fmt"
                  value={format}
                  onChange={(e) => setFormat(e.target.value as 'PDF' | 'XLSX' | 'CSV')}
                >
                  <option value="PDF">PDF Executive Summary</option>
                  <option value="XLSX">Excel Workbook (XLSX)</option>
                  <option value="CSV">CSV Data Mentah</option>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="sch-cat">Domain Data Laporan</Label>
                <Select id="sch-cat" value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="PROJECT_COST">Biaya, Anggaran &amp; Komitmen Proyek</option>
                  <option value="PROJECT_SCHEDULE">Progres &amp; Milestone Proyek</option>
                  <option value="RESOURCE_CAPACITY">Kapasitas &amp; Jam Kerja SDM (CATS/HCM)</option>
                  <option value="PORTFOLIO_RISK">Risiko &amp; Variansi Portofolio</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="sch-rec">Penerima Distribusi / Email Grup</Label>
                <Input
                  id="sch-rec"
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  placeholder="cfo-office@naracore.id / PMO Team"
                />
              </div>
            </div>
          </section>

          <section className="space-y-4 border-t border-border/60 pt-6">
            <div>
              <h2 className="text-sm font-semibold text-foreground m-0">Parameter Filter Otomatis (Prompts)</h2>
              <p className="text-xs text-muted-foreground m-0 mt-0.5">
                Cakupan data yang diekstrak setiap jadwal berjalan.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <Label htmlFor="sch-co">Company Code</Label>
                <Input id="sch-co" value={companyCode} onChange={(e) => setCompanyCode(e.target.value)} className="font-mono-num" />
              </div>
              <div>
                <Label htmlFor="sch-fy">Fiscal Year</Label>
                <Input id="sch-fy" value={fiscalYear} onChange={(e) => setFiscalYear(e.target.value)} className="font-mono-num" />
              </div>
              <div>
                <Label htmlFor="sch-proj">Proyek</Label>
                <Select id="sch-proj" value={projectCode} onChange={(e) => setProjectCode(e.target.value)}>
                  <option value="ALL">Semua Proyek</option>
                  {projects.map((p) => (
                    <option key={p.project_code} value={p.project_code}>
                      {p.project_code}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="sch-per">Periode</Label>
                <Input id="sch-per" value={period} onChange={(e) => setPeriod(e.target.value)} className="font-mono-num" />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-border/60 pt-5">
              <Button type="button" variant="outline" onClick={() => navigate('/businessintelligence')}>
                Batal
              </Button>
              <MorphButton
                type="submit"
                status={submitMorph.status}
                idleLabel="Aktifkan Jadwal Laporan"
                loadingLabel="Menjadwalkan..."
                successLabel="Jadwal Aktif"
              />
            </div>
          </section>
        </div>

        <aside className="xl:col-span-4 xl:sticky xl:top-24 rounded-xl bg-muted/45 border border-border/70 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-foreground truncate">
              {title || 'Ringkasan Jadwal BI'}
            </span>
            <Badge variant="info">{format}</Badge>
          </div>
          <dl className="space-y-3 text-xs m-0 border-t border-border/60 pt-4">
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Frekuensi</dt>
              <dd className="font-mono-num text-foreground m-0 text-right">
                {frequency} ({runTime})
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Penerima</dt>
              <dd className="text-foreground font-medium m-0 text-right truncate">
                {recipient || 'Executive Distribution List'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Prompts</dt>
              <dd className="font-mono-num text-foreground m-0 text-right">
                {companyCode} / {fiscalYear} / {projectCode} / {period}
              </dd>
            </div>
          </dl>
        </aside>
      </form>
    </Card>
  );
};
