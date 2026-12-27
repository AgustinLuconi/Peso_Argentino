import { API_CONFIG } from '@core/config/api.config';
import { SourcesReport } from '../domain/DataSource';

/** Sin caché: el estado tiene que ser el de este momento. */
export const getSourcesReport = async (): Promise<SourcesReport> => {
  const res = await fetch(API_CONFIG.getEndpoint('/api/v1/sources'), { signal: AbortSignal.timeout(90_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const { data }: { data?: SourcesReport } = await res.json();
  if (!data?.sources) throw new Error('Respuesta incompleta');
  return data;
};
