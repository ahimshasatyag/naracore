import React from 'react';
import { Button } from '@/components/ui/button';

interface TerminalToolbarProps {
  onSendCommand: (cmd: string) => void;
  onClear?: () => void;
  onReconnect?: () => void;
}

export const TerminalToolbar: React.FC<TerminalToolbarProps> = ({
  onSendCommand,
  onClear,
  onReconnect,
}) => (
  <div className="flex items-center gap-1.5 flex-wrap">
    <Button type="button" size="sm" variant="outline" onClick={() => onSendCommand('HELP')}>
      HELP
    </Button>
    <Button type="button" size="sm" variant="outline" onClick={() => onSendCommand('SYSINFO')}>
      SYSINFO
    </Button>
    {onClear && (
      <Button type="button" size="sm" variant="outline" onClick={onClear}>
        Clear
      </Button>
    )}
    {onReconnect && (
      <Button type="button" size="sm" variant="outline" onClick={onReconnect}>
        Reconnect
      </Button>
    )}
  </div>
);
