import React from 'react';

/** Roseta de guilloché, la trama de seguridad de los billetes. */
const rosette = (amplitude: number, lobes: number, phase: number): string => {
  const steps = 240;
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const r = 30 + amplitude * Math.cos(lobes * t + phase);
    d += `${i === 0 ? 'M' : 'L'}${(48 + r * Math.cos(t)).toFixed(1)} ${(48 + r * Math.sin(t)).toFixed(1)}`;
  }
  return d;
};

const PATHS = [0, 1, 2, 3].map((i) => rosette(14, 8, (i * Math.PI) / 4));

export const Loader: React.FC<{ label: string }> = ({ label }) => (
  <div role="status" className="flex flex-col items-center justify-center gap-4 min-h-[60vh] text-center">
    <svg viewBox="0 0 96 96" width="72" height="72" className="guilloche text-brand" aria-hidden>
      {PATHS.map((d, i) => (
        <path
          key={i}
          d={d}
          pathLength={1}
          fill="none"
          stroke="currentColor"
          strokeWidth="0.9"
          style={{ animationDelay: `${i * 110}ms` }}
        />
      ))}
    </svg>
    <p className="text-sm text-muted">{label}</p>
  </div>
);
