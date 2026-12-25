import React, { useState } from 'react';
import { fixed } from '@core/utils/format';
import { CashFlowItem } from '../domain/BondDetail';
import { Calendar, TrendingUp } from 'lucide-react';

export interface CashFlowWaterfallChartProps {
  cashFlows: CashFlowItem[];
  nominalBonds: number;
}

export const CashFlowWaterfallChart: React.FC<CashFlowWaterfallChartProps> = ({
  cashFlows,
  nominalBonds,
}) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const chartHeight = 180;
  const chartWidth = 600;
  const paddingX = 35;
  const paddingY = 25;

  const displayFlows = cashFlows.filter((cf) => cf.status !== 'paid');

  const maxPayout = Math.max(
    ...displayFlows.map((cf) => (nominalBonds / 100) * cf.totalCashFlowUsd),
    10
  );

  const barSlotWidth = (chartWidth - paddingX * 2) / displayFlows.length;
  const barWidth = Math.min(32, Math.max(16, barSlotWidth - 12));

  const activeFlow = hoveredIndex !== null ? displayFlows[hoveredIndex] : null;

  return (
    <div className="space-y-4 bg-sunken p-4 sm:p-6 rounded-3xl border border-line">
      {/* Header with Title y Legend */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-3">
        <div className="flex items-center gap-2.5">
          <div>
            <h3 className="font-semibold text-base text-ink">
              Evolución gráfica del flujo de fondos proyectado (USD)
            </h3>
            <p className="text-muted text-xs">
              Cobro de amortización de capital y cupones de interés por período
            </p>
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 bg-card px-2.5 py-1 rounded-xl border border-line">
            <span className="h-2.5 w-2.5 rounded-full bg-brand inline-block"></span>
            <span className="label text-ink">Amortización capital</span>
          </div>
          <div className="flex items-center gap-1.5 bg-card px-2.5 py-1 rounded-xl border border-line">
            <span className="h-2.5 w-2.5 rounded-full bg-ink inline-block"></span>
            <span className="label text-ink">Cupón interés</span>
          </div>
        </div>
      </div>

      {/* Interactive Floating Hover Metric Strip */}
      <div className="h-14 flex items-center justify-between px-4 py-2 bg-card rounded-2xl border border-line transition-all duration-200">
        {activeFlow ? (
          <div className="w-full flex items-center justify-between text-xs duration-150">
            <div className="flex items-center gap-2">
              <Calendar size={14} className="text-brand" />
              <span className="font-semibold text-ink">
                Pago {activeFlow.paymentDate}
              </span>
              <span className="text-[11px] num px-2 py-0.5 rounded-full bg-brand/10 text-brand border border-brand/30">
                Residual: {fixed(activeFlow.remainingCapitalPercent, 1)}%
              </span>
            </div>

            <div className="flex items-center gap-4 num">
              <div>
                <span className="label text-faint mr-1.5">Amort:</span>
                <span className="font-semibold text-brand">
                  US$ {fixed((nominalBonds / 100) * activeFlow.amortizationAmountUsd, 2)}
                </span>
              </div>
              <div>
                <span className="label text-faint mr-1.5">Renta:</span>
                <span className="font-semibold text-ink">
                  US$ {fixed((nominalBonds / 100) * activeFlow.interestAmountUsd, 2)}
                </span>
              </div>
              <div className="pl-3 border-l border-line">
                <span className="label text-ink mr-1.5">Total:</span>
                <span className="font-semibold text-up text-sm">
                  US$ {fixed((nominalBonds / 100) * activeFlow.totalCashFlowUsd, 2)}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-xs text-muted flex items-center gap-2">
            <TrendingUp size={14} className="text-brand" />
            <span>Tocá una barra para ver el detalle de amortización y renta de cada vencimiento.</span>
          </div>
        )}
      </div>

      {/* SVG Bar Chart */}
      <div className="relative w-full h-[220px] pt-2 select-none overflow-x-auto">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="min-w-[640px] w-full h-full overflow-visible"
        >
          <defs>
            <linearGradient id="goldBarGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgb(var(--brand))" />
              <stop offset="100%" stopColor="rgb(var(--brand))" />
            </linearGradient>
            <linearGradient id="navyBarGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgb(var(--ink))" />
              <stop offset="100%" stopColor="rgb(var(--ink))" />
            </linearGradient>
          </defs>

          {/* Horizontal Reference Lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((frac, idx) => {
            const y = chartHeight - frac * (chartHeight - paddingY * 2) - paddingY;
            const value = frac * maxPayout;
            return (
              <g key={idx}>
                <line
                  x1={paddingX}
                  y1={y}
                  x2={chartWidth - paddingX}
                  y2={y}
                  stroke="rgb(var(--line))"
                  strokeDasharray="4 4"
                  strokeWidth="1"
                  className=""
                />
                <text
                  x={paddingX - 6}
                  y={y + 3}
                  textAnchor="end"
                  className="text-[11px] num fill-faint"
                >
                  ${fixed(value, 0)}
                </text>
              </g>
            );
          })}

          {/* Render Bars */}
          {displayFlows.map((cf, idx) => {
            const isHovered = hoveredIndex === idx;
            const x =
              paddingX +
              idx * barSlotWidth +
              (barSlotWidth - barWidth) / 2;

            const totalPayout = (nominalBonds / 100) * cf.totalCashFlowUsd;
            const amortPayout = (nominalBonds / 100) * cf.amortizationAmountUsd;
            const interestPayout = (nominalBonds / 100) * cf.interestAmountUsd;

            const totalHeight =
              (totalPayout / maxPayout) * (chartHeight - paddingY * 2);
            const amortHeight =
              (amortPayout / maxPayout) * (chartHeight - paddingY * 2);
            const interestHeight =
              (interestPayout / maxPayout) * (chartHeight - paddingY * 2);

            const yTotal = chartHeight - totalHeight - paddingY;
            const yAmort = chartHeight - amortHeight - paddingY;
            const yInterest = yTotal;

            return (
              <g
                key={idx}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                onClick={() => setHoveredIndex(idx)}
              >
                {/* Hit target area */}
                <rect
                  x={x - 4}
                  y={paddingY}
                  width={barWidth + 8}
                  height={chartHeight - paddingY * 2}
                  fill="transparent"
                />

                {/* Interest Bar */}
                <rect
                  x={x}
                  y={yInterest}
                  width={barWidth}
                  height={Math.max(2, interestHeight)}
                  fill="url(#navyBarGradient)"
                  rx="5"
                  className={`transition-all duration-200 ${
                    isHovered ? 'filter drop-shadow-md brightness-125' : 'opacity-95'
                  }`}
                />

                {/* Amortization Bar */}
                {amortHeight > 0 && (
                  <rect
                    x={x}
                    y={yAmort}
                    width={barWidth}
                    height={Math.max(2, amortHeight)}
                    fill="url(#goldBarGradient)"
                    rx="5"
                    className={`transition-all duration-200 ${
                      isHovered ? 'filter drop-shadow-md brightness-125' : 'opacity-95'
                    }`}
                  />
                )}

                {/* Amount text on top */}
                <text
                  x={x + barWidth / 2}
                  y={yTotal - 5}
                  textAnchor="middle"
                  className={`text-[11px] num font-semibold transition-colors ${
                    isHovered ? 'fill-brand text-xs' : 'fill-ink'
                  }`}
                >
                  ${fixed(totalPayout, 0)}
                </text>

                {/* Date Label */}
                <text
                  x={x + barWidth / 2}
                  y={chartHeight - 6}
                  textAnchor="middle"
                  className={`text-[11px] num font-semibold transition-colors ${
                    isHovered ? 'fill-brand font-semibold' : 'fill-faint'
                  }`}
                >
                  {cf.paymentDate.slice(3)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
