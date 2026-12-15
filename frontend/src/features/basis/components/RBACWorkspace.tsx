import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useErpQuery } from '@/hooks/use-erp-query';
import { apiRequest } from '@/lib/api';
import type { RoleMatrixRow } from '@/types/erp';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { ModulePageMeta as MenuFolderMeta } from '@/features/types';
import { ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';

export const RBACPage: React.FC<{ meta?: MenuFolderMeta }> = ({ meta }) => {
  const { token, user, refreshMenus } = useAuth();
  const { data, loading, error, setError, reload } = useErpQuery<{ roles: RoleMatrixRow[] }>(
    '/api/basis/rbac',
    'Gagal memuat matriks RBAC'
  );
  const [notice, setNotice] = useState<string | null>(null);
  const roles = data?.roles || [];
  const isSysAdmin = user?.role === 'SYSADMIN';

  const toggleTerminal = async (role: RoleMatrixRow) => {
    setNotice(null);
    setError(null);
    try {
      const updated = await apiRequest<RoleMatrixRow>('/api/basis/rbac/toggle', token, {
        method: 'POST',
        body: JSON.stringify({
          role: role.id_role,
          menu_id: '11209',
          enabled: !role.has_terminal,
        }),
      });
      setNotice(
        `Izin System Terminal CMD (11209) untuk role ${updated.id_role} diubah menjadi ${updated.has_terminal ? 'DIIZINKAN' : 'DICABUT'
        }.`
      );
      await reload();
      await refreshMenus();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah matriks RBAC');
    }
  };

  return (
    <div className="space-y-5">
      {notice && <Alert variant="success">{notice}</Alert>}
      {loading && <LoadingSkeleton rows={4} />}
      {!loading && error && <ErrorState message={error} onRetry={() => void reload()} />}
      {!loading && !error && (
        <Card className="overflow-hidden">
          {meta && (
            <CardHeader>
              <CardTitle>{meta.title}</CardTitle>
              <CardDescription>{meta.subtitle}</CardDescription>
            </CardHeader>
          )}
          <Table>
            <TableHeader>
              <tr>
                <TableHead>Role ID</TableHead>
                <TableHead>Nama Role & Deskripsi</TableHead>
                <TableHead className="text-right">Menu Aktif</TableHead>
                <TableHead>Akses Terminal (11209)</TableHead>
                <TableHead className="text-right">Kontrol Izin 11209</TableHead>
              </tr>
            </TableHeader>
            <TableBody>
              {roles.map((r) => (
                <TableRow key={r.id_role}>
                  <TableCell className="font-mono-num font-semibold">{r.id_role}</TableCell>
                  <TableCell>
                    <div className="font-medium">{r.nm_role}</div>
                    <div className="text-xs text-muted-foreground">{r.description}</div>
                  </TableCell>
                  <TableCell className="font-mono-num text-right">{r.menu_ids.length} menu</TableCell>
                  <TableCell><StatusBadge status={r.has_terminal ? 'ACTIVE' : 'REJECTED'} /></TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!isSysAdmin || r.id_role === 'SYSADMIN'}
                      onClick={() => void toggleTerminal(r)}
                    >
                      {r.id_role === 'SYSADMIN'
                        ? 'Wajib Aktif'
                        : r.has_terminal
                          ? 'Cabut Akses 11209'
                          : 'Berikan Akses 11209'}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
};

export default RBACPage;
