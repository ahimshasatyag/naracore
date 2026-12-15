import React from 'react';
import { Card } from '@/components/ui/card';
import { ErrorState, LoadingSkeleton, StatusBadge } from '@/components/UiStates';

export interface HierarchyNode {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  progressPct: number;
  primaryMetric: string;
  secondaryMetric?: string;
  status?: string;
  children?: Array<{ label: string; value: string; mono?: boolean }>;
}

interface Props {
  title: string;
  subtitle: string;
  tcode: string;
  nodes: HierarchyNode[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

export const FioriTreeCapacityFloorplan: React.FC<Props> = ({
  title,
  subtitle,
  tcode,
  nodes,
  loading,
  error,
  onRetry,
}) => {
  return (
    <div className="space-y-5">
      {loading && <LoadingSkeleton rows={4} />}
      {!loading && error && <ErrorState message={error} onRetry={onRetry} />}

      {!loading && !error && (
        <div className="space-y-4">
          {nodes.map((node) => {
            const pct = Math.max(0, Math.min(100, Math.round(node.progressPct)));
            return (
              <Card key={node.id} className="p-4 space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono-num text-xs font-semibold text-primary">{node.code}</span>
                      <h2 className="text-base font-semibold text-foreground m-0">{node.title}</h2>
                      {node.status && <StatusBadge status={node.status} />}
                    </div>
                    <p className="text-xs text-muted-foreground m-0">{node.subtitle}</p>
                  </div>
                  <div className="text-left sm:text-right font-mono-num">
                    <div className="text-sm font-semibold text-foreground">{node.primaryMetric}</div>
                    {node.secondaryMetric && <div className="text-xs text-muted-foreground">{node.secondaryMetric}</div>}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Progres / Utilisasi</span>
                    <span className="font-mono-num font-semibold text-foreground">{pct}%</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
                    <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                {node.children && node.children.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-border">
                    {node.children.map((ch) => (
                      <div key={ch.label} className="px-3 py-2 rounded-lg bg-muted/50 flex justify-between items-center text-xs gap-2">
                        <span className="text-[var(--ink-secondary)]">{ch.label}</span>
                        <span className={`font-semibold text-foreground ${ch.mono ? 'font-mono-num' : ''}`}>{ch.value}</span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
