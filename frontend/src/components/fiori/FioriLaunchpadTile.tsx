import React from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';

interface FioriLaunchpadTileProps {
  title: string;
  subtitle: string;
  metric: string;
  route: string;
  tcode?: string;
}

export const FioriLaunchpadTile: React.FC<FioriLaunchpadTileProps> = ({
  title,
  subtitle,
  metric,
  route,
  tcode,
}) => (
  <Link to={route} className="no-underline block group focus-visible:outline-2 focus-visible:outline-primary rounded-xl">
    <Card className="p-4 h-full flex flex-col justify-between gap-4 transition-colors group-hover:border-primary/40">
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-foreground m-0">{title}</h3>
          {tcode && (
            <span className="font-mono-num text-[11px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
              {tcode}
            </span>
          )}
        </div>
        <p className="text-xs text-muted-foreground m-0">{subtitle}</p>
      </div>
      <div className="text-xl font-semibold font-mono-num text-foreground">{metric}</div>
    </Card>
  </Link>
);
