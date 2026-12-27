const main = async () => {
  for (const s of ['^768692-ARS-STRD', '^768692-USD-STRD', 'MMSCI.BA', 'GGAL.BA']) {
    try {
      const r = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(s)}?interval=1d&range=13mo`, { headers: { 'User-Agent': 'Mozilla/5.0 Chrome/122.0.0.0' } });
      const x = (await r.json() as any).chart.result[0]; const c = x.indicators.quote[0].close ?? []; const t = x.timestamp ?? [];
      console.log('PROBE', s, r.status, JSON.stringify({ p: x.meta.regularMarketPrice, cur: x.meta.currency, at: new Date(x.meta.regularMarketTime * 1000).toISOString(), off: x.meta.gmtoffset, n: t.length }), t.map((d: number, i: number) => `${new Date(d * 1000).toISOString().slice(0, 10)}=${c[i]}`).filter((_: string, i: number) => i < 3 || i > t.length - 12 ).join(' '));
    } catch (e) { console.log('PROBE', s, String(e)); }
  }
};
main();
