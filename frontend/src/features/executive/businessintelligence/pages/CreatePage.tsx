import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { useErpQuery } from '@/hooks/use-erp-query';
import type { Project } from '@/types/erp';
import { ScheduleReportForm } from './ScheduleReportForm';
import { ExternalDocumentForm } from './ExternalDocumentForm';

export const CreatePage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const isExternal = searchParams.get('mode')?.toLowerCase() === 'external';

  const psQuery = useErpQuery<{ projects: Project[] }>('/api/ps', 'Gagal memuat daftar proyek');
  const projects = psQuery.data?.projects || [];

  const handleCreated = () => {
    psQuery.invalidate(['/api/bi/reports']);
  };

  if (isExternal) {
    return <ExternalDocumentForm projects={projects} onCreated={handleCreated} />;
  }

  return <ScheduleReportForm projects={projects} onCreated={handleCreated} />;
};

export default CreatePage;
