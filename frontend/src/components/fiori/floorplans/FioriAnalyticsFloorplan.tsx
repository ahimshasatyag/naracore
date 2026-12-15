import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useUIStore } from '@/stores';
import { formatCompactIDR, formatIDR } from '@/lib/api';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorState, LoadingSkeleton } from '@/components/UiStates';

export interface AnalyticsBarPoint {
  name: string;
  primary: number;
  secondary?: number;
}

export interface AnalyticsSlice {
  name: string;
  value: number;
}

export interface AnalyticsGaugeRow {
  label: string;
  sublabel?: string;
  actualLabel: string;
  targetLabel?: string;
  pct: number;
}

interface Props {
  title: string;
  subtitle: string;
  tcode: string;
  barTitle: string;
  barData: AnalyticsBarPoint[];
  barPrimaryName?: string;
  barSecondaryName?: string;
  pieTitle: string;
  pieData: AnalyticsSlice[];
  gaugesTitle: string;
  gauges: AnalyticsGaugeRow[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

export const FioriAnalyticsFloorplan: React.FC<Props> = ({
  title,
  subtitle,
  tcode,
  barTitle,
  barData,
  barPrimaryName = 'Realisasi',
  barSecondaryName = 'Target / Pagu',
  pieTitle,
  pieData,
  gaugesTitle,
  gauges,
  loading,
  error,
  onRetry,
}) => {
  const theme = useUIStore((s) => s.theme);
  const isDark = theme === 'dark';
  const palette = isDark
    ? ['#E0EDFE', '#93C5FD', '#60A5FA', '#3B82F6', '#818CF8']
    : ['#09074F', '#1E3A8A', '#2563EB', '#4F46E5', '#64748B'];

  return (
    <div className="space-y-5">
      {loading && <LoadingSkeleton rows={4} />}
      {!loading && error && <ErrorState message={error} onRetry={onRetry} />}

      {!loading && !error && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Card className="lg:col-span-7 p-4">
              <CardHeader className="px-0 pt-0 pb-3 border-0">
                <CardTitle>{barTitle}</CardTitle>
              </CardHeader>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(224,237,254,0.12)' : 'rgba(9,7,79,0.1)'} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: isDark ? '#E0E0E0' : '#1C1C1C' }} />
                    <YAxis
                      tickFormatter={(v: number) => formatCompactIDR(v)}
                      tick={{ fontSize: 11, fill: isDark ? '#A3A3A3' : '#525252' }}
                      width={84}
                    />
                    <Tooltip formatter={(value) => formatIDR(Number(value ?? 0))} />
                    <Bar dataKey="primary" name={barPrimaryName} fill={palette[0]} radius={[5, 5, 0, 0]} />
                    {barData.some((d) => d.secondary != null) && (
                      <Bar dataKey="secondary" name={barSecondaryName} fill={palette[2]} radius={[5, 5, 0, 0]} />
                    )}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="lg:col-span-5 p-4 flex flex-col">
              <CardHeader className="px-0 pt-0 pb-3 border-0">
                <CardTitle>{pieTitle}</CardTitle>
              </CardHeader>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80} paddingAngle={2}>
                      {pieData.map((entry, idx) => (
                        <Cell key={entry.name} fill={palette[idx % palette.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => formatIDR(Number(value ?? 0))} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border text-xs">
                {pieData.map((s, idx) => (
                  <div key={s.name} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 truncate">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: palette[idx % palette.length] }}
                      />
                      <span className="truncate">{s.name}</span>
                    </span>
                    <span className="font-mono-num font-semibold shrink-0">{formatCompactIDR(s.value)}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <Card className="p-5 space-y-4">
            <CardTitle>{gaugesTitle}</CardTitle>
            <div className="space-y-3.5">
              {gauges.map((g) => {
                const clamped = Math.max(0, Math.min(100, Math.round(g.pct)));
                return (
                  <div key={g.label} className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-3 flex-wrap text-sm">
                      <div>
                        <span className="font-medium text-foreground">{g.label}</span>
                        {g.sublabel && <span className="text-xs text-muted-foreground ml-2">{g.sublabel}</span>}
                      </div>
                      <div className="font-mono-num text-xs">
                        <span className="font-semibold text-foreground">{g.actualLabel}</span>
                        {g.targetLabel && <span className="text-muted-foreground"> / {g.targetLabel}</span>}
                        <span className="ml-2 font-semibold">({clamped}%)</span>
                      </div>
                    </div>
                    <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          clamped >= 85 ? 'bg-[var(--status-warn-fg)]' : 'bg-primary'
                        }`}
                        style={{ width: `${clamped}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
