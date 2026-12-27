/**
 * Muestra los datos en vivo que recibe el copiloto y cómo contesta sin IA.
 * Uso: npm run check:copiloto
 */
import { getSourceStatuses } from '../src/core/http/sourceStatus';
import { answerLocally } from '../src/modules/copilot/localAnswer';
import { describeContext, loadMarketContext } from '../src/modules/copilot/marketContext';

const main = async () => {
  const context = await loadMarketContext();
  console.log(`## Copiloto\n\n${describeContext(context)}`);
  for (const question of ['¿Cuánto rinde un plazo fijo?', '¿Cuál es el riesgo país?', '¿Conviene hacer carry trade?']) {
    console.log(`\n### ${question}\n\n${answerLocally(question, context)}`);
  }
  console.log('\n### Fuentes\n');
  getSourceStatuses().forEach((s) => console.log(`- ${s.id}: ${s.responseMs ?? '-'} ms, bien ${s.lastOkAt ?? '-'}, error ${s.lastFailureAt ?? '-'}`));
  process.exit(0);
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
