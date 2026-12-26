import { DolarService } from '../dolar/DolarService';
import { SeriesPoint } from '../macro/bcraSeries';
import { MacroService } from '../macro/MacroService';
import { RatesService } from '../rates/RatesService';

export interface DossierReportDto {
  readonly title: string;
  readonly generatedAt: string;
  readonly quotes: readonly {
    readonly name: string;
    readonly type: string;
    readonly buyPrice: number;
    readonly sellPrice: number;
    readonly spread: number;
  }[];
  readonly macro: {
    /** `null`: la fuente no respondió. */
    readonly riesgoPais: number | null;
    readonly inflationMonthly: number | null;
    readonly reservasUsdM: number | null;
    /** Billones de pesos */
    readonly baseMonetariaArsB: number | null;
  };
  readonly bankRates: readonly {
    readonly bank: string;
    readonly tna: number;
    readonly tem: number;
  }[];
}

export class ReportExporterService {
  /**
   * Genera un archivo CSV con codificación UTF-8 y delimitador estándar
   * con las cotizaciones del día, indicadores macro y tasas bancarias.
   */
  static async generateMarketCsv(): Promise<string> {
    const [quotes, macro, plazosFijos] = await Promise.all([
      DolarService.getQuotes(),
      MacroService.getOverview(),
      RatesService.getPlazosFijos(),
    ]);

    const timestamp = new Date().toLocaleString('es-AR', {
      timeZone: 'America/Argentina/Buenos_Aires',
    });

    const lines: string[] = [];

    // Header
    lines.push(`"PESO ARGENTINO INTELLIGENCE - DOSSIER EJECUTIVO DE MERCADO"`);
    lines.push(`"Fecha y Hora de Generación:","${timestamp}"`);
    lines.push(`"Fuentes Oficiales:","BCRA, INDEC, DolarApi, ArgentinaDatos"`);
    lines.push(``);

    // Sección 1: Monitor Cambiario & Brechas
    lines.push(`"--- MONITOR CAMBIARIO & COTIZACIONES SPOT ---"`);
    lines.push(`"Tipo de Cambio","Código","Compra (ARS)","Venta (ARS)","Spread (ARS)","Fecha Actualización"`);
    for (const q of quotes) {
      lines.push(
        `"${q.name}","${q.type.toUpperCase()}","${q.buyPrice.toFixed(2)}","${q.sellPrice.toFixed(2)}","${(q.sellPrice - q.buyPrice).toFixed(2)}","${q.updatedAt}"`
      );
    }
    lines.push(``);

    // Sección 2: Variables Monetarias & BCRA
    lines.push(`"--- VARIABLES MACROECONÓMICAS Y MONETARIAS BCRA ---"`);
    lines.push(`"Indicador","Valor","Unidad","Fuente","Fecha del dato"`);
    const macroLine = (name: string, point: SeriesPoint | null, unit: string, source: string, decimals: number) =>
      lines.push(`"${name}","${point ? point.value.toFixed(decimals) : 'Sin datos'}","${unit}","${source}","${point?.date ?? ''}"`);
    macroLine('Riesgo País EMBI+', macro.countryRisk, 'Puntos básicos', 'ArgentinaDatos', 0);
    macroLine('Inflación Mensual IPC', macro.monthlyInflation, '%', 'BCRA / INDEC', 1);
    macroLine('Inflación Interanual', macro.yearlyInflation, '%', 'BCRA / INDEC', 1);
    macroLine('Reservas Internacionales Brutas', macro.reserves, 'Millones USD', 'BCRA', 0);
    macroLine('Base Monetaria', macro.monetaryBase, 'Millones ARS', 'BCRA', 0);
    lines.push(``);

    // Sección 3: Tasas de Plazo Fijo
    lines.push(`"--- PANEL DE TASAS DE PLAZO FIJO (32 BANCOS) ---"`);
    lines.push(`"Entidad Bancaria","TNA Clientes (%)","TEM Equivalente (%)","TNA No Clientes (%)"`);
    for (const pf of plazosFijos) {
      const tem = (pf.tnaClientes * 30) / 365;
      lines.push(
        `"${pf.entidad}","${pf.tnaClientes.toFixed(2)}","${tem.toFixed(2)}","${pf.tnaNoClientes.toFixed(2)}"`
      );
    }
    lines.push(``);

    // Footer de Compliance
    lines.push(`"Aviso Legal: Los datos provistos son de carácter informativo y provienen de fuentes oficiales públicas y abiertas."`);

    return lines.join('\r\n');
  }

  /**
   * Obtiene la estructura unificada de datos para la vista previa del Dossier
   */
  static async getDossierData(): Promise<DossierReportDto> {
    const [quotes, macro, plazosFijos] = await Promise.all([
      DolarService.getQuotes(),
      MacroService.getOverview(),
      RatesService.getPlazosFijos(),
    ]);

    return {
      title: 'Dossier Ejecutivo de Mercados & Macroeconomía Argentina',
      generatedAt: new Date().toLocaleString('es-AR', {
        timeZone: 'America/Argentina/Buenos_Aires',
      }),
      quotes: quotes.map((q) => ({
        name: q.name,
        type: q.type,
        buyPrice: q.buyPrice,
        sellPrice: q.sellPrice,
        spread: Number((q.sellPrice - q.buyPrice).toFixed(2)),
      })),
      macro: {
        riesgoPais: macro.countryRisk?.value ?? null,
        inflationMonthly: macro.monthlyInflation?.value ?? null,
        reservasUsdM: macro.reserves?.value ?? null,
        baseMonetariaArsB: macro.monetaryBase ? macro.monetaryBase.value / 1_000_000 : null,
      },
      bankRates: plazosFijos.slice(0, 15).map((pf) => ({
        bank: pf.entidad,
        tna: pf.tnaClientes,
        tem: Number(((pf.tnaClientes * 30) / 365).toFixed(2)),
      })),
    };
  }
}
