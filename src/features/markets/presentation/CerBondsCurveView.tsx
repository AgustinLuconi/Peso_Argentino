import React, { useState, useMemo } from 'react';
import { decimal, fixed } from '@core/utils/format';
import { Card } from '@core/ui/components/Card';
import { Badge } from '@core/ui/components/Badge';
import { PageHeader } from '@core/ui/components/PageHeader';
import { TrendingUp, ShieldCheck } from 'lucide-react';

export interface CerBondItem {
  ticker: string;
  name: string;
  type: 'BONO CER' | 'LEFI / TASA FIJA';
  maturityYear: number;
  maturityDate: string;
  lastPrice: number; // En ARS
  realYield: number; // Tasa Real sobre CER (% anual)
  parity: number; // Paridad (%)
  spreadInflation: number; // Spread sobre inflación en p.p.
  modifiedDuration: number;
}

export const CER_BONDS_DATA: CerBondItem[] = [
  {
    ticker: 'TX26',
    name: 'Bonos del Tesoro Ajustables por CER 2026',
    type: 'BONO CER',
    maturityYear: 2026,
    maturityDate: '09/11/2026',
    lastPrice: 194.5,
    realYield: 6.85,
    parity: 96.2,
    spreadInflation: 6.85,
    modifiedDuration: 1.6,
  },
  {
    ticker: 'TZX26',
    name: 'Bono Cero Cupón Ajustable por CER 2026',
    type: 'BONO CER',
    maturityYear: 2026.5,
    maturityDate: '30/06/2026',
    lastPrice: 182.0,
    realYield: 7.20,
    parity: 95.8,
    spreadInflation: 7.20,
    modifiedDuration: 1.3,
  },
  {
    ticker: 'TZX27',
    name: 'Bono Cero Cupón Ajustable por CER 2027',
    type: 'BONO CER',
    maturityYear: 2027,
    maturityDate: '30/06/2027',
    lastPrice: 164.2,
    realYield: 8.45,
    parity: 94.1,
    spreadInflation: 8.45,
    modifiedDuration: 2.2,
  },
  {
    ticker: 'TX28',
    name: 'Bonos del Tesoro Ajustables por CER 2028',
    type: 'BONO CER',
    maturityYear: 2028,
    maturityDate: '09/11/2028',
    lastPrice: 178.5,
    realYield: 9.10,
    parity: 92.5,
    spreadInflation: 9.10,
    modifiedDuration: 3.4,
  },
  {
    ticker: 'TZX28',
    name: 'Bono Cero Cupón Ajustable por CER 2028',
    type: 'BONO CER',
    maturityYear: 2028.5,
    maturityDate: '15/12/2028',
    lastPrice: 151.0,
    realYield: 9.60,
    parity: 91.2,
    spreadInflation: 9.60,
    modifiedDuration: 3.7,
  },
  {
    ticker: 'DICP',
    name: 'Bono Discount en Pesos con CER 2033',
    type: 'BONO CER',
    maturityYear: 2033,
    maturityDate: '31/12/2033',
    lastPrice: 4250.0,
    realYield: 10.85,
    parity: 88.4,
    spreadInflation: 10.85,
    modifiedDuration: 5.6,
  },
  {
    ticker: 'PARP',
    name: 'Bono Par en Pesos con CER 2038',
    type: 'BONO CER',
    maturityYear: 2038,
    maturityDate: '31/12/2038',
    lastPrice: 2890.0,
    realYield: 11.40,
    parity: 79.5,
    spreadInflation: 11.40,
    modifiedDuration: 8.2,
  },
];

