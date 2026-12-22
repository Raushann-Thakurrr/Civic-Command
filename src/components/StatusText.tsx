import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Construction,
  Droplets,
  LandPlot,
  Scale,
  SearchCheck,
  Trash2,
  TrafficCone,
} from 'lucide-react';
import { ComplaintStatus, IssueDomain, PriorityLevel } from '../types/civic';
import { useCivic } from '../context/CivicContext';
import { tr } from '../data/i18n/translate';

export const DomainIcon: React.FC<{ domain: IssueDomain; className?: string }> = ({
  domain,
  className = 'w-4 h-4',
}) => {
  switch (domain) {
    case 'Waste':
      return <Trash2 className={className} />;
    case 'Drainage':
      return <Droplets className={className} />;
    case 'Traffic':
      return <TrafficCone className={className} />;
    case 'Government Land':
      return <LandPlot className={className} />;
  }
};

export const DomainLabel: React.FC<{ domain: IssueDomain }> = ({ domain }) => {
  const { language } = useCivic();
  const colorMap: Record<IssueDomain, string> = {
    Waste: 'text-emerald-700',
    Drainage: 'text-sky-700',
    Traffic: 'text-amber-700',
    'Government Land': 'text-violet-700',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 font-medium text-xs whitespace-nowrap ${colorMap[domain]}`}>
      <DomainIcon domain={domain} className="w-3.5 h-3.5 shrink-0" />
      {tr(domain, language)}
    </span>
  );
};

export const StatusText: React.FC<{ status: ComplaintStatus }> = ({ status }) => {
  const { language } = useCivic();
  const map: Record<ComplaintStatus, { color: string; bg: string; icon: React.ReactNode }> = {
    Pending: {
      color: 'text-amber-800',
      bg: 'bg-amber-50 border-amber-200',
      icon: <Clock className="w-3.5 h-3.5 shrink-0" />,
    },
    'Under Review': {
      color: 'text-indigo-800',
      bg: 'bg-indigo-50 border-indigo-200',
      icon: <SearchCheck className="w-3.5 h-3.5 shrink-0" />,
    },
    Verified: {
      color: 'text-teal-800',
      bg: 'bg-teal-50 border-teal-200',
      icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
    },
    Assigned: {
      color: 'text-blue-800',
      bg: 'bg-blue-50 border-blue-200',
      icon: <Construction className="w-3.5 h-3.5 shrink-0" />,
    },
    'In Progress': {
      color: 'text-sky-800',
      bg: 'bg-sky-50 border-sky-200',
      icon: <Clock className="w-3.5 h-3.5 shrink-0" />,
    },
    Disputed: {
      color: 'text-rose-800',
      bg: 'bg-rose-50 border-rose-200',
      icon: <Scale className="w-3.5 h-3.5 shrink-0" />,
    },
    Resolved: {
      color: 'text-emerald-800',
      bg: 'bg-emerald-50 border-emerald-200',
      icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
    },
  };
  const cfg = map[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium whitespace-nowrap ${cfg.bg} ${cfg.color}`}
    >
      {cfg.icon}
      {tr(status, language)}
    </span>
  );
};

export const PriorityText: React.FC<{ priority: PriorityLevel }> = ({ priority }) => {
  const { language } = useCivic();
  const map: Record<PriorityLevel, string> = {
    Low: 'text-slate-600',
    Medium: 'text-amber-700',
    High: 'text-orange-700',
    Critical: 'text-rose-700 font-semibold',
  };
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap ${map[priority]}`}>
      {(priority === 'High' || priority === 'Critical') && <AlertTriangle className="w-3.5 h-3.5 shrink-0" />}
      {tr(priority, language)}
    </span>
  );
};
