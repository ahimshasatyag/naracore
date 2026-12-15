import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { ApprovalItem, JournalEntry } from '@/types/erp';
import { formatCompactIDR } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import { ErpIcon } from '@/components/ErpIcon';

interface CalendarScheduleCardProps {
  approvals: ApprovalItem[];
  journals: JournalEntry[];
}

interface AgendaEvent {
  id: string;
  dateKey: string;
  timeLabel: string;
  subTimeLabel: string;
  title: string;
  subtitle: string;
  badge?: string;
  dotColor: string;
  tintBg: string;
  route: string;
}

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatTimeHHMM(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '09:00';
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
}

export const CalendarScheduleCard: React.FC<CalendarScheduleCardProps> = ({
  approvals,
  journals,
}) => {
  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => toDateKey(today), [today]);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedKey, setSelectedKey] = useState(todayKey);

  // Build real ERP agenda events from live Approvals & Journals
  const allEvents = useMemo<AgendaEvent[]>(() => {
    const list: AgendaEvent[] = [];

    approvals.forEach((ap) => {
      const key = (ap.created_at || todayKey).slice(0, 10);
      list.push({
        id: `ap-${ap.id_approval}`,
        dateKey: key,
        timeLabel: formatTimeHHMM(ap.created_at),
        subTimeLabel: `Mod ${ap.module_code}`,
        title: `${ap.doc_no} - ${ap.doc_type}`,
        subtitle: `${ap.requester} • ${formatCompactIDR(ap.amount)}`,
        badge: ap.status === 'PENDING' ? 'Pending' : undefined,
        dotColor: ap.status === 'PENDING' ? 'bg-[#F59E0B]' : 'bg-[#10B981]',
        tintBg: 'bg-accent/70',
        route: '/dashboard/approvals',
      });
    });

    journals.forEach((j) => {
      const key = (j.posting_date || j.created_at || todayKey).slice(0, 10);
      list.push({
        id: `jv-${j.journal_no}`,
        dateKey: key,
        timeLabel: formatTimeHHMM(j.created_at),
        subTimeLabel: j.source_module,
        title: `${j.journal_no} - ${j.description}`,
        subtitle: `Ref: ${j.ref_doc || '-'} • ${formatCompactIDR(j.total_debit)}`,
        dotColor: 'bg-[#3B82F6]',
        tintBg: 'bg-muted',
        route: '/fi',
      });
    });

    return list;
  }, [approvals, journals, todayKey]);

  const dotsByDate = useMemo(() => {
    const map = new Map<string, string[]>();
    allEvents.forEach((ev) => {
      const arr = map.get(ev.dateKey) || [];
      if (!arr.includes(ev.dotColor) && arr.length < 2) {
        arr.push(ev.dotColor);
        map.set(ev.dateKey, arr);
      }
    });
    return map;
  }, [allEvents]);

  // Build 42-cell (6x7) monthly grid
  const calendarDays = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const startOffset = firstOfMonth.getDay();
    const startDate = new Date(viewYear, viewMonth, 1 - startOffset);

    return Array.from({ length: 42 }, (_, idx) => {
      const d = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + idx);
      const key = toDateKey(d);
      return {
        date: d,
        key,
        day: d.getDate(),
        inCurrentMonth: d.getMonth() === viewMonth,
        isToday: key === todayKey,
        dots: dotsByDate.get(key) || [],
      };
    });
  }, [viewYear, viewMonth, todayKey, dotsByDate]);

  const monthLabel = useMemo(
    () =>
      new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(
        new Date(viewYear, viewMonth, 1)
      ),
    [viewYear, viewMonth]
  );

  const selectedEvents = useMemo(() => {
    const exact = allEvents.filter((e) => e.dateKey === selectedKey);
    if (exact.length > 0) return exact.slice(0, 4);
    // When selected date has no exact match and user is viewing today, show latest active agenda items
    if (selectedKey === todayKey) return allEvents.slice(0, 4);
    return [];
  }, [allEvents, selectedKey, todayKey]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <Card className="p-4 sm:p-5 rounded-2xl space-y-5">
      {/* Calendar Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground m-0">Calendar</h2>
          {selectedKey !== todayKey && (
            <button
              type="button"
              onClick={() => {
                setViewYear(today.getFullYear());
                setViewMonth(today.getMonth());
                setSelectedKey(todayKey);
              }}
              className="text-xs font-semibold text-primary hover:underline"
            >
              Hari Ini
            </button>
          )}
        </div>

        {/* Month Navigation Row */}
        <div className="flex items-center justify-between px-1">
          <button
            type="button"
            onClick={goPrevMonth}
            aria-label="Bulan sebelumnya"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <ErpIcon name="chevron-left" className="w-4 h-4" />
          </button>
          <span className="text-sm font-semibold text-foreground">{monthLabel}</span>
          <button
            type="button"
            onClick={goNextMonth}
            aria-label="Bulan berikutnya"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <ErpIcon name="chevron-right" className="w-4 h-4" />
          </button>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 text-center">
          {WEEKDAYS.map((wd) => (
            <span
              key={wd}
              className="text-xs font-semibold text-muted-foreground py-1 tracking-wide"
            >
              {wd}
            </span>
          ))}
        </div>

        {/* 6x7 Date Grid */}
        <div className="grid grid-cols-7 gap-y-1 text-center">
          {calendarDays.map((cell) => {
            const isSelected = cell.key === selectedKey;
            return (
              <button
                key={cell.key}
                type="button"
                onClick={() => setSelectedKey(cell.key)}
                aria-label={`Pilih tanggal ${cell.key}`}
                aria-pressed={isSelected}
                className="relative flex flex-col items-center justify-center py-1 rounded-xl hover:bg-muted/80 transition-colors"
              >
                <span
                  className={cn(
                    'w-8 h-8 rounded-full flex items-center justify-center font-mono-num text-xs font-semibold transition-colors',
                    isSelected
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : cell.isToday
                      ? 'bg-accent text-accent-foreground border border-[var(--accent-border)]'
                      : cell.inCurrentMonth
                      ? 'text-foreground'
                      : 'text-muted-foreground/45'
                  )}
                >
                  {cell.day}
                </span>
                <span className="h-1.5 mt-0.5 flex items-center justify-center gap-0.5">
                  {cell.dots.map((dot, i) => (
                    <span
                      key={`${cell.key}-dot-${i}`}
                      aria-hidden="true"
                      className={cn('w-1.5 h-1.5 rounded-full', dot)}
                    />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Divider */}
      <div className="h-px bg-border" />

      {/* Today's Schedule / Agenda Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-foreground m-0">
            {selectedKey === todayKey ? "Today's Schedule" : `Agenda ${selectedKey}`}
          </h3>
          <Link
            to="/dashboard/approvals"
            className="text-xs font-semibold text-primary no-underline hover:underline"
          >
            View All
          </Link>
        </div>

        {selectedEvents.length === 0 ? (
          <p className="text-xs text-muted-foreground py-4 text-center m-0">
            Tidak ada agenda atau posting ERP pada tanggal {selectedKey}.
          </p>
        ) : (
          <ul className="list-none m-0 p-0 space-y-2">
            {selectedEvents.map((ev) => (
              <li key={ev.id}>
                <Link
                  to={ev.route}
                  className="flex items-stretch rounded-xl border border-border bg-card hover:bg-muted/60 overflow-hidden no-underline transition-colors"
                >
                  <div
                    className={cn(
                      'w-20 shrink-0 px-2.5 py-2.5 flex flex-col justify-center font-mono-num text-xs',
                      ev.tintBg
                    )}
                  >
                    <span className="font-semibold text-foreground">{ev.timeLabel}</span>
                    <span className="text-muted-foreground">{ev.subTimeLabel}</span>
                  </div>
                  <div className="flex-1 min-w-0 px-3 py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-foreground truncate">
                        {ev.title}
                      </div>
                      <div className="text-xs text-muted-foreground truncate mt-0.5">
                        {ev.subtitle}
                      </div>
                    </div>
                    {ev.badge && (
                      <span className="px-2 py-0.5 rounded-full bg-primary text-primary-foreground text-xs font-semibold shrink-0">
                        {ev.badge}
                      </span>
                    )}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
};
