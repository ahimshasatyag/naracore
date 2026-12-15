import React from 'react';
import { StatusBadge } from '@/components/UiStates';

export interface ApprovalStepItem {
  level: number;
  role: string;
  approver: string;
  status: string;
  timestamp?: string;
  note?: string;
}

export const ApprovalTimeline: React.FC<{ steps: ApprovalStepItem[] }> = ({ steps }) => (
  <ol className="space-y-3 m-0 p-0 list-none">
    {steps.map((s) => (
      <li key={`${s.level}-${s.role}`} className="p-3 rounded-lg border border-border bg-muted/40 flex items-start justify-between gap-3">
        <div className="space-y-0.5">
          <div className="text-xs font-semibold text-foreground">
            Level {s.level}: {s.role}
          </div>
          <div className="text-xs text-muted-foreground">{s.approver}</div>
          {s.note && <div className="text-xs text-[var(--ink-secondary)] pt-1">{s.note}</div>}
        </div>
        <div className="text-right space-y-1 shrink-0">
          <StatusBadge status={s.status} />
          {s.timestamp && <div className="font-mono-num text-[11px] text-muted-foreground">{s.timestamp}</div>}
        </div>
      </li>
    ))}
  </ol>
);
