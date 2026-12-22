import React from 'react';

interface LogoProps {
  dark?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const CivicBrandLogo: React.FC<LogoProps> = ({ dark = false, size = 'md' }) => {
  const iconSize = size === 'sm' ? 32 : size === 'lg' ? 52 : 38;
  const textClass =
    size === 'sm'
      ? 'text-base'
      : size === 'lg'
        ? 'text-3xl'
        : 'text-lg';

  return (
    <div className="flex items-center gap-2.5 select-none shrink-0">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="ccPinGrad" x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#1D4ED8" />
          </linearGradient>
          <linearGradient id="ccLeafGrad" x1="10" y1="40" x2="54" y2="26" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#16A34A" />
            <stop offset="100%" stopColor="#4ADE80" />
          </linearGradient>
        </defs>
        <path
          d="M32 6C19.85 6 10 15.85 10 28C10 43.2 28.4 56.1 30.8 57.7C31.52 58.18 32.48 58.18 33.2 57.7C35.6 56.1 54 43.2 54 28C54 15.85 44.15 6 32 6Z"
          fill="url(#ccPinGrad)"
        />
        <circle cx="32" cy="27" r="10.5" fill="#FFFFFF" fillOpacity="0.96" />
        <path
          d="M25 27.5C25 23.6 28.1 20.5 32 20.5C35.9 20.5 39 23.6 39 27.5"
          stroke="#1D4ED8"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="32" cy="27.5" r="3" fill="#0D9468" />
        <path
          d="M8 46C18 46 27 40 34 33C38 40 30 51 17 53C12 53.7 8 50 8 46Z"
          fill="url(#ccLeafGrad)"
        />
        <path
          d="M56 44C46 44 37 39 32 33C30 41 37 51 49 52C53.5 52.3 56 48.2 56 44Z"
          fill="#22C55E"
          fillOpacity="0.9"
        />
      </svg>
      <div className="leading-none">
        <div
          className={`font-display font-bold tracking-tight whitespace-nowrap ${textClass} ${
            dark ? 'text-white' : 'text-[#0C2340]'
          }`}
        >
          Civic Command
        </div>
      </div>
    </div>
  );
};
