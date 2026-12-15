import React from 'react';

interface IconProps {
  name?: string;
  className?: string;
}

export const ErpIcon: React.FC<IconProps> = ({ name, className = 'w-4 h-4' }) => {
  const common = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    'aria-hidden': true,
  };

  const normalized = (name || '')
    .trim()
    .replace(/^(fas|far|fab|fal|fa-solid|fa-regular)\s+/i, '');

  switch (normalized) {
    case 'fa-gauge-high':
    case 'fa-tachometer-alt':
      return (
        <svg {...common}>
          <path d="M4 16a8 8 0 1 1 16 0" />
          <path d="M12 16l4-5" />
          <circle cx="12" cy="16" r="1.5" fill="currentColor" />
        </svg>
      );
    case 'fa-boxes-packing':
    case 'fa-shopping-cart':
      return (
        <svg {...common}>
          <path d="M3 7l9-4 9 4-9 4-9-4Z" />
          <path d="M3 7v10l9 4 9-4V7" />
          <path d="M12 11v10" />
        </svg>
      );
    case 'fa-warehouse':
      return (
        <svg {...common}>
          <path d="M3 10l9-6 9 6v10H3V10Z" />
          <path d="M8 20v-7h8v7" />
          <path d="M8 16h8" />
        </svg>
      );
    case 'fa-truck-fast':
    case 'fa-truck':
      return (
        <svg {...common}>
          <path d="M2 6h12v10H2z" />
          <path d="M14 9h4l3 3v4h-7V9Z" />
          <circle cx="6.5" cy="18" r="2" />
          <circle cx="17.5" cy="18" r="2" />
        </svg>
      );
    case 'fa-industry':
      return (
        <svg {...common}>
          <path d="M3 20V9l6 4V9l6 4V5h6v15H3Z" />
          <path d="M7 16h2M12 16h2M17 16h2" />
        </svg>
      );
    case 'fa-clipboard-check':
    case 'fa-shield-alt':
      return (
        <svg {...common}>
          <rect x="5" y="4" width="14" height="17" rx="1.5" />
          <path d="M9 4V2.5h6V4" />
          <path d="M9 13l2 2 4-4" />
        </svg>
      );
    case 'fa-screwdriver-wrench':
    case 'fa-tools':
      return (
        <svg {...common}>
          <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17v3h3l5.3-5.3a4 4 0 0 0 5.4-5.4l-2.2 2.2-2.2-2.2 1.4-3Z" />
        </svg>
      );
    case 'fa-diagram-project':
    case 'fa-project-diagram':
      return (
        <svg {...common}>
          <rect x="3" y="4" width="6" height="5" rx="1" />
          <rect x="15" y="4" width="6" height="5" rx="1" />
          <rect x="9" y="15" width="6" height="5" rx="1" />
          <path d="M9 6.5h6M12 9v6" />
        </svg>
      );
    case 'fa-landmark':
    case 'fa-file-invoice-dollar':
      return (
        <svg {...common}>
          <path d="M3 10h18M4 10l8-6 8 6" />
          <path d="M6 10v8M10 10v8M14 10v8M18 10v8M3 18h18M2 21h20" />
        </svg>
      );
    case 'fa-chart-pie':
      return (
        <svg {...common}>
          <path d="M12 3v9h9A9 9 0 1 1 12 3Z" />
          <path d="M15 3.5A8.5 8.5 0 0 1 20.5 9H15V3.5Z" />
        </svg>
      );
    case 'fa-users-gear':
    case 'fa-user-tie':
      return (
        <svg {...common}>
          <circle cx="9" cy="8" r="3.5" />
          <path d="M3 19a6 6 0 0 1 12 0" />
          <circle cx="17.5" cy="14.5" r="2.5" />
          <path d="M17.5 10.5v1.5M17.5 17v1.5M13.5 14.5H15M20 14.5h1.5" />
        </svg>
      );
    case 'fa-terminal':
    case 'fa-server':
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M7 9l3.5 3L7 15M12.5 15h4.5" />
        </svg>
      );
    case 'chevron-down':
      return (
        <svg {...common}>
          <path d="M6 9l6 6 6-6" />
        </svg>
      );
    case 'chevron-left':
      return (
        <svg {...common}>
          <path d="M15 6l-6 6 6 6" />
        </svg>
      );
    case 'chevron-right':
      return (
        <svg {...common}>
          <path d="M9 6l6 6-6 6" />
        </svg>
      );
    case 'search':
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
      );
    case 'menu':
      return (
        <svg {...common}>
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      );
    case 'close':
      return (
        <svg {...common}>
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      );
    case 'refresh':
      return (
        <svg {...common}>
          <path d="M20 12a8 8 0 1 1-2.3-5.6L20 9" />
          <path d="M20 4v5h-5" />
        </svg>
      );
    case 'sun':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      );
    case 'moon':
      return (
        <svg {...common}>
          <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" />
        </svg>
      );
    case 'bell':
      return (
        <svg {...common}>
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
      );
    case 'logout':
      return (
        <svg {...common}>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <path d="M16 17l5-5-5-5" />
          <path d="M21 12H9" />
        </svg>
      );
    case 'eye':
      return (
        <svg {...common}>
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case 'eye-off':
      return (
        <svg {...common}>
          <path d="M10.6 5.1A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.3" />
          <path d="M6.6 6.6A17.7 17.7 0 0 0 2 12s3.5 7 10 7a9.8 9.8 0 0 0 5.4-1.6" />
          <path d="M3 3l18 18" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect x="4" y="4" width="16" height="16" rx="2" />
          <path d="M8 12h8" />
        </svg>
      );
  }
};
