/**
 * Arma el correo de cierre con datos en vivo y lo muestra como texto. No envía nada.
 * Uso: npm run check:correo
 */
import { loadClosingReport } from '../src/modules/newsletter/closingReport';

const main = async () => {
  const report = await loadClosingReport();
  if (!report) throw new Error('No hay datos suficientes para armar el informe');
  console.log(`## ${report.subject}\n\nLa bolsa operó hoy: ${report.marketOpened}\n`);
  report.summary.forEach((s) => console.log(`- ${s}`));
  for (const s of report.sections) {
    console.log(`\n**${s.title}**\n\n| | ${s.columns.join(' | ')} |\n|${'---|'.repeat(s.columns.length + 1)}`);
    for (const r of s.rows) {
      const change = r.change === undefined ? [] : [r.change === null ? '' : `${r.change.toFixed(2)}%`];
      console.log(`| ${r.label}${r.note ? ` (${r.note})` : ''} | ${[...r.cells, ...change].join(' | ')} |`);
    }
  }
  console.log('\n**Próximas fechas**\n');
  report.agenda.forEach((a) => console.log(`- ${a.day}: ${a.event}`));
  process.exit(0);
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
