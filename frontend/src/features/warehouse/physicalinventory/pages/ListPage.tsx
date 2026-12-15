import React from 'react';
import { useErpQuery } from '@/hooks/use-erp-query';
import type { Material, StockMovement } from '@/types/erp';
import { StockOpnameInteractiveSheet } from '@/components/fiori/floorplans/FioriInteractiveSheetFloorplan';

interface WMResponse {
  materials: Material[];
  movements: StockMovement[];
}

export const ListPage: React.FC = () => {
  const { data, loading, error, reload } = useErpQuery<WMResponse>('/api/wm', 'Gagal memuat Physical Inventory');
  const materials = data?.materials || [];

  return (
    <StockOpnameInteractiveSheet
      materials={materials}
      loading={loading}
      error={error}
      onRetry={() => void reload()}
    />
  );
};

export default ListPage;
