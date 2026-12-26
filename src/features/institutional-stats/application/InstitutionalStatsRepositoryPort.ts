import { MacroOverview } from '@core/domain/MacroOverview';
import { MacroComparativeData } from '../domain/MacroComparativeSeries';

export interface InstitutionalStatsDto {
  readonly macro: MacroOverview;
  /** Una serie sin puntos no tiene datos. */
  readonly series: MacroComparativeData;
}

/** Falla con un error si el servidor no responde. No hay valores de respaldo. */
export interface InstitutionalStatsRepositoryPort {
  getInstitutionalStats(): Promise<InstitutionalStatsDto>;
}
