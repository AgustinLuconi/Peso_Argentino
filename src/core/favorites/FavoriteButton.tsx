import React from 'react';
import { Star } from 'lucide-react';
import { clsx } from 'clsx';
import { FavoriteKind, useFavorites } from './favorites';

/** Estrella para guardar un activo. Con `showLabel` también dice qué hace. */
export const FavoriteButton: React.FC<{
  kind: FavoriteKind;
  id: string;
  name: string;
  showLabel?: boolean;
  className?: string;
}> = ({ kind, id, name, showLabel = false, className }) => {
  const { isFavorite, toggle } = useFavorites(kind);
  const active = isFavorite(id);
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={showLabel ? undefined : `${name} en favoritos`}
      onClick={(e) => {
        // La fila entera abre la ficha
        e.stopPropagation();
        toggle(id);
      }}
      className={clsx(
        'inline-flex shrink-0 items-center justify-center gap-2 rounded-lg',
        showLabel ? 'h-9 px-3 border border-line text-sm font-medium hover:border-brand' : 'h-10 w-10 hover:bg-sunken',
        active ? 'text-ink' : 'text-faint hover:text-ink',
        className
      )}
    >
      <Star size={17} className={clsx(active && 'fill-sol text-sol')} aria-hidden />
      {showLabel && (active ? 'En favoritos' : 'Agregar a favoritos')}
    </button>
  );
};
