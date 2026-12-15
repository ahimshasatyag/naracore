import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAuthStore, useUIStore } from '@/stores';
import { AppShell } from '@/components/AppShell';
import { HaloToaster } from '@/components/ui/halo-toast';
import { ErrorState, LoadingSkeleton } from '@/components/UiStates';
import { ModuleRegistry } from '@/routes/ModuleRegistry';
import { ProtectedRoute } from '@/routes/ProtectedRoute';

const LoginPage = lazy(() => import('@/features/auth/LoginPage'));

const WorkspaceRoutes: React.FC = () => {
  const loading = useAuthStore((s) => s.loading);
  const error = useAuthStore((s) => s.error);
  const user = useAuthStore((s) => s.user);
  const bootstrap = useAuthStore((s) => s.bootstrap);
  const theme = useUIStore((s) => s.theme);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  if (loading && !user) {
    return (
      <div className="min-h-screen p-8 max-w-4xl mx-auto">
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  if (error && !user) {
    return (
      <div className="min-h-screen p-8 max-w-2xl mx-auto flex items-center">
        <div className="w-full space-y-3">
          <h1 className="text-lg font-semibold m-0">Naracore ERP</h1>
          <ErrorState
            message={`${error}. Pastikan server backend Golang Fiber berjalan pada http://localhost:8080.`}
            onRetry={() => window.location.reload()}
          />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <Suspense fallback={<LoadingSkeleton rows={4} />}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Suspense>
    );
  }

  return (
    <AppShell>
      <ProtectedRoute>
        <Suspense fallback={<LoadingSkeleton rows={5} />}>
          <Routes>
            <Route path="/login" element={<Navigate to="/fiorilaunchpad" replace />} />
            <Route path="/" element={<Navigate to="/fiorilaunchpad" replace />} />
            <Route path="*" element={<ModuleRegistry />} />
          </Routes>
        </Suspense>
      </ProtectedRoute>
    </AppShell>
  );
};

export const App: React.FC = () => (
  <BrowserRouter>
    <WorkspaceRoutes />
    <HaloToaster />
  </BrowserRouter>
);

export default App;
