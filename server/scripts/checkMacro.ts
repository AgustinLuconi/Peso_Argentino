/**
 * Muestra el dólar y los datos del BCRA con las fuentes en vivo.
 * Uso: npm run check:macro
 */
import { DolarService } from '../src/modules/dolar/DolarService';
import { getBreachHistory } from '../src/modules/dolar/dollarHistory';
import { MacroService } from '../src/modules/macro/MacroService';
import { getTradeSummary } from '../src/modules/macro/tradeBalance';
import { RatesService } from '../src/modules/rates/RatesService';
import { ReportExporterService } from '../src/modules/reports/ReportExporterService';

const main = async () => {
  console.log('## Dólar y BCRA\n\n| Dólar | Compra | Venta | Día % | Días en el gráfico | Fuente |\n|---|---|---|---|---|---|');
  for (const q of await DolarService.getQuotes()) {
    console.log(`| ${q.type} | ${q.buyPrice} | ${q.sellPrice} | ${q.variation24h ?? 'sin datos'} | ${q.sparkline.length} | ${q.source} |`);
  }
  const { version: _version, nextInflationDate, rates, ...indicators } = await MacroService.getOverview();
  console.log('\n| Indicador | Valor | Anterior | Fecha |\n|---|---|---|---|');
  for (const [name, i] of Object.entries({ ...indicators, ...rates })) {
    console.log(`| ${name} | ${i?.value ?? 'sin datos'} | ${i?.previous ?? ''} | ${i?.date ?? ''} |`);
  }
  console.log(`\nPróximo IPC: ${nextInflationDate}\n`);
  for (const code of ['ipc', 'reservas', 'base_monetaria']) {
    const rows = await MacroService.getMonthlySeries(code);
    console.log(`- ${code}: ${rows?.length ?? 0} meses, de ${rows?.[0].period} (${rows?.[0].value}) a ${rows?.at(-1)?.period} (${rows?.at(-1)?.value})`);
  }
  const trade = await getTradeSummary();
  console.log(`- balanza: ${trade?.series.length ?? 0} meses, hasta ${trade?.period}. Mes: ${JSON.stringify(trade?.month)}. Año: ${JSON.stringify(trade?.yearToDate)}`);
  const breach = await getBreachHistory();
  console.log(`- brecha: ${breach?.length ?? 0} días, de ${breach?.[0].date} a ${breach?.at(-1)?.date}`);
  console.log(`- informe CSV: ${(await ReportExporterService.generateMarketCsv()).split('\r\n').length} líneas`);
  const comparison = await RatesService.getComparison();
  console.log('\n| Opción | Tipo | TNA % | Desde | Tope | Fecha | Nota |\n|---|---|---|---|---|---|---|');
  for (const o of comparison?.options ?? []) {
    console.log(`| ${o.name} | ${o.kind} | ${o.tna} | ${o.minimum ?? ''} | ${o.limit ?? ''} | ${o.date ?? ''} | ${o.note ?? ''} |`);
  }
  process.exit(0);
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
