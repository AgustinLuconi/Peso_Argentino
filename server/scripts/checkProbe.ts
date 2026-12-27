import { YahooFinanceAdapter } from '../src/core/http/YahooFinanceAdapter';
const main = async () => {
  for (const s of ['^768692-ARS-STRD', '^768692-USD-STRD', 'MMSCI.BA', 'GGAL.BA', '^MERV']) {
    const q = await YahooFinanceAdapter.getQuote(s);
    console.log('PROBE', s, q && JSON.stringify({ p: q.price, prev: q.previousClose, cur: q.currency, at: q.asOf, n: q.rows.length, first: q.rows.slice(0, 2).map((r) => [r.date, r.close]), last: q.rows.slice(-8).map((r) => [r.date, r.close]) }));
  }
  process.exit(0);
};
main();
