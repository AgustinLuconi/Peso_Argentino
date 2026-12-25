import React from 'react';
import { clsx } from 'clsx';

export interface TrendIndicatorProps {
  value: number;
  suffix?: string;
  decimals?: number;
  className?: string;
  size?: 'sm' | 'md';
  /** Para datos en los que bajar es buena noticia, como el riesgo país o la inflación. */
  lowerIsBetter?: boolean;
}

/** Variación con signo. El triángulo acompaña al color para no depender solo de él. */
export const TrendIndicator: React.FC<TrendIndicatorProps> = ({
  value,
  suffix = '%',
  decimals = 2,
  className,
  size = 'md',
  lowerIsBetter = false,
}) => {
  const direction = value > 0.0001 ? 'up' : value < -0.0001 ? 'down' : 'flat';
  const formatted = Math.abs(value).toLocaleString('es-AR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  return (
    <span
      className={clsx(
        'num inline-flex items-center gap-1 font-medium whitespace-nowrap',
        size === 'sm' ? 'text-xs' : 'text-[13px]',
        direction !== 'flat' && ((direction === 'up') !== lowerIsBetter ? 'text-up' : 'text-down'),
        direction === 'flat' && 'text-faint',
        className
      )}
    >
      {direction !== 'flat' && (
        <svg width="8" height="7" viewBox="0 0 8 7" aria-hidden className={direction === 'down' ? 'rotate-180' : ''}>
          <path d="M4 0 8 7H0z" fill="currentColor" />
        </svg>
      )}
      {direction === 'up' ? '+' : direction === 'down' ? '−' : ''}
      {formatted}
      {suffix}
    </span>
  );
};
