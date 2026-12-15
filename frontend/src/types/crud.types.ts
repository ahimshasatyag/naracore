export type ViewMode = 'view' | 'edit';
export type PageMode = 'list' | 'create' | 'detail';

export interface FilterParams {
  search?: string;
  status?: string;
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
