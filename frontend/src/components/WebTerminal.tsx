import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { WebLinksAddon } from '@xterm/addon-web-links';
import { useAuth } from '@/context/AuthContext';
import { apiRequest, formatTimestamp, getWsBaseUrl } from '@/lib/api';
import type { TerminalLog } from '@/types/erp';
import { PageHeader, StatusBadge } from '@/components/UiStates';

const EVENT_PREFIX = '\x00NARACORE_EVENT:';

export const WebTerminal: React.FC = () => {
  const { token, user, hasTerminalAccess } = useAuth();
  const navigate = useNavigate();

  const containerRef = useRef<HTMLDivElement>(null);
  const termRef = useRef<Terminal | null>(null);
  const fitRef = useRef<FitAddon | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const disposedRef = useRef<boolean>(false);

  const [status, setStatus] = useState<'CONNECTED' | 'CONNECTING' | 'DISCONNECTED'>('DISCONNECTED');
  const [wsError, setWsError] = useState<string | null>(null);
  const [recentLogs, setRecentLogs] = useState<TerminalLog[]>([]);
  const [navNotice, setNavNotice] = useState<string | null>(null);

  const fetchAuditLogs = useCallback(async () => {
    if (!token) return;
    try {
      const res = await apiRequest<{ logs: TerminalLog[] }>('/api/basis/terminal-logs', token);
      setRecentLogs((res.logs || []).slice(0, 12));
    } catch {
      // Non-blocking audit preview refresh
    }
  }, [token]);

  const sendResize = useCallback(() => {
    const ws = wsRef.current;
    const term = termRef.current;
    if (!disposedRef.current && ws && ws.readyState === WebSocket.OPEN && term) {
      ws.send(JSON.stringify({ type: 'resize', cols: term.cols, rows: term.rows }));
    }
  }, []);

  const safeFit = useCallback(() => {
    if (disposedRef.current || !fitRef.current || !termRef.current || !containerRef.current) return;
    if (containerRef.current.clientWidth === 0 || containerRef.current.clientHeight === 0) return;
    try {
      fitRef.current.fit();
      sendResize();
    } catch {
      // Renderer dimensions not ready yet during mount/unmount cycle
    }
  }, [sendResize]);

  const connect = useCallback(() => {
    if (!hasTerminalAccess || !token || !termRef.current) return;

    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }

    setStatus('CONNECTING');
    setWsError(null);

    const wsUrl = `${getWsBaseUrl()}/ws/terminal?token=${encodeURIComponent(token)}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      if (disposedRef.current) return;
      setStatus('CONNECTED');
      setWsError(null);
      window.requestAnimationFrame(() => safeFit());
    };

    ws.onmessage = (event) => {
      const raw = typeof event.data === 'string' ? event.data : '';
      if (raw.startsWith(EVENT_PREFIX)) {
        const jsonPart = raw.slice(EVENT_PREFIX.length).replace(/\x00$/, '');
        try {
          const parsed = JSON.parse(jsonPart) as {
            type: string;
            route?: string;
            tcode?: string;
            label?: string;
          };
          if (parsed.type === 'navigate' && parsed.route) {
            setNavNotice(`T-Code ${parsed.tcode || ''}: membuka ${parsed.label || parsed.route}`);
            window.setTimeout(() => navigate(parsed.route!), 450);
          }
        } catch {
          // Ignore malformed event payload
        }
        return;
      }
      termRef.current?.write(raw);
    };

    ws.onerror = () => {
      setWsError('Koneksi WebSocket gagal. Pastikan backend Golang Fiber aktif di port 8080.');
    };

    ws.onclose = (ev) => {
      setStatus('DISCONNECTED');
      if (ev.code !== 1000) {
        termRef.current?.writeln('\r\n\x1b[33m[Koneksi terputus. Klik Reconnect untuk membuka sesi baru.]\x1b[0m');
      }
      void fetchAuditLogs();
    };
  }, [fetchAuditLogs, hasTerminalAccess, navigate, sendResize, token]);

  useEffect(() => {
    if (!hasTerminalAccess || !containerRef.current) return;
    disposedRef.current = false;

    const term = new Terminal({
      cursorBlink: true,
      fontFamily: '"IBM Plex Mono", Consolas, monospace',
      fontSize: 13,
      lineHeight: 1.35,
      convertEol: false,
      theme: {
        background: '#000321',
        foreground: '#E0EDFE',
        cursor: '#E0EDFE',
        selectionBackground: '#09074F',
        black: '#1C1C1C',
        red: '#FF7B72',
        green: '#3FB950',
        yellow: '#F2CC60',
        blue: '#79C0FF',
        magenta: '#D2A8FF',
        cyan: '#76E3EA',
        white: '#E0E0E0',
      },
    });

    const fitAddon = new FitAddon();
    const webLinksAddon = new WebLinksAddon();
    term.loadAddon(fitAddon);
    term.loadAddon(webLinksAddon);
    term.open(containerRef.current);

    termRef.current = term;
    fitRef.current = fitAddon;

    let rafId = window.requestAnimationFrame(() => safeFit());

    const inputDisposable = term.onData((data) => {
      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(data);
        if (data === '\r' || data === '\n') {
          window.setTimeout(() => void fetchAuditLogs(), 350);
        }
      }
    });

    const observer = new ResizeObserver(() => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => safeFit());
    });
    observer.observe(containerRef.current);

    connect();
    void fetchAuditLogs();

    return () => {
      disposedRef.current = true;
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      inputDisposable.dispose();
      wsRef.current?.close(1000, 'unmount');
      wsRef.current = null;
      fitRef.current = null;
      termRef.current = null;
      term.dispose();
    };
  }, [connect, fetchAuditLogs, hasTerminalAccess, safeFit]);

  const runShortcut = (cmd: string) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(JSON.stringify({ type: 'command', data: cmd }));
    window.setTimeout(() => void fetchAuditLogs(), 350);
  };

  const clearScreen = () => {
    termRef.current?.clear();
  };

  if (!hasTerminalAccess) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="System Terminal CMD"
          subtitle="Akses shell terintegrasi dan eksekusi T-Code Naracore Core Terminal."
          tcode="NARA_CMD"
        />
        <div
          role="alert"
          className="rounded-lg border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-5 space-y-2"
        >
          <h2 className="text-base font-semibold text-[var(--status-danger-fg)] m-0">
            Otorisasi RBAC Ditolak (id_menu = 11209)
          </h2>
          <p className="text-sm text-[var(--status-danger-fg)] m-0">
            Akun aktif ({user?.email}, role {user?.role}) tidak memiliki izin akses pada menu 11209 (System Terminal CMD).
            Gunakan role SYSADMIN atau aktifkan izin 11209 melalui Basis RBAC Matrix (SU01).
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Naracore Core Terminal (Web CMD)"
        subtitle="Emulator terminal penuh WebSocket (/ws/terminal) dengan T-Code interceptor, auto-resize PTY/pipe, idle timeout 15 menit, dan audit log asinkron."
        tcode="NARA_CMD"
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <StatusBadge status={status} />
            <button
              type="button"
              onClick={() => runShortcut('erp-help')}
              disabled={status !== 'CONNECTED'}
              className="min-h-[38px] px-3 py-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
            >
              HELP
            </button>
            <button
              type="button"
              onClick={() => runShortcut('sysinfo')}
              disabled={status !== 'CONNECTED'}
              className="min-h-[38px] px-3 py-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
            >
              SYSINFO
            </button>
            <button
              type="button"
              onClick={() => runShortcut('whoami')}
              disabled={status !== 'CONNECTED'}
              className="min-h-[38px] px-3 py-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
            >
              WHOAMI
            </button>
            <button
              type="button"
              onClick={clearScreen}
              className="min-h-[38px] px-3 py-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
            >
              Clear Screen
            </button>
            <button
              type="button"
              onClick={connect}
              className="min-h-[38px] px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-semibold hover:bg-[var(--accent-hover)]"
            >
              Reconnect
            </button>
          </div>
        }
      />

      {wsError && (
        <div role="alert" className="rounded-md bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] px-4 py-3 text-sm text-[var(--status-danger-fg)]">
          {wsError}
        </div>
      )}

      {navNotice && (
        <div role="status" className="rounded-md bg-[var(--status-success-bg)] border border-[#A8D4CE] px-4 py-2.5 text-sm text-[var(--status-success-fg)]">
          {navNotice}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <section className="xl:col-span-8 rounded-lg overflow-hidden border border-[var(--term-border)] bg-[var(--term-bg)] flex flex-col">
          <div className="px-4 py-2.5 bg-[var(--term-surface)] border-b border-[var(--term-border)] flex items-center justify-between gap-2 text-xs text-[#B1BAC4]">
            <div className="font-mono-num flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  status === 'CONNECTED' ? 'bg-[#3FB950]' : 'bg-[#F85149]'
                }`}
              />
              <span>/ws/terminal ({user?.email})</span>
            </div>
            <div className="font-mono-num text-xs text-[#8B949E]">
              Coba: tcode ME21N | tcode MIGO | tcode FB50 | tcode list
            </div>
          </div>
          <div
            ref={containerRef}
            className="w-full h-[460px] p-2.5"
            aria-label="Naracore Core Terminal Canvas"
          />
        </section>

        <aside className="xl:col-span-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-col">
          <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--ink-primary)] m-0">
              Audit Log Perintah (t_terminal_logs)
            </h2>
            <button
              type="button"
              onClick={() => void fetchAuditLogs()}
              className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
            >
              Segarkan
            </button>
          </div>
          <div className="divide-y divide-[var(--border-hairline)] overflow-y-auto max-h-[460px]">
            {recentLogs.length === 0 ? (
              <p className="text-xs text-[var(--ink-muted)] py-6 text-center">
                Belum ada perintah yang dieksekusi pada sesi ini.
              </p>
            ) : (
              recentLogs.map((log) => (
                <div
                  key={log.id_log}
                  className="px-4 py-2.5 text-xs"
                >
                  <div className="font-mono-num font-semibold text-[var(--ink-primary)] break-all">
                    $ {log.command_text}
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs text-[var(--ink-muted)] gap-2">
                    <span className="truncate">{log.user_email}</span>
                    <span className="font-mono-num shrink-0">{formatTimestamp(log.executed_at)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
