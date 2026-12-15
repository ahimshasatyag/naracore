import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useErpQuery } from '@/hooks/use-erp-query';
import { formatIDR } from '@/lib/api';
import type { Material, Vendor } from '@/types/erp';
import { Card } from '@/components/ui/card';
import { TableToolbar } from '@/components/ui/data-table';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ErrorState, LoadingSkeleton } from '@/components/UiStates';

interface MMResponse {
  vendors: Vendor[];
  materials: Material[];
}

export const ListPage: React.FC = () => {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useErpQuery<MMResponse>(
    '/api/mm',
    'Gagal memuat Master Material & Vendor'
  );
  const [pageSize, setPageSize] = useState(10);

  const vendors = data?.vendors || [];
  const materials = data?.materials || [];

  return (
    <div className="space-y-6">
      {loading && <LoadingSkeleton rows={4} />}
      {!loading && error && <ErrorState message={error} onRetry={() => void reload()} />}

      {!loading && !error && (
        <>
          <div className="space-y-3">
            <TableToolbar
              title="Master Vendor"
              pageSize={pageSize}
              onPageSizeChange={setPageSize}
              createLink={{ label: 'Tambah Data', to: '/materialmaster/create' }}
            />
            <Card className="rounded-2xl overflow-hidden">
              <Table pageSize={pageSize}>
                <TableHeader>
                  <tr>
                    <TableHead>Kode</TableHead>
                    <TableHead>Nama Vendor</TableHead>
                    <TableHead>Kategori</TableHead>
                    <TableHead>Termin</TableHead>
                  </tr>
                </TableHeader>
                <TableBody>
                  {[...vendors].reverse().map((v) => (
                    <TableRow
                      key={v.vendor_code}
                      role="button"
                      tabIndex={0}
                      onClick={() =>
                        navigate(`/materialmaster/${encodeURIComponent(v.vendor_code)}`, {
                          state: {
                            item: {
                              id: v.vendor_code,
                              code: v.vendor_code,
                              title: v.vendor_name,
                              subtitle: `${v.category} (${v.city})`,
                              status: 'ACTIVE',
                              fields: [
                                { label: 'Kode Vendor', value: v.vendor_code, mono: true },
                                { label: 'Nama Vendor', value: v.vendor_name },
                                { label: 'Kategori', value: v.category },
                                { label: 'Kota', value: v.city },
                                { label: 'Termin Pembayaran', value: v.payment_term, mono: true },
                              ],
                            },
                          },
                        })
                      }
                      className="cursor-pointer"
                    >
                      <TableCell className="font-mono-num font-semibold text-primary whitespace-nowrap">
                        {v.vendor_code}
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{v.vendor_name}</div>
                        <div className="text-xs text-muted-foreground">{v.city}</div>
                      </TableCell>
                      <TableCell>{v.category}</TableCell>
                      <TableCell className="font-mono-num whitespace-nowrap">{v.payment_term}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </div>

          <div className="space-y-3">
            <TableToolbar
              title="Master Material"
              pageSize={pageSize}
              onPageSizeChange={setPageSize}
              createLink={{ label: 'Tambah Material', to: '/materialmaster/create' }}
            />
            <Card className="rounded-2xl overflow-hidden">
              <Table pageSize={pageSize}>
                <TableHeader>
                  <tr>
                    <TableHead>Kode</TableHead>
                    <TableHead>Nama Material</TableHead>
                    <TableHead className="text-right">Stok</TableHead>
                    <TableHead>Valuasi</TableHead>
                  </tr>
                </TableHeader>
                <TableBody>
                  {[...materials].reverse().map((m) => (
                    <TableRow
                      key={m.material_code}
                      role="button"
                      tabIndex={0}
                      onClick={() =>
                        navigate(`/materialmaster/${encodeURIComponent(m.material_code)}`, {
                          state: {
                            item: {
                              id: m.material_code,
                              code: m.material_code,
                              title: m.material_name,
                              subtitle: `Gudang ${m.warehouse} | ${m.valuation_method}`,
                              status: m.stock_qty <= m.reorder_point ? 'OPEN' : 'ACTIVE',
                              fields: [
                                { label: 'Kode Material', value: m.material_code, mono: true },
                                { label: 'Nama Material', value: m.material_name },
                                { label: 'Gudang', value: m.warehouse, mono: true },
                                { label: 'Stok Berjalan', value: `${m.stock_qty} ${m.uom}`, mono: true },
                                { label: 'Reorder Point', value: `${m.reorder_point} ${m.uom}`, mono: true },
                                { label: 'Harga Satuan', value: formatIDR(m.unit_cost), mono: true },
                                { label: 'Metode Valuasi', value: m.valuation_method, mono: true },
                              ],
                            },
                          },
                        })
                      }
                      className="cursor-pointer"
                    >
                      <TableCell className="font-mono-num font-semibold text-primary whitespace-nowrap">
                        {m.material_code}
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{m.material_name}</div>
                        <div className="text-xs text-muted-foreground">{m.warehouse}</div>
                      </TableCell>
                      <TableCell className="font-mono-num text-right whitespace-nowrap">
                        {m.stock_qty} {m.uom}
                      </TableCell>
                      <TableCell className="font-mono-num text-xs whitespace-nowrap">{m.valuation_method}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </div>
        </>
      )}
    </div>
  );
};

export default ListPage;
