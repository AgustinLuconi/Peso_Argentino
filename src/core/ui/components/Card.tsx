import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** `flat` se usa dentro de otra tarjeta: sin borde, con fondo hundido. */
  variant?: 'default' | 'flat';
  children: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({ variant = 'default', children, className, ...props }) => (
  <div
    className={twMerge(
      clsx(
        'relative p-4 sm:p-6 min-w-0',
        variant === 'default' ? 'app-card-surface' : 'bg-sunken rounded-xl',
        className
      )
    )}
    {...props}
  >
    {children}
  </div>
);
