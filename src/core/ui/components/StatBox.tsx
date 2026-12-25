import React from 'react';
import { clsx } from 'clsx';

export interface StatBoxProps {
  label: string;
  primaryValue: React.ReactNode;
  secondaryValue?: React.ReactNode;
  footnote?: React.ReactNode;
  className?: string;
}

/** Dato destacado con su rótulo. */
export const StatBox: React.FC<StatBoxProps> = ({ label, primaryValue, secondaryValue, footnote, className }) => (
  <div className={clsx('app-card-surface p-4 sm:p-5 min-w-0', className)}>
    <span className="label">{label}</span>
    <div className="mt-1 flex items-baseline gap-2 flex-wrap num">
      <span className="text-xl font-semibold text-ink">{primaryValue}</span>
      {secondaryValue && <span className="text-sm font-medium text-brand">{secondaryValue}</span>}
    </div>
    {footnote && <p className="mt-1 text-xs text-muted">{footnote}</p>}
  </div>
);
