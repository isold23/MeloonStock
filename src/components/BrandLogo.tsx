import React, { useId } from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: 'w-5 h-5 rounded-md',
  md: 'w-8 h-8 rounded-lg',
  lg: 'w-9 h-9 rounded-xl',
} as const;

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  showText = true,
  className = '',
}) => {
  const gradId = useId();

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <span
        className={`relative inline-flex items-center justify-center shrink-0 overflow-hidden shadow-xs ${SIZE_MAP[size]}`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full"
        >
          <defs>
            <linearGradient
              id={gradId}
              x1="4"
              y1="2"
              x2="36"
              y2="38"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#1E3A8A" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" rx="10" fill={`url(#${gradId})`} />
          <path
            d="M10 29H30M10 20H30"
            stroke="#FFFFFF"
            strokeOpacity="0.14"
            strokeWidth="1"
            strokeLinecap="round"
          />
          <rect x="9.5" y="23" width="3.5" height="6" rx="1" fill="#93C5FD" fillOpacity="0.5" />
          <rect x="15.5" y="19" width="3.5" height="10" rx="1" fill="#93C5FD" fillOpacity="0.7" />
          <rect x="21.5" y="15.5" width="3.5" height="13.5" rx="1" fill="#93C5FD" fillOpacity="0.9" />
          <path
            d="M9.5 21.5L16.5 16L22 18.5L30.5 10.5"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M25.5 10.5H30.5V15.5"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {showText && (
        <span className="inline-flex items-baseline gap-1 font-display tracking-tight">
          <span className="text-lg font-bold text-slate-900 dark:text-slate-50">
            StockInsight
          </span>
          <span className="text-[11px] font-mono font-semibold text-blue-700 dark:text-blue-400">
            AI
          </span>
        </span>
      )}
    </span>
  );
};
