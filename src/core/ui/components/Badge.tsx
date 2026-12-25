import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export type BadgeVariant = 'neutral' | 'brand' | 'up' | 'down' | 'warn' | 'outline';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  children: React.ReactNode;
}

const VARIANTS = {
  neutral: 'bg-sunken text-muted',
  brand: 'bg-brand/10 text-brand',
  up: 'bg-up/10 text-up',
  down: 'bg-down/10 text-down',
  warn: 'bg-warn/10 text-warn',
  outline: 'border border-line text-muted',
} as const satisfies Record<BadgeVariant, string>;

export const Badge: React.FC<BadgeProps> = ({ variant = 'neutral', children, className, ...props }) => (
  <span
    className={twMerge(
      clsx(
        'inline-flex w-fit shrink-0 items-center gap-1 rounded px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        VARIANTS[variant],
        className
      )
    )}
    {...props}
  >
    {children}
  </span>
);
