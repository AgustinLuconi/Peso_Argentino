/**
 * Consulta las fuentes reales y muestra qué activos tienen precio.
 * Uso: npm run check:mercado
 */
import { usableRows } from '../src/modules/markets/historyMetrics';
import { getData912History } from '../src/modules/markets/marketSources';
import { HistoryService } from '../src/modules/markets/HistoryService';
import { ASSET_CATALOG } from '../src/modules/markets/marketCatalog';
import { MarketsService } from '../src/modules/markets/MarketsService';

const show = (n: number | null | undefined, digits = 2) => (n === null || n === undefined ? 'sin datos' : n.toFixed(digits));

const main = async () => {
  const overview = await MarketsService.getMarketOverview();
  console.log('## Fuentes de mercado\n');
  console.log('| Índice | Valor | Variación % |\n|---|---|---|');
  for (const i of overview.indices) console.log(`| ${i.name} | ${show(i.value)} | ${show(i.variation24h)} |`);

  console.log('\n| Panel | Con precio | Fuentes | Sin precio |\n|---|---|---|---|');
  for (const category of new Set(overview.assets.map((a) => a.category))) {
    const assets = overview.assets.filter((a) => a.category === category);
    const missing = assets.filter((a) => a.price === null).map((a) => a.ticker);
    const sources = [...new Set(assets.flatMap((a) => (a.source ? [a.source] : [])))].join(', ');
    console.log(`| ${category} | ${assets.length - missing.length} de ${assets.length} | ${sources} | ${missing.join(', ') || '-'} |`);
  }

  console.log('\n| Activo | Precio | Día % | TIR % | Paridad % | TEM % |\n|---|---|---|---|---|---|');
  for (const a of overview.assets.filter((x) => x.tirPercent !== undefined || x.tem !== undefined || x.category === 'commodities' || x.category === 'bonos-extranjeros' || x.category === 'cripto-divisas')) {
    console.log(`| ${a.ticker} | ${show(a.price)} | ${show(a.variation24h)} | ${show(a.tirPercent)} | ${show(a.parityPercent)} | ${show(a.tem)} |`);
  }

  console.log('\n| Historial | Ruedas | Mes % | Año % | Mín. 52 sem. | Máx. 52 sem. | RSI |\n|---|---|---|---|---|---|---|');
  for (const ticker of ['GGAL', 'YPFD', 'COME', 'AAPL (CEDEAR)', 'SPY (CEDEAR)', 'TX28', 'GGAL (EE.UU.)', 'SOJA', 'BTC']) {
    const def = ASSET_CATALOG.find((d) => d.ticker === ticker);
    const rows = def ? await HistoryService.load(def) : [];
    const a = await MarketsService.getAssetAnalysis(ticker);
    console.log(`| ${ticker} | ${rows.length} | ${show(a?.variationMonth)} | ${show(a?.variationYear)} | ${show(a?.low52w)} | ${show(a?.high52w)} | ${show(a?.rsi14, 1)} |`);
  }

  console.log('\n| Gráfico | Puntos | Primero | Último | Último en US$ | Precio |\n|---|---|---|---|---|---|');
  for (const ticker of ['GGAL', 'YPFD', 'METR', 'AAPL (CEDEAR)', 'AL30D', 'TX28', 'GGAL (EE.UU.)', 'SOJA', 'US10Y', 'BTC', 'ORO']) {
    const a = await MarketsService.getAssetAnalysis(ticker);
    const last = a?.history.at(-1);
    console.log(`| ${ticker} | ${a?.history.length} | ${a?.history[0]?.date} | ${last?.date}: ${show(last?.close)} | ${show(last?.closeUsd)} | ${show(a?.price)} |`);
  }

  // TEMPORAL
  for (const k of ['bonds/AL30D', 'bonds/AL30', 'bonds/GD30D', 'bonds/AL30C', 'bonds/S31G7', 'bonds/T15E7']) {
    try {
      const r = await getData912History('bonds', k.split('/')[1]);
      console.log('PRUEBA', k, r.length, JSON.stringify(r.slice(-2)));
    } catch (e) { console.log('PRUEBA', k, String(e)); }
  }
  const breaks: string[] = [];
  for (const def of ASSET_CATALOG) {
    const rows = await HistoryService.load(def);
    const usable = usableRows(rows, rows.at(-1)?.close ?? 0, new Date());
    if (rows.length > 0 && usable.length < Math.min(rows.length, 240)) breaks.push(`${def.ticker}: ${usable.length} de ${rows.length}, desde ${usable[0]?.date}`);
  }
  console.log('PRUEBA cortes', breaks.join(' | '));
  const withPrice = overview.assets.filter((a) => a.price !== null).length;
  console.log(`\n${withPrice} de ${overview.assets.length} activos con precio.`);
  process.exit(withPrice / overview.assets.length > 0.8 ? 0 : 1);
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
