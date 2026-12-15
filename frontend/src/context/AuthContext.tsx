import { useAuthStore } from '@/stores/use-auth-store';

/**
 * Compatibility selector hook backed by Zustand `useAuthStore`.
 */
export function useAuth() {
  return useAuthStore();
}
