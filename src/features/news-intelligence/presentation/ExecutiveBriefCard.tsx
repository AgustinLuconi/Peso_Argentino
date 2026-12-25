import React from 'react';
import { Card } from '@core/ui/components/Card';
import { Badge } from '@core/ui/components/Badge';
import { TrendingUp, TrendingDown } from 'lucide-react';

export const ExecutiveBriefCard: React.FC<{
  topAssets: Array<{ ticker: string; mentionsCount: number; trend: 'up' | 'down' }>;
}> = ({ topAssets }) => {
  return (
    <Card className="text-ink space-y-4">
      <div className="flex items-center justify-between border-b border-line pb-3">
        <div className="flex items-center gap-2.5">
          <h3 className="font-semibold text-base sm:text-lg text-ink">
            Termómetro de sentimiento y activos más mencionados
          </h3>
        </div>
        <Badge variant="brand">
          Síntesis
        </Badge>
      </div>

      <p className="text-xs text-muted leading-relaxed">
        El flujo de noticias de la jornada refleja un optimismo institucional impulsado por la continuidad de las compras netas de divisas del BCRA y la desaceleración del IPC. Los activos soberanos en dólares (AL30 y GD30) concentran el mayor volumen de cobertura.
      </p>

      {/* Top Assets Pills */}
      <div className="space-y-2 pt-1">
        <span className="label text-muted block">
          Activos bajo mayor atención de analistas:
        </span>
        <div className="flex flex-wrap gap-2">
          {topAssets.map((asset) => (
            <div
              key={asset.ticker}
              className="flex items-center gap-2 px-3 py-1.5 bg-sunken rounded-xl border border-brand/30 text-xs num"
            >
              <span className="font-semibold text-brand">{asset.ticker}</span>
              <span className="text-[11px] text-muted">
                {asset.mentionsCount} notas
              </span>
              {asset.trend === 'up' ? (
                <TrendingUp size={12} className="text-up" />
              ) : (
                <TrendingDown size={12} className="text-down" />
              )}
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
};
