export * from '@/types/erp';

export interface ErpOrgContext {
  companyCode: string;
  companyName: string;
  plant: string;
  storageLocation: string;
  fiscalYear: string;
}

export interface ErpOpenTab {
  id: string;
  folder: string;
  title: string;
  route: string;
  mode: 'list' | 'create' | 'detail';
  docId?: string;
}
