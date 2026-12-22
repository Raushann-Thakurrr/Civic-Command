import React from 'react';
import { IssueDomain } from '../types/civic';
import { DomainIcon } from './StatusText';

interface Props {
  domain: IssueDomain;
  caption?: string;
  imageUrl?: string;
  className?: string;
}

export const DomainEvidencePreview: React.FC<Props> = ({
  domain,
  caption,
  imageUrl,
  className = 'w-full h-28',
}) => {
  if (imageUrl) {
    return (
      <div className={`relative rounded-lg overflow-hidden bg-slate-100 border border-slate-200 ${className}`}>
        <img
          src={imageUrl}
          alt={caption || `${domain} evidence`}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        {caption && (
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/40 to-transparent px-2.5 py-1.5 text-[11px] text-white truncate">
            {caption}
          </div>
        )}
      </div>
    );
  }

  const theme: Record<IssueDomain, { bg: string; accent: string; stroke: string; label: string }> = {
    Waste: {
      bg: 'from-emerald-50 to-teal-100',
      accent: 'text-emerald-700',
      stroke: '#0D9468',
      label: 'Sanitation Record',
    },
    Drainage: {
      bg: 'from-sky-50 to-blue-100',
      accent: 'text-sky-700',
      stroke: '#0284C7',
      label: 'Drainage Channel',
    },
    Traffic: {
      bg: 'from-amber-50 to-orange-100',
      accent: 'text-amber-700',
      stroke: '#D97706',
      label: 'Road & Signal',
    },
    'Government Land': {
      bg: 'from-violet-50 to-indigo-100',
      accent: 'text-violet-700',
      stroke: '#6D28D9',
      label: 'Land Parcel',
    },
  };

  const t = theme[domain];

  return (
    <div
      className={`relative rounded-lg overflow-hidden bg-gradient-to-br ${t.bg} border border-slate-200/80 flex flex-col items-center justify-center p-2.5 text-center ${className}`}
    >
      <svg
        viewBox="0 0 180 90"
        className="absolute inset-0 w-full h-full opacity-25"
        aria-hidden="true"
        preserveAspectRatio="xMidYMid slice"
      >
        <path d="M0 70 Q45 48 90 64 T180 56 L180 90 L0 90 Z" fill={t.stroke} />
        <path d="M0 78 Q60 66 120 75 T180 70 L180 90 L0 90 Z" fill="#0C2340" opacity="0.25" />
        <rect x="24" y="34" width="18" height="36" fill={t.stroke} opacity="0.3" rx="2" />
        <rect x="48" y="22" width="22" height="48" fill={t.stroke} opacity="0.2" rx="2" />
        <rect x="122" y="28" width="24" height="42" fill={t.stroke} opacity="0.25" rx="2" />
      </svg>
      <div className={`relative z-10 w-8 h-8 rounded-full bg-white/90 flex items-center justify-center shadow-sm ${t.accent}`}>
        <DomainIcon domain={domain} className="w-4 h-4" />
      </div>
      <span className="relative z-10 text-[11px] font-medium text-slate-700 mt-1.5 line-clamp-1 max-w-full">
        {caption || t.label}
      </span>
    </div>
  );
};
