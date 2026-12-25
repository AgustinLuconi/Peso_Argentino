import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'outline' | 'ghost';
  size?: 'sm' | 'md';
  icon?: React.ReactNode;
  loading?: boolean;
}

const VARIANTS = {
  primary: 'bg-brand text-on-brand hover:bg-brand/90',
  outline: 'bg-card border border-line text-ink hover:border-brand hover:text-brand',
  ghost: 'text-muted hover:bg-sunken hover:text-ink',
} as const;

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  icon,
  loading = false,
  children,
  className,
  disabled,
  ...props
}) => (
  <button
    className={twMerge(
      clsx(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium select-none whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed',
        size === 'sm' ? 'h-9 px-3 text-[13px]' : 'h-10 px-4 text-sm',
        VARIANTS[variant],
        className
      )
    )}
    disabled={disabled || loading}
    {...props}
  >
    {loading ? <Loader2 size={15} className="animate-spin shrink-0" /> : icon && <span className="shrink-0">{icon}</span>}
    {children}
  </button>
);
