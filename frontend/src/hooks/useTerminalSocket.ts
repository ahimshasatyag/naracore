import { useCallback, useEffect, useRef, useState } from 'react';
import type { TerminalConnectionStatus } from '@/types/terminal.types';

export function useTerminalSocket(url: string | null, onMessage?: (data: string) => void) {
  const [status, setStatus] = useState<TerminalConnectionStatus>('disconnected');
  const wsRef = useRef<WebSocket | null>(null);

  const connect = useCallback(() => {
    if (!url) return;
    if (wsRef.current) {
      wsRef.current.close();
    }
    setStatus('connecting');
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => setStatus('connected');
    ws.onerror = () => setStatus('error');
    ws.onclose = () => setStatus('disconnected');
    ws.onmessage = (evt) => {
      if (typeof evt.data === 'string' && onMessage) {
        onMessage(evt.data);
      }
    };
  }, [onMessage, url]);

  const send = useCallback((payload: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(payload);
    }
  }, []);

  useEffect(() => {
    return () => {
      wsRef.current?.close();
    };
  }, []);

  return { status, connect, send };
}
