import { useMemo } from 'react';
import type { PublicMenuRow } from '@/types/database.types';
import type { MenuTreeNode } from '@/types/menu.types';

export function useMenuTree(rows: PublicMenuRow[]): MenuTreeNode[] {
  return useMemo(() => {
    const byId = new Map<string, MenuTreeNode>();
    const roots: MenuTreeNode[] = [];

    rows.forEach((row) => {
      const folder = row.nm_folder && row.nm_folder !== '#'
        ? (row.nm_folder.startsWith('/') ? row.nm_folder : `/${row.nm_folder}`)
        : '#';
      byId.set(row.id_menu, {
        id_menu: row.id_menu,
        nm_menu: row.nm_menu,
        id_parent: row.id_parent || '0',
        no_urut: row.no_urut,
        nm_folder: folder,
        nm_icon: row.nm_icon || undefined,
        children: [],
      });
    });

    byId.forEach((node) => {
      if (node.id_parent === '0' || !byId.has(node.id_parent)) {
        roots.push(node);
      } else {
        byId.get(node.id_parent)?.children.push(node);
      }
    });

    const sortNodes = (list: MenuTreeNode[]) => {
      list.sort((a, b) => a.no_urut - b.no_urut);
      list.forEach((n) => sortNodes(n.children));
    };
    sortNodes(roots);
    return roots;
  }, [rows]);
}
