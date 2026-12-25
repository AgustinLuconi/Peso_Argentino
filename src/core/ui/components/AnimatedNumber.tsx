import React, { useEffect, useRef, useState } from 'react';
import { clsx } from 'clsx';

export interface AnimatedNumberProps {
  readonly value: number;
  readonly format: (value: number) => string;
  readonly className?: string;
}

const DURATION_MS = 600;

/**
 * Cifra que recorre el camino hasta el nuevo valor y se marca en verde o rojo.
 * Solo se mueve cuando el dato cambia; al cargar aparece quieta.
 */
export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({ value, format, className }) => {
  const [shown, setShown] = useState(value);
  const [flash, setFlash] = useState<'up' | 'down' | null>(null);
  const previous = useRef(value);

  useEffect(() => {
    const from = previous.current;
    previous.current = value;
    if (from === value) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(value);
      return;
    }
    setFlash(value > from ? 'up' : 'down');
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / DURATION_MS);
      setShown(from + (value - from) * (1 - Math.pow(1 - t, 3)));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    const clear = setTimeout(() => setFlash(null), 1200);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(clear);
      setShown(value);
    };
  }, [value]);

  return (
    <span className={clsx('num rounded', flash === 'up' && 'flash-up', flash === 'down' && 'flash-down', className)}>
      {format(shown)}
    </span>
  );
};
