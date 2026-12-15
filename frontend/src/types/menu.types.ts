export type { MenuItem, TCodeDef } from '@/types/erp';

export interface MenuTreeNode {
  id_menu: string;
  nm_menu: string;
  id_parent: string;
  no_urut: number;
  nm_folder: string;
  nm_icon?: string;
  tcode?: string;
  children: MenuTreeNode[];
}