export const CerBondsCurveView: React.FC = () => {
  const [selectedTicker, setSelectedTicker] = useState<string>('TX26');

  const selectedBond = useMemo(() => {
    return CER_BONDS_DATA.find((b) => b.ticker === selectedTicker) || CER_BONDS_DATA[0];
  }, [selectedTicker]);

  // SVG Chart Setup
  const svgWidth = 850;
  const svgHeight = 240;
  const padLeft = 60;
  const padRight = 50;
  const padTop = 30;
  const padBottom = 45;

  const chartInnerWidth = svgWidth - padLeft - padRight;
  const chartInnerHeight = svgHeight - padTop - padBottom;

  const minYear = 2025.5;
  const maxYear = 2039;
  const yearRange = maxYear - minYear;

  const minYield = 5.0;
  const maxYield = 13.0;
  const yieldRange = maxYield - minYield;

  const points = CER_BONDS_DATA.map((b) => {
    const x = padLeft + ((b.maturityYear - minYear) / yearRange) * chartInnerWidth;
    const y = padTop + chartInnerHeight - ((b.realYield - minYield) / yieldRange) * chartInnerHeight;
    return { ...b, x, y };
  });

  const pathD = points.reduce((acc, pt, idx) => {
    return idx === 0 ? `M ${pt.x},${pt.y}` : `${acc} L ${pt.x},${pt.y}`;
  }, '');

  const areaD = `${pathD} L ${points[points.length - 1].x},${padTop + chartInnerHeight} L ${points[0].x},${padTop + chartInnerHeight} Z`;

  return (
    <div className="space-y-6 animate-page-enter">
      {/* Header Banner */}
      <PageHeader
        title="Bonos en pesos y CER"
        subtitle="Rendimiento real por encima de la inflación, según el plazo."
        actions={
          <div className="lg:text-right">
            <p className="label">Tasa real promedio</p>
            <p className="num text-xl font-semibold">CER + 8,9%</p>
            <p className="num text-xs text-muted">Ajusta por el IPC</p>
          </div>
        }
      />

      {/* SVG Real Yield Curve Chart */}
      <Card className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-3">
          <div>
            <h3 className="font-semibold flex items-center gap-2">
              <TrendingUp size={18} className="text-brand" />
              Curva de tasa real (TIR % sobre inflación vs vencimiento)
            </h3>
            <p className="text-muted text-xs">
              Rendimiento neto real asegurado sobre el coeficiente de estabilización de referencia (CER)
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-brand font-semibold">
            <span className="w-2.5 h-2.5 rounded-full bg-brand inline-block"></span>
            Curva CER real positiva
          </div>
        </div>

        <div className="relative overflow-x-auto bg-card p-3 rounded-2xl border border-line">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="min-w-[720px] w-full h-60 sm:h-64 select-none overflow-visible"
          >
            <defs>
              <linearGradient id="cerGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgb(var(--brand))" stopOpacity="0.3" />
                <stop offset="100%" stopColor="rgb(var(--brand))" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Grid horizontal lines */}
            {[5, 7, 9, 11, 13].map((val) => {
              const yVal = padTop + chartInnerHeight - ((val - minYield) / yieldRange) * chartInnerHeight;
              return (
                <g key={val}>
                  <line
                    x1={padLeft}
                    y1={yVal}
                    x2={svgWidth - padRight}
                    y2={yVal}
                    stroke="rgb(var(--line))"
                    strokeDasharray="4 4"
                    strokeWidth="1"
                  />
                  <text
                    x={padLeft - 10}
                    y={yVal + 4}
                    textAnchor="end"
                    className="text-[11px] fill-muted font-semibold"
                  >
                    CER+{decimal(val)}%
                  </text>
                </g>
              );
            })}

            {/* Year Grid */}
            {[2026, 2027, 2028, 2030, 2033, 2038].map((yr) => {
              const xVal = padLeft + ((yr - minYear) / yearRange) * chartInnerWidth;
              return (
                <g key={yr}>
                  <line
                    x1={xVal}
                    y1={padTop}
                    x2={xVal}
                    y2={padTop + chartInnerHeight}
                    stroke="rgb(var(--line))"
                    strokeWidth="1"
                  />
                  <text
                    x={xVal}
                    y={padTop + chartInnerHeight + 20}
                    textAnchor="middle"
                    className="text-[11px] fill-muted font-semibold"
                  >
                    {yr}
                  </text>
                </g>
              );
            })}

            {/* Gradient Area */}
            <path d={areaD} fill="url(#cerGradient)" />

            {/* Main CER Curve Line */}
            <path
              d={pathD}
              fill="none"
              stroke="rgb(var(--brand))"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Points */}
            {points.map((pt) => {
              const isSelected = pt.ticker === selectedTicker;
              return (
                <g
                  key={pt.ticker}
                  onClick={() => setSelectedTicker(pt.ticker)}
                  className="cursor-pointer group"
                >
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? '6.5' : '4.5'}
                    fill={isSelected ? 'rgb(var(--brand))' : 'rgb(var(--up))'}
                    stroke="rgb(var(--card))"
                    strokeWidth="2"
                    className="transition-transform"
                  />
                  <text
                    x={pt.x}
                    y={pt.y - 10}
                    textAnchor="middle"
                    className={`text-[11px] font-semibold ${
                      isSelected ? 'fill-brand font-semibold text-xs' : 'fill-ink'
                    }`}
                  >
                    {pt.ticker}: +{decimal(pt.realYield)}%
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </Card>

      {/* Selected CER Bond Sheet y Full Table */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 bg-card p-5 rounded-2xl border border-line space-y-4">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-semibold text-base text-ink">
                  {selectedBond.ticker}
                </h4>
                <Badge variant="up">
                  CER + {decimal(selectedBond.realYield)}%
                </Badge>
              </div>
              <p className="text-xs text-muted truncate">
                {selectedBond.name}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 bg-sunken rounded-xl">
                <span className="text-[11px] text-faint block">Tasa real neta</span>
                <span className="text-base font-semibold text-brand">+{decimal(selectedBond.realYield)}%</span>
              </div>
              <div className="p-2.5 bg-sunken rounded-xl">
                <span className="text-[11px] text-faint block">Paridad</span>
                <span className="text-base font-semibold text-ink">{decimal(selectedBond.parity)}%</span>
              </div>
              <div className="p-2.5 bg-sunken rounded-xl">
                <span className="text-[11px] text-faint block">Vencimiento</span>
                <span className="text-xs font-semibold text-ink">{selectedBond.maturityDate}</span>
              </div>
              <div className="p-2.5 bg-sunken rounded-xl">
                <span className="text-[11px] text-faint block">Duración</span>
                <span className="text-base font-semibold text-ink">{selectedBond.modifiedDuration} años</span>
              </div>
            </div>

            <div className="p-3 bg-brand/10 border border-brand/30 rounded-xl text-xs text-brand flex items-start gap-2">
              <ShieldCheck size={16} className="text-brand shrink-0 mt-0.5" />
              <span>
                Este título ajusta su capital diariamente por el coeficiente CER (INDEC). Garantiza cobertura total de inflación más una tasa adicional de <strong>+{decimal(selectedBond.realYield)}% anual</strong>.
              </span>
            </div>
          </div>
        </div>

        {/* Full Table */}
        <div className="lg:col-span-2 bg-card p-5 rounded-2xl border border-line space-y-3">
          <div className="border-b border-line pb-3">
            <h4 className="font-semibold text-sm text-ink">
              Cuadro integral de títulos ajustables por CER
            </h4>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-[700px] w-full text-left text-xs">
              <thead>
                <tr className="border-b border-line text-[11px] text-faint">
                  <th className="pb-2">Ticker</th>
                  <th className="pb-2">Tipo</th>
                  <th className="pb-2">Vencimiento</th>
                  <th className="pb-2">TIR real (%)</th>
                  <th className="pb-2">Paridad (%)</th>
                  <th className="pb-2">Duración</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {CER_BONDS_DATA.map((b) => {
                  const isSel = selectedTicker === b.ticker;
                  return (
                    <tr
                      key={b.ticker}
                      onClick={() => setSelectedTicker(b.ticker)}
                      className={`cursor-pointer transition-colors ${
                        isSel ? 'bg-brand/10 font-semibold' : 'hover:bg-sunken'
                      }`}
                    >
                      <td className="py-2.5 font-semibold text-ink">{b.ticker}</td>
                      <td className="py-2.5">
                        <Badge variant="neutral">
                          {b.type}
                        </Badge>
                      </td>
                      <td className="py-2.5 text-muted">{b.maturityDate}</td>
                      <td className="py-2.5 text-brand font-semibold">CER + {fixed(b.realYield, 2)}%</td>
                      <td className="py-2.5 text-ink">{fixed(b.parity, 1)}%</td>
                      <td className="py-2.5 text-faint">{b.modifiedDuration} años</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
