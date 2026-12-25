import React from 'react';
import { Card } from '@core/ui/components/Card';

const PILLARS = [
  {
    title: 'Emisión cero',
    text: 'Sin emisión por déficit fiscal ni por pasivos remunerados del BCRA, que pasaron a letras del Tesoro (LEFI).',
  },
  {
    title: 'Ancla fiscal',
    text: 'Superávit financiero mensual en base caja, con recorte del gasto primario y de las transferencias discrecionales.',
  },
  {
    title: 'Acumulación de reservas',
    text: 'Compras de divisas en el mercado oficial y liquidaciones del agro y la energía.',
  },
] as const;

export const ExecutiveSummaryCard: React.FC = () => (
  <Card className="h-full">
    <h2>El régimen monetario</h2>
    <p className="mt-0.5 text-[13px] text-muted">Los tres pilares de la fase 2</p>
    <dl className="mt-4 divide-y divide-line">
      {PILLARS.map((p) => (
        <div key={p.title} className="py-4 first:pt-0 last:pb-0">
          <dt className="font-semibold">{p.title}</dt>
          <dd className="mt-1 text-[13px] leading-relaxed text-muted">{p.text}</dd>
        </div>
      ))}
    </dl>
  </Card>
);
