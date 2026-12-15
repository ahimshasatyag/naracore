import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useErpStore } from '@/store/useErpStore';

export const FioriTabBar: React.FC = () => {
  const openTabs = useErpStore((s) => s.openTabs);
  const activeTabId = useErpStore((s) => s.activeTabId);
  const closeTab = useErpStore((s) => s.closeTab);
  const navigate = useNavigate();

  if (openTabs.length <= 1) return null;

  return (
    <div
      role="tablist"
      aria-label="Tab transaksi aktif"
      className="flex items-center gap-1.5 overflow-x-auto pb-1 mb-3 border-b border-border"
    >
      {openTabs.map((tab) => {
        const isActive = tab.id === activeTabId;
        return (
          <div
            key={tab.id}
            role="tab"
            aria-selected={isActive}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-t-lg text-xs font-medium border border-b-0 transition-colors shrink-0 ${
              isActive
                ? 'bg-card text-foreground border-border font-semibold'
                : 'bg-muted/50 text-[var(--ink-secondary)] border-transparent hover:bg-muted'
            }`}
          >
            <Link to={tab.route} className="no-underline text-inherit">
              {tab.title}
            </Link>
            {openTabs.length > 1 && (
              <button
                type="button"
                aria-label={`Tutup tab ${tab.title}`}
                onClick={() => {
                  const idx = openTabs.findIndex((t) => t.id === tab.id);
                  const fallback = openTabs[idx - 1] || openTabs[idx + 1];
                  closeTab(tab.id);
                  if (isActive && fallback) navigate(fallback.route);
                }}
                className="w-4 h-4 rounded inline-flex items-center justify-center hover:bg-border/60 cursor-pointer text-[11px] leading-none"
              >
                x
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
};
