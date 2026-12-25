import React, { useLayoutEffect, useRef, useState } from 'react';
import { clsx } from 'clsx';

export interface SegmentedOption<T extends string> {
  readonly id: T;
  readonly label: React.ReactNode;
}

export interface SegmentedProps<T extends string> {
  readonly options: readonly SegmentedOption<T>[];
  readonly value: T;
  readonly onChange: (id: T) => void;
  readonly label: string;
  readonly className?: string;
}

/** Selector de una opción. El fondo activo se desliza hasta la opción elegida. */
export function Segmented<T extends string>({ options, value, onChange, label, className }: SegmentedProps<T>) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [thumb, setThumb] = useState<{ left: number; width: number } | null>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const measure = () => {
      const el = root.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (el) setThumb({ left: el.offsetLeft, width: el.offsetWidth });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    return () => ro.disconnect();
  }, [value, options.length]);

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label={label}
      className={clsx(
        'relative inline-flex max-w-full overflow-x-auto no-scrollbar p-0.5 bg-sunken border border-line rounded-lg',
        className
      )}
    >
      {thumb && (
        <span
          aria-hidden
          className="absolute top-0.5 bottom-0.5 left-0 rounded bg-brand transition-[transform,width] duration-300 ease-out"
          style={{ width: thumb.width, transform: `translateX(${thumb.left}px)` }}
        />
      )}
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={o.id === value}
          onClick={() => onChange(o.id)}
          className={clsx(
            'relative h-8 px-3 rounded text-[13px] font-medium whitespace-nowrap',
            o.id === value ? 'text-on-brand' : 'text-muted hover:text-ink'
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
