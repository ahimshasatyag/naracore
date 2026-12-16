import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { useErpQuery } from '@/hooks/use-erp-query';
import type { DashboardSummary } from '@/types/erp';
import { ErrorState, LoadingSkeleton } from '@/components/UiStates';
import type { KpiWorkspaceResponse } from '../stores/kpiStore';
import { CreateKpiForm } from './CreateKpiForm';
import { CreateReportForm } from './CreateReportForm';

export const CreatePage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const isReport = searchParams.get('kind')?.toUpperCase() === 'REPORT';
  const initialGroupId = searchParams.get('group') || '';

  const kpiQuery = useErpQuery<KpiWorkspaceResponse>('/api/kpi', 'Gagal memuat grup KPI dari Supabase');
  const summaryQuery = useErpQuery<DashboardSummary>('/api/dashboard', 'Gagal memuat nilai aktual KPI');

  if (kpiQuery.loading && !kpiQuery.data) {
    return <LoadingSkeleton rows={4} />;
  }

  if (!kpiQuery.loading && kpiQuery.error && !kpiQuery.data) {
    return (
      <ErrorState
        title="Gagal Memuat Grup KPI dari Supabase"
        message={kpiQuery.error}
        onRetry={() => void kpiQuery.reload()}
      />
    );
  }

  const groups = kpiQuery.data?.groups || [];
  const handleCreated = () => {
    kpiQuery.invalidate(['/api/kpi']);
  };

  if (isReport) {
    return (
      <CreateReportForm
        groups={groups}
        initialGroupId={initialGroupId}
        onCreated={handleCreated}
      />
    );
  }

  return (
    <CreateKpiForm
      groups={groups}
      initialGroupId={initialGroupId}
      summary={summaryQuery.data}
      onCreated={handleCreated}
    />
  );
};

export default CreatePage;
