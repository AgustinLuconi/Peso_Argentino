import React, { useLayoutEffect, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { fixed } from '@core/utils/format';

export interface CurvePoint {
  readonly id: string;
  readonly x: number;
  readonly y: number;
}

export interface CurveSeries {
  readonly name: string;
  readonly tone: 'brand' | 'sol';
  readonly points: readonly CurvePoint[];
}

export interface YieldCurveChartProps {
  readonly series: readonly CurveSeries[];
  readonly xLabel: string;
  readonly formatX: (value: number) => string;
  readonly selectedId: string;
  readonly onSelect: (id: string) => void;
  readonly ariaLabel: string;
}

const HEIGHT = 300;
const PAD = { top: 26, right: 26, bottom: 44, left: 48 } as const;
const TONES = {
  brand: { stroke: 'stroke-brand', fill: 'fill-brand', dot: 'bg-brand' },
  sol: { stroke: 'stroke-sol', fill: 'fill-sol', dot: 'bg-sol' },
} as const;

const niceStep = (range: number, count: number): number => {
  const raw = range / count || 1;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag;
};

const ticksFor = (min: number, max: number, count: number): number[] => {
  const step = niceStep(max - min, count);
  const start = Math.floor(min / step) * step;
  const end = Math.ceil(max / step) * step;
  return Array.from({ length: Math.round((end - start) / step) + 1 }, (_, i) => start + i * step);
};

/** Curva de rendimientos: plazo en horizontal, tasa en vertical. Cada punto se puede elegir. */
export const YieldCurveChart: React.FC<YieldCurveChartProps> = ({
  series,
  xLabel,
  formatX,
  selectedId,
  onSelect,
  ariaLabel,
}) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  const all = series.flatMap((s) => s.points);
  if (all.length === 0) return null;

  const xs = all.map((p) => p.x);
  const ys = all.map((p) => p.y);
  const yTicks = ticksFor(Math.min(...ys), Math.max(...ys), 4);
  const yMin = yTicks[0];
  const yMax = yTicks[yTicks.length - 1];
  const xMax = Math.max(...xs) * 1.04;
  const plotW = Math.max(0, width - PAD.left - PAD.right);
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const x = (v: number) => PAD.left + (v / xMax) * plotW;
  const y = (v: number) => PAD.top + plotH - ((v - yMin) / (yMax - yMin || 1)) * plotH;
  const xTicks = ticksFor(0, xMax, width < 480 ? 3 : 6).filter((t) => t <= xMax);
  const yStep = yTicks[1] - yTicks[0];
  const decimals = yStep < 0.1 ? 2 : yStep < 1 ? 1 : 0;

  // Etiquetas sin superponerse: la elegida siempre; las demás, si entran
  const placed: { left: number; right: number; y: number }[] = [];
  const labels = [...all]
    .sort((a, b) => Number(b.id === selectedId) - Number(a.id === selectedId))
    .flatMap((p) => {
      const half = p.id.length * 3.8 + 4;
      const cx = Math.min(Math.max(x(p.x), PAD.left + half), width - half);
      const box = { left: cx - half, right: cx + half, y: y(p.y) - 14 };
      if (placed.some((o) => box.left < o.right && box.right > o.left && Math.abs(box.y - o.y) < 14)) return [];
      placed.push(box);
      return [{ id: p.id, x: cx, y: box.y }];
    });

  return (
    <div>
      {series.length > 1 && (
        <ul className="mb-2 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
          {series.map((s) => (
            <li key={s.name} className="flex items-center gap-2">
              <span className={clsx('h-2.5 w-2.5 rounded-full', TONES[s.tone].dot)} /> {s.name}
            </li>
          ))}
        </ul>
      )}
      <div ref={boxRef} role="group" aria-label={ariaLabel} style={{ height: HEIGHT }}>
        {width > 0 && (
          <svg width={width} height={HEIGHT} className="block num">
            {yTicks.map((t) => (
              <g key={t}>
                <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} className="stroke-line" />
                <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" className="fill-faint text-[11px]">
                  {fixed(t, decimals)}%
                </text>
              </g>
            ))}
            {xTicks.map((t) => (
              <text key={t} x={x(t)} y={HEIGHT - PAD.bottom + 18} textAnchor="middle" className="fill-faint text-[11px]">
                {formatX(t)}
              </text>
            ))}
            <text x={PAD.left + plotW / 2} y={HEIGHT - 6} textAnchor="middle" className="fill-muted text-[11px]">
              {xLabel}
            </text>
            {series.map((s) => {
              const sorted = [...s.points].sort((a, b) => a.x - b.x);
              return (
                <path
                  key={s.name}
                  d={sorted.map((p, i) => `${i ? 'L' : 'M'}${x(p.x).toFixed(1)} ${y(p.y).toFixed(1)}`).join('')}
                  pathLength={1}
                  fill="none"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  className={clsx(TONES[s.tone].stroke, 'draw-line')}
                />
              );
            })}
            {series.map((s) =>
              s.points.map((p) => (
                <g
                  key={p.id}
                  role="button"
                  tabIndex={0}
                  aria-pressed={p.id === selectedId}
                  aria-label={`${p.id}, ${fixed(p.y, 2)}%`}
                  className="cursor-pointer"
                  onClick={() => onSelect(p.id)}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter' && e.key !== ' ') return;
                    e.preventDefault();
                    onSelect(p.id);
                  }}
                >
                  <circle cx={x(p.x)} cy={y(p.y)} r="16" fill="transparent" />
                  <circle
                    cx={x(p.x)}
                    cy={y(p.y)}
                    r={p.id === selectedId ? 7 : 4.5}
                    strokeWidth="2"
                    className={clsx(TONES[s.tone].fill, p.id === selectedId ? 'stroke-ink' : 'stroke-card')}
                  />
                </g>
              ))
            )}
            {labels.map((l) => (
              <text
                key={l.id}
                x={l.x}
                y={l.y}
                textAnchor="middle"
                className={clsx(
                  'pointer-events-none text-[11px]',
                  l.id === selectedId ? 'fill-ink font-semibold' : 'fill-muted'
                )}
              >
                {l.id}
              </text>
            ))}
          </svg>
        )}
      </div>
    </div>
  );
};
