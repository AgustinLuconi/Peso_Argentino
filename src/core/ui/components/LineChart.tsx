import React, { useLayoutEffect, useRef, useState } from 'react';

export interface LineChartPoint {
  readonly label: string;
  readonly value: number;
}

export interface LineChartBand {
  readonly from: number;
  readonly to: number;
  readonly className: string;
}

export interface LineChartProps {
  readonly points: readonly LineChartPoint[];
  readonly format: (value: number) => string;
  readonly ariaLabel: string;
  /** Punto señalado; el dueño muestra su detalle. */
  readonly activeIndex: number;
  readonly onActiveChange: (index: number) => void;
  readonly bands?: readonly LineChartBand[];
  readonly height?: number;
  readonly min?: number;
  /** Ancho reservado para los valores del eje. */
  readonly axisWidth?: number;
}

const niceStep = (range: number): number => {
  const raw = range / 4;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag;
};

/**
 * Línea con eje, zonas y cursor. Mide su ancho real, así el texto nunca se deforma.
 * Al cambiar los puntos, la línea se vuelve a dibujar.
 */
export const LineChart: React.FC<LineChartProps> = ({
  points,
  format,
  ariaLabel,
  activeIndex,
  onActiveChange,
  bands = [],
  height = 260,
  min,
  axisWidth = 44,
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

  const values = points.map((p) => p.value);
  const lo = min ?? Math.min(...values);
  const hi = Math.max(...values);
  const step = niceStep(hi - lo || 1);
  const yMin = Math.floor(lo / step) * step;
  const yMax = Math.ceil((hi + step * 0.15) / step) * step;
  const ticks = Array.from({ length: Math.round((yMax - yMin) / step) + 1 }, (_, i) => yMin + i * step);

  const left = axisWidth;
  const right = 12;
  const top = 10;
  const bottom = 28;
  const plotW = Math.max(0, width - left - right);
  const plotH = height - top - bottom;
  const x = (i: number) => left + (points.length > 1 ? (i / (points.length - 1)) * plotW : plotW / 2);
  const y = (v: number) => top + plotH - ((v - yMin) / (yMax - yMin)) * plotH;

  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join('');
  const active = points[activeIndex];
  const labelEvery = Math.max(1, Math.ceil(points.length / Math.max(2, Math.floor(plotW / 64))));
  const seriesKey = `${points.length}-${points[0]?.label}-${points[0]?.value}`;

  const move = (clientX: number) => {
    const rect = boxRef.current?.getBoundingClientRect();
    if (!rect || plotW <= 0) return;
    const i = Math.round(((clientX - rect.left - left) / plotW) * (points.length - 1));
    onActiveChange(Math.min(points.length - 1, Math.max(0, i)));
  };

  return (
    <div
      ref={boxRef}
      role="img"
      aria-label={ariaLabel}
      tabIndex={0}
      style={{ height, touchAction: 'pan-y' }}
      className="rounded-lg"
      onPointerMove={(e) => move(e.clientX)}
      onPointerDown={(e) => move(e.clientX)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') onActiveChange(Math.max(0, activeIndex - 1));
        if (e.key === 'ArrowRight') onActiveChange(Math.min(points.length - 1, activeIndex + 1));
      }}
    >
      {width > 0 && (
        <svg width={width} height={height} className="block num" aria-hidden>
          {bands.map((b) => {
            const a = Math.min(yMax, b.to);
            const c = Math.max(yMin, b.from);
            return a > c ? (
              <rect key={b.from} x={left} width={plotW} y={y(a)} height={y(c) - y(a)} className={b.className} />
            ) : null;
          })}
          {ticks.map((t) => (
            <g key={t}>
              <line x1={left} x2={left + plotW} y1={y(t)} y2={y(t)} className="stroke-line" />
              <text x={left - 8} y={y(t) + 4} textAnchor="end" className="fill-faint text-[11px]">
                {format(t)}
              </text>
            </g>
          ))}
          {points.map((p, i) =>
            i % labelEvery === 0 || i === points.length - 1 ? (
              i !== points.length - 1 && points.length - 1 - i < labelEvery ? null : (
                <text
                  key={i}
                  x={x(i)}
                  y={height - 8}
                  textAnchor={i === points.length - 1 ? 'end' : i === 0 ? 'start' : 'middle'}
                  className={`text-[11px] ${i === activeIndex ? 'fill-ink font-semibold' : 'fill-faint'}`}
                >
                  {p.label}
                </text>
              )
            ) : null
          )}
          <g key={seriesKey}>
            <path
              d={`${line}L${x(points.length - 1)} ${top + plotH}L${x(0)} ${top + plotH}Z`}
              className="fill-brand/10 fade-late"
            />
            <path
              d={line}
              pathLength={1}
              fill="none"
              strokeWidth="2"
              strokeLinejoin="round"
              className="stroke-brand draw-line"
            />
          </g>
          {active && (
            <g
              className="transition-transform duration-200 ease-out"
              style={{ transform: `translate(${x(activeIndex)}px, 0)` }}
            >
              <line y1={top} y2={top + plotH} className="stroke-brand/30" />
              <circle cy={y(active.value)} r="5" strokeWidth="2" className="fill-brand stroke-card" />
            </g>
          )}
        </svg>
      )}
    </div>
  );
};
