const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/122.0.0.0 Safari/537.36', Accept: 'application/json' };
const show = async (name: string, url: string, init: RequestInit = {}) => {
  try {
    const r = await fetch(url, { ...init, headers: { ...UA, ...(init.headers as object) }, signal: AbortSignal.timeout(15000) });
    const t = await r.text();
    return { s: r.status, t };
  } catch (e) { return { s: 0, t: String(e) + ' ' + String((e as Error).cause ?? '') }; }
};
const main = async () => {
  for (const q of ['MSCI Merval', 'MMSCI', 'Merval', 'MMXMRVLPA']) {
    const r = await show(q, `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=10&newsCount=0`);
    let out = r.t.slice(0, 200);
    try { out = JSON.stringify(JSON.parse(r.t).quotes.map((x: any) => [x.symbol, x.shortname, x.exchange, x.quoteType])); } catch {}
    console.log('PROBE buscar', q, r.s, out);
  }
  for (const s of ['^MERV', '^MMSCI', 'MMSCI.BA', '^MMXMRVLPA', 'M.BA', 'GGAL.BA', 'YPFD.BA', 'PAMP.BA', 'BMA.BA', 'BYMA.BA', 'ALUA.BA', 'GGAL']) {
    const r = await show(s, `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(s)}?interval=1d&range=5d`);
    let out = r.t.slice(0, 150);
    try { const m = JSON.parse(r.t).chart.result[0].meta; out = `${m.regularMarketPrice} ${m.currency} ${new Date(m.regularMarketTime * 1000).toISOString()} ${m.shortName}`; } catch {}
    console.log('PROBE yahoo', s, r.s, out);
  }
  const b = await show('byma', 'https://open.bymadata.com.ar/vanoms-be-core/rest/api/bymadata/free/index-price', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ Content_Type: 'application/json' }) });
  console.log('PROBE byma', b.s, b.t.slice(0, 1800));
  for (const p of ['live/arg_indices', 'live/indices', 'live/arg_index', 'historical/stocks/MERVAL', 'historical/indices/MERVAL', 'openapi.json']) {
    const r = await show(p, `https://data912.com/${p}`);
    let out = r.t.slice(0, 200);
    if (p === 'openapi.json') { try { out = Object.keys(JSON.parse(r.t).paths).join(' '); } catch {} } else out = `${out} … ${r.t.slice(-120)}`;
    console.log('PROBE data912', p, r.s, out);
  }
  const a = await show('ad', 'https://api.argentinadatos.com/v1/finanzas/indices/merval');
  console.log('PROBE argdatos', a.s, a.t.slice(0, 200));
};
main();
