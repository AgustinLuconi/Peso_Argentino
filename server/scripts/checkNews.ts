/**
 * Muestra los titulares y las votaciones con las fuentes en vivo.
 * Uso: npm run check:noticias
 */
import { HttpClient } from '../src/core/http/HttpClient';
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
    const result = `${v.approved ? 'aprobado' : 'rechazado'} ${v.yes}-${v.no}-${v.abstentions}`;
    console.log(`| ${v.day} | ${v.chamber} | ${v.bill} | ${result} | ${v.otherVotes} | ${v.isEconomic ? 'sí' : ''} |`);
  }
  // TEMPORAL
  const raw = await HttpClient.get<any[]>('https://api.argentinadatos.com/v1/senado/actas/2026');
  for (const r of raw.filter((x) => /presupuesto 2027|rigi|riir/i.test(`${x.proyecto} ${x.titulo}`))) console.log('CRUDO', JSON.stringify([r.fecha, r.titulo, r.proyecto, r.descripcion, r.resultado, r.afirmativos, r.negativos, r.abstenciones, r.ausentes]).slice(0, 330));
  const dip = await HttpClient.get<any[]>('https://api.argentinadatos.com/v1/diputados/actas/2026');
  for (const r of dip.filter((x) => x.fecha >= '2026-12-15' || /presupuesto general/i.test(x.titulo))) console.log('CRUDO D', JSON.stringify([r.fecha, r.titulo, r.resultado, r.votosAfirmativos, r.votosNegativos]));
  process.exit(0);
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
