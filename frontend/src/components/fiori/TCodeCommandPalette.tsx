import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/useAuthStore';
import { Input } from '@/components/ui/form-controls';

interface TCodeCommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export const TCodeCommandPalette: React.FC<TCodeCommandPaletteProps> = ({ open, onClose }) => {
  const [query, setQuery] = useState('');
  const menus = useAuthStore((s) => s.menus);
  const navigate = useNavigate();

  const items = useMemo(() => {
    const flat = menus.flatMap((g) =>
      (g.children || [])
        .filter((c) => c.nm_folder && c.nm_folder !== '#')
        .map((c) => ({
          id: c.id_menu,
          label: c.nm_menu,
          parent: g.nm_menu,
          route: c.nm_folder,
          tcode: c.tcode || c.id_menu,
        }))
    );
    const q = query.trim().toLowerCase();
    if (!q) return flat.slice(0, 10);
    return flat
      .filter(
        (i) =>
          i.label.toLowerCase().includes(q) ||
          i.route.toLowerCase().includes(q) ||
          i.tcode.toLowerCase().includes(q)
      )
      .slice(0, 10);
  }, [menus, query]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette T-Code"
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-border bg-card p-4 space-y-3 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <Input
          autoFocus
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ketik nama modul, folder, atau T-Code..."
          className="text-sm"
        />
        <ul className="divide-y divide-border max-h-72 overflow-y-auto m-0 p-0 list-none">
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => {
                  navigate(item.route);
                  onClose();
                }}
                className="w-full text-left px-3 py-2.5 hover:bg-muted flex items-center justify-between gap-3 cursor-pointer"
              >
                <div>
                  <div className="text-sm font-medium text-foreground">{item.label}</div>
                  <div className="text-xs text-muted-foreground">{item.parent}</div>
                </div>
                <span className="font-mono-num text-xs px-2 py-0.5 rounded bg-muted text-foreground">
                  {item.tcode}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
