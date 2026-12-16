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

interface ExternalDocumentFormProps {
  projects: Project[];
  onCreated: () => void;
}

export const ExternalDocumentForm: React.FC<ExternalDocumentFormProps> = ({ projects, onCreated }) => {
  const { token } = useAuth();
  const navigate = useNavigate();
  const submitMorph = useMorphAction();

  const [reportCode, setReportCode] = useState('');
  const [title, setTitle] = useState('');
  const [platformSource, setPlatformSource] = useState('SAP BusinessObjects BI');
  const [format, setFormat] = useState<'WEBI' | 'PDF' | 'XLSX' | 'CSV'>('WEBI');
  const [category, setCategory] = useState('PORTFOLIO_RISK');
  const [owner, setOwner] = useState('');

  // Prompts Eksternal BI Platform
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
            schedule: 'ON_DEMAND',
            platform_source: platformSource,
            owner: owner.trim() || 'BI Platform Connector',
            status: 'PUBLISHED',
            prompts: { companyCode, fiscalYear, projectCode, period },
          }),
        })
      );
      if (created) {
        onCreated();
        haloToast.success(
          `Dokumen ${created.report_code} Terhubung`,
          `Dokumen ${created.format} dari ${created.platform_source} tersimpan di Supabase.`
        );
        navigate('/businessintelligence');
      }
    } catch (err) {
      haloToast.error('Gagal Menambah Dokumen BI', err instanceof Error ? err.message : 'Terjadi kesalahan Supabase.');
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
                Tambah Dokumen Laporan Eksternal (BI Platform)
              </h1>
              <Badge variant="secondary">{format}</Badge>
            </div>
            <p className="text-xs text-[var(--ink-secondary)] m-0 mt-0.5">
              Daftarkan file Web Intelligence (WEBI), SAP BusinessObjects, atau dokumen analitik eksternal beserta parameter prompts.
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => navigate('/businessintelligence/create?mode=schedule')}
        >
          Beralih ke Jadwalkan Laporan BI
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        <div className="xl:col-span-8 space-y-8">
          <section className="space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-foreground m-0">Koneksi Dokumen BI Platform</h2>
              <p className="text-xs text-muted-foreground m-0 mt-0.5">
                Pilih platform BI sumber, tipe file eksternal, dan identitas dokumen.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="ext-platform">Platform BI Eksternal</Label>
                <Select id="ext-platform" value={platformSource} onChange={(e) => setPlatformSource(e.target.value)}>
                  <option value="SAP BusinessObjects BI">SAP BusinessObjects BI</option>
                  <option value="SAP Web Intelligence (WEBI)">SAP Web Intelligence (WEBI)</option>
                  <option value="SAP Analytics Cloud (SAC)">SAP Analytics Cloud (SAC)</option>
                  <option value="SAP BW/4HANA Query">SAP BW/4HANA Query</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="ext-fmt">Tipe Dokumen</Label>
                <Select
                  id="ext-fmt"
                  value={format}
                  onChange={(e) => setFormat(e.target.value as 'WEBI' | 'PDF' | 'XLSX' | 'CSV')}
                >
                  <option value="WEBI">SAP Web Intelligence (WEBI)</option>
                  <option value="PDF">PDF Published Report</option>
                  <option value="XLSX">Excel Analysis (XLSX)</option>
                  <option value="CSV">CSV Export Dataset</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="ext-code">ID / CUID Dokumen</Label>
                <Input
                  id="ext-code"
                  value={reportCode}
                  onChange={(e) => setReportCode(e.target.value)}
                  placeholder="WEBI-DOC-001"
                  className="font-mono-num"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <Label htmlFor="ext-title">Judul Dokumen Eksternal</Label>
                <Input
                  id="ext-title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="WebI - Analisis Variansi Portofolio & WBS Korporasi"
                />
              </div>
              <div>
                <Label htmlFor="ext-owner">Pemilik Dokumen</Label>
                <Input
                  id="ext-owner"
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                  placeholder="BI Administrator"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="ext-cat">Kategori Portofolio</Label>
              <Select id="ext-cat" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="PORTFOLIO_RISK">Risiko &amp; Variansi Portofolio</option>
                <option value="PROJECT_COST">Biaya, Anggaran &amp; Komitmen</option>
                <option value="PROJECT_SCHEDULE">Progres &amp; Jadwal Proyek</option>
                <option value="RESOURCE_CAPACITY">Kapasitas &amp; Jam Kerja SDM</option>
              </Select>
            </div>
          </section>

          <section className="space-y-4 border-t border-border/60 pt-6">
            <div>
              <h2 className="text-sm font-semibold text-foreground m-0">Binding Parameter Prompts (On-Demand)</h2>
              <p className="text-xs text-muted-foreground m-0 mt-0.5">
                Parameter bawaan yang dikirim ke dokumen eksternal saat dibuka atau diunduh.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <Label htmlFor="ext-co">Company Code</Label>
                <Input id="ext-co" value={companyCode} onChange={(e) => setCompanyCode(e.target.value)} className="font-mono-num" />
              </div>
              <div>
                <Label htmlFor="ext-fy">Fiscal Year</Label>
                <Input id="ext-fy" value={fiscalYear} onChange={(e) => setFiscalYear(e.target.value)} className="font-mono-num" />
              </div>
              <div>
                <Label htmlFor="ext-proj">Proyek</Label>
                <Select id="ext-proj" value={projectCode} onChange={(e) => setProjectCode(e.target.value)}>
                  <option value="ALL">Semua Proyek</option>
                  {projects.map((p) => (
                    <option key={p.project_code} value={p.project_code}>
                      {p.project_code}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="ext-per">Periode</Label>
                <Input id="ext-per" value={period} onChange={(e) => setPeriod(e.target.value)} className="font-mono-num" />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-border/60 pt-5">
              <Button type="button" variant="outline" onClick={() => navigate('/businessintelligence')}>
                Batal
              </Button>
              <MorphButton
                type="submit"
                status={submitMorph.status}
                idleLabel="Daftarkan Dokumen Eksternal"
                loadingLabel="Menghubungkan..."
                successLabel="Dokumen Terdaftar"
              />
            </div>
          </section>
        </div>

        <aside className="xl:col-span-4 xl:sticky xl:top-24 rounded-xl bg-muted/45 border border-border/70 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-foreground truncate">
              {title || 'Ringkasan Dokumen BI'}
            </span>
            <Badge variant="secondary">{format}</Badge>
          </div>
          <dl className="space-y-3 text-xs m-0 border-t border-border/60 pt-4">
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">BI Platform</dt>
              <dd className="text-foreground font-medium m-0 text-right">{platformSource}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Mode Akses</dt>
              <dd className="font-mono-num text-foreground m-0 text-right">ON_DEMAND (PUBLISHED)</dd>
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
