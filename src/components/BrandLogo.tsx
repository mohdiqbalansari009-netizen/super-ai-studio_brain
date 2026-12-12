import React, { useState } from 'react';
import { BRAND_ASSETS } from '../lib/constants';

interface BrandLogoProps {
  size?: number;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 34, className = '' }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`rounded-xl bg-gradient-to-br from-violet-600 via-blue-600 to-cyan-500 flex items-center justify-center shrink-0 ${className}`}
        aria-label="SUPER AI YOUTUBE logo"
      >
        <svg viewBox="0 0 32 32" className="w-5 h-5 text-white" fill="none">
          <path d="M12 9L23 16L12 23V9Z" fill="currentColor" />
          <circle cx="8" cy="16" r="2.2" fill="currentColor" opacity="0.85" />
        </svg>
      </div>
    );
  }

  return (
    <img
      src={BRAND_ASSETS.logo}
      alt="SUPER AI YOUTUBE neural play emblem"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      width={size}
      height={size}
      className={`rounded-xl object-cover shrink-0 border border-slate-200/80 dark:border-indigo-500/30 ${className}`}
    />
  );
};
