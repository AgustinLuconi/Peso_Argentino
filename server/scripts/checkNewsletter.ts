/**
 * Arma el correo de cierre con datos en vivo y lo muestra como texto. No envía nada.
 * Uso: npm run check:correo
 */
import { localDay } from '../src/modules/dolar/dollarHistory';
import { loadClosingReport, subjectOf } from '../src/modules/newsletter/closingReport';
import { buildEdition } from '../src/modules/newsletter/editions';

const show = async (kind: 'daily' | 'weekly' | 'monthly') => {
  const report = await loadClosingReport(buildEdition(kind, localDay(new Date())));
  if (!report) throw new Error('No hay datos suficientes para armar el informe');
  console.log(`## ${subjectOf(report)}\n\nLa bolsa operó hoy: ${report.marketOpened}\n`);
  report.summary.forEach((s) => console.log(`- ${s.text}`));
  for (const s of report.sections) {
    console.log(`\n**${s.title}**\n\n| | ${[...s.columns, s.changeTitle ?? ''].join(' | ')} |\n|${'---|'.repeat(s.columns.length + 2)}`);
    for (const r of s.rows) {
      const change = [r.change == null ? '' : `${r.change.toFixed(2)}%`];
      console.log(`| ${r.label}${r.note ? ` (${r.note})` : ''} | ${[...r.cells, ...change].join(' | ')} |`);
    }
  }
  console.log('\n**Próximas fechas**\n');
  report.agenda.forEach((a) => console.log(`- ${a.day}: ${a.event}`));
};

const main = async () => {
  for (const kind of ['daily', 'weekly', 'monthly'] as const) await show(kind);
  process.exit(0);
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
