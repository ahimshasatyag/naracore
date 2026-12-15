export type { TerminalLog } from '@/types/erp';

export type TerminalConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export interface TerminalWsMessage {
  type: 'input' | 'resize' | 'ping';
  data?: string;
  cols?: number;
  rows?: number;
}
