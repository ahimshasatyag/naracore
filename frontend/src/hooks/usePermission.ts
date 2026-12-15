import { useMemo } from 'react';
import { useAuthStore } from '@/store/useAuthStore';

export interface PermissionSet {
  can_read: boolean;
  can_create: boolean;
  can_edit: boolean;
  can_approve: boolean;
  can_terminal: boolean;
}

export function usePermission(folder?: string): PermissionSet {
  const user = useAuthStore((s) => s.user);
  const menus = useAuthStore((s) => s.menus);
  const hasTerminalAccess = useAuthStore((s) => s.hasTerminalAccess);

  return useMemo(() => {
    const role = user?.role || '';
    const hasRoute = !folder
      ? true
      : menus.some((g) => (g.children || []).some((c) => c.nm_folder === folder || c.nm_folder === `/${folder}`));

    return {
      can_read: hasRoute,
      can_create: hasRoute && role !== '',
      can_edit: hasRoute && (role === 'SYSADMIN' || role === 'DIRECTOR' || role === 'OPS_STAFF' || role === 'FINANCE'),
      can_approve: role === 'SYSADMIN' || role === 'DIRECTOR',
      can_terminal: hasTerminalAccess,
    };
  }, [folder, hasTerminalAccess, menus, user?.role]);
}
