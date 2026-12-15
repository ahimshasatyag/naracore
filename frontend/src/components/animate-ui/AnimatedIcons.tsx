import React from 'react';
import { motion } from 'motion/react';

interface AnimatedIconProps {
  className?: string;
  animate?: boolean;
}

const SPRING = { type: 'spring' as const, stiffness: 320, damping: 20 };

export const AnimatedWalletIcon: React.FC<AnimatedIconProps> = ({ className = 'w-5 h-5', animate = false }) => (
  <motion.svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.85}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
    animate={animate ? { scale: [1, 1.08, 1] } : { scale: 1 }}
    transition={SPRING}
  >
    <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
    <motion.path
      d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"
      animate={animate ? { x: [0, 1.2, 0] } : { x: 0 }}
      transition={{ duration: 0.3 }}
    />
  </motion.svg>
);

export const AnimatedReceiptIcon: React.FC<AnimatedIconProps> = ({ className = 'w-5 h-5', animate = false }) => (
  <motion.svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.85}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
    animate={animate ? { y: [0, -2, 0] } : { y: 0 }}
    transition={SPRING}
  >
    <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
    <motion.path
      d="M8 7h8M8 11h8M8 15h5"
      animate={animate ? { pathLength: [0.4, 1] } : { pathLength: 1 }}
      transition={{ duration: 0.35 }}
    />
  </motion.svg>
);

export const AnimatedPackageIcon: React.FC<AnimatedIconProps> = ({ className = 'w-5 h-5', animate = false }) => (
  <motion.svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.85}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
    animate={animate ? { rotate: [0, -6, 4, 0] } : { rotate: 0 }}
    transition={{ duration: 0.38 }}
  >
    <path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z" />
    <path d="M12 22V12" />
    <path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7" />
  </motion.svg>
);

export const AnimatedTrendingUpIcon: React.FC<AnimatedIconProps> = ({ className = 'w-5 h-5', animate = false }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.85}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
  >
    <motion.polyline
      points="22 7 13.5 15.5 8.5 10.5 2 17"
      animate={animate ? { pathLength: [0.2, 1] } : { pathLength: 1 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
    />
    <motion.polyline
      points="16 7 22 7 22 13"
      animate={animate ? { x: [0, 1.5, 0], y: [0, -1.5, 0] } : { x: 0, y: 0 }}
      transition={SPRING}
    />
  </svg>
);

export const AnimatedCalendarIcon: React.FC<AnimatedIconProps> = ({ className = 'w-4 h-4', animate = false }) => (
  <motion.svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.85}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
    animate={animate ? { scale: [1, 1.08, 1] } : { scale: 1 }}
    transition={SPRING}
  >
    <path d="M8 2v4M16 2v4" />
    <rect width="18" height="18" x="3" y="4" rx="2" />
    <path d="M3 10h18" />
    <path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01" />
  </motion.svg>
);

export const AnimatedRefreshIcon: React.FC<AnimatedIconProps> = ({ className = 'w-4 h-4', animate = false }) => (
  <motion.svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.85}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
    animate={animate ? { rotate: 360 } : { rotate: 0 }}
    transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
  >
    <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
    <path d="M21 3v5h-5" />
    <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
    <path d="M8 16H3v5" />
  </motion.svg>
);

export const AnimatedLineChartIcon: React.FC<AnimatedIconProps> = ({ className = 'w-4 h-4', animate = false }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.85}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
  >
    <path d="M3 3v16a2 2 0 0 0 2 2h16" />
    <motion.path
      d="m19 9-5 5-4-4-3 3"
      animate={animate ? { pathLength: [0.2, 1] } : { pathLength: 1 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
    />
  </svg>
);

export const AnimatedPieChartIcon: React.FC<AnimatedIconProps> = ({ className = 'w-4 h-4', animate = false }) => (
  <motion.svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.85}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
    animate={animate ? { rotate: [0, 12, 0] } : { rotate: 0 }}
    transition={SPRING}
  >
    <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
    <path d="M22 12A10 10 0 0 0 12 2v10z" />
  </motion.svg>
);

export const AnimatedAlertIcon: React.FC<AnimatedIconProps> = ({ className = 'w-4 h-4', animate = false }) => (
  <motion.svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.85}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
    animate={animate ? { rotate: [0, -8, 8, -4, 0] } : { rotate: 0 }}
    transition={{ duration: 0.4 }}
  >
    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
    <path d="M12 9v4" />
    <path d="M12 17h.01" />
  </motion.svg>
);

export const AnimatedInboxIcon: React.FC<AnimatedIconProps> = ({ className = 'w-4 h-4', animate = false }) => (
  <motion.svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.85}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
    animate={animate ? { y: [0, -2, 0] } : { y: 0 }}
    transition={SPRING}
  >
    <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
    <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
  </motion.svg>
);
