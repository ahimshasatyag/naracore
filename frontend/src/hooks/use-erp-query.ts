import { useCallback, useEffect } from 'react';
import { useAuthStore, useErpCacheStore } from '@/stores';

export function useErpQuery<T>(endpoint: string, errorLabel: string) {
  const token = useAuthStore((s) => s.token);
  const entry = useErpCacheStore((s) => s.entries[endpoint]);
  const loading = useErpCacheStore((s) => s.loadingMap[endpoint] ?? !s.entries[endpoint]);
  const error = useErpCacheStore((s) => s.errorMap[endpoint] ?? null);
  const fetchEndpoint = useErpCacheStore((s) => s.fetchEndpoint);
  const setEndpointError = useErpCacheStore((s) => s.setEndpointError);
  const invalidate = useErpCacheStore((s) => s.invalidate);

  const reload = useCallback(async () => {
    await fetchEndpoint<T>(endpoint, token, errorLabel, true);
  }, [endpoint, errorLabel, fetchEndpoint, token]);

  const setError = useCallback(
    (msg: string | null) => {
      setEndpointError(endpoint, msg);
    },
    [endpoint, setEndpointError]
  );

  useEffect(() => {
    void fetchEndpoint<T>(endpoint, token, errorLabel, false);
  }, [endpoint, errorLabel, fetchEndpoint, token]);

  return {
    data: (entry?.data as T | undefined) ?? null,
    loading,
    error,
    setError,
    reload,
    invalidate,
  };
}
