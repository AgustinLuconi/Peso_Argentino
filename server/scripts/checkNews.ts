/**
 * Muestra los titulares y las votaciones con las fuentes en vivo.
 * Uso: npm run check:noticias
 */
import { CongressService } from '../src/modules/congress/CongressService';
import { NewsService } from '../src/modules/news/NewsService';

const main = async () => {
  const feed = await NewsService.getFeed();
  console.log(`## Noticias y Congreso\n\nMedios: ${feed?.sources.join(', ') ?? 'ninguno'}\n`);
  for (const source of feed?.sources ?? []) {
    console.log(`- ${source}: ${feed?.headlines.filter((h) => h.source === source).length} titulares`);
  }
  console.log('\n| Hora | Medio | Título | Temas |\n|---|---|---|---|');
  for (const h of feed?.headlines.slice(0, 30) ?? []) {
    console.log(`| ${h.publishedAt} | ${h.source} | ${h.title} | ${h.topics.join(', ')} |`);
  }
  const congress = await CongressService.getOverview();
  console.log(`\nSin respuesta: ${congress?.missing.join(', ') || 'ninguna'}\n`);
  console.log('| Día | Cámara | Proyecto | Resultado | Otras | Económica |\n|---|---|---|---|---|---|');
  for (const v of congress?.votes ?? []) {
    const result = `${v.isLaw ? 'ley' : v.approved ? 'aprobado' : 'rechazado'} ${v.yes}-${v.no}-${v.abstentions}`;
    console.log(`| ${v.day} | ${v.chamber} | ${v.bill} | ${result} | ${v.otherVotes} | ${v.isEconomic ? 'sí' : ''} |`);
  }
  process.exit(0);
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
