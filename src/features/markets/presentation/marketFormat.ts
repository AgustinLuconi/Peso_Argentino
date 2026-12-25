import { fixed } from '@core/utils/format';
import { MarketAsset } from '../domain/MarketAsset';

export const NO_DATA = 'Sin datos';

export const formatValue = (asset: Pick<MarketAsset, 'currency' | 'unit'>, value: number | null): string => {
  if (value === null) return NO_DATA;
  if (asset.unit === 'percent') return `${fixed(value, 2)}%`;
  return `${asset.currency === 'USD' ? 'US$' : '$'} ${fixed(value, 2)}`;
};

/** Hora si el dato es de hoy; fecha y hora si es anterior. */
export const formatAsOf = (iso: string | null, now: Date = new Date()): string => {
  if (!iso) return '';
  const date = new Date(iso);
  const time = date.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });
  if (date.toDateString() === now.toDateString()) return time;
  return `${date.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })} ${time}`;
};

export const formatSource = (asset: Pick<MarketAsset, 'source' | 'asOf'>): string =>
  asset.source ? `${asset.source}, ${formatAsOf(asset.asOf)}` : '';
