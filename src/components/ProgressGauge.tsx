import React from 'react';

interface RingProps {
  percent: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  label?: string;
}

export const CircularProgressRing: React.FC<RingProps> = ({
  percent,
  size = 132,
  strokeWidth = 12,
  color = '#1D63ED',
  label,
}) => {
  const clamped = Math.max(0, Math.min(100, percent));
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#E2E8F0"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={clamped >= 100 ? '#16A34A' : color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-300"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono font-bold text-2xl text-slate-900 tabular-nums leading-none">
          {clamped}%
        </span>
        {label && <span className="text-[11px] text-slate-500 mt-1">{label}</span>}
      </div>
    </div>
  );
};

export const SemiCircularGauge: React.FC<{ score: number; max?: number; caption: string }> = ({
  score,
  max = 100,
  caption,
}) => {
  const clamped = Math.max(0, Math.min(max, score));
  const r = 74;
  const halfCirc = Math.PI * r;
  const offset = halfCirc - (clamped / max) * halfCirc;
  const strokeColor = clamped >= 80 ? '#16A34A' : clamped >= 60 ? '#D97706' : '#DC2626';

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-[190px] h-[112px] flex items-end justify-center">
        <svg viewBox="0 0 180 100" className="w-full h-full overflow-visible">
          <path
            d="M 16 90 A 74 74 0 0 1 164 90"
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="14"
            strokeLinecap="round"
          />
          <path
            d="M 16 90 A 74 74 0 0 1 164 90"
            fill="none"
            stroke={strokeColor}
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={halfCirc}
            strokeDashoffset={offset}
            className="transition-[stroke-dashoffset] duration-300"
          />
        </svg>
        <div className="absolute bottom-2 text-center">
          <div className="font-mono font-bold text-3xl text-slate-900 tabular-nums leading-none">
            {clamped}
            <span className="text-base text-slate-400 font-medium"> / {max}</span>
          </div>
          <div className="text-xs font-semibold text-emerald-700 mt-1">{caption}</div>
        </div>
      </div>
    </div>
  );
};
