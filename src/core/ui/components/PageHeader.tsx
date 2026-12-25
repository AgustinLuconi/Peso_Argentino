import React from 'react';

export interface PageHeaderProps {
  title: React.ReactNode;
  subtitle: React.ReactNode;
  actions?: React.ReactNode;
}

/** Encabezado único de todos los módulos. Va sobre el fondo, sin tarjeta. */
export const PageHeader: React.FC<PageHeaderProps> = ({ title, subtitle, actions }) => (
  <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pt-1 sm:pt-3">
    <div className="min-w-0">
      <h1>{title}</h1>
      <p className="mt-2 max-w-[80ch] text-sm sm:text-[15px] leading-relaxed text-muted">{subtitle}</p>
    </div>
    {actions && <div className="flex items-center gap-2 flex-wrap shrink-0">{actions}</div>}
  </header>
);
