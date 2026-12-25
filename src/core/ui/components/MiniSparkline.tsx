import React from 'react';
import { clsx } from 'clsx';

export interface MiniSparklineProps {
  data: number[];
  height?: number;
  className?: string;
}

const W = 100;

export const MiniSparkline: React.FC<MiniSparklineProps> = ({ data, height = 28, className }) => {
  if (!data || data.length < 2) return null;

  const min = Math.min(...data);
  const range = Math.max(...data) - min || 1;
  const d = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * W;
      const y = height - 2 - ((v - min) / range) * (height - 4);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join('');
  const rising = data[data.length - 1] >= data[0];

  return (
    <svg
      viewBox={`0 0 ${W} ${height}`}
      preserveAspectRatio="none"
      aria-hidden
      className={clsx('w-full overflow-visible', rising ? 'text-up' : 'text-down', className)}
      style={{ height }}
    >
      <path d={`${d}V${height}H0Z`} fill="currentColor" opacity="0.1" className="fade-late" />
      <path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
};
