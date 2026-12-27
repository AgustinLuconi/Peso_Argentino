import { describe, expect, it } from 'vitest';
import { mergeHeadlines } from '../NewsService';
import { topicsOf } from '../newsTopics';
import { parseRss } from '../rss';

const item = (title: string, link: string, date = 'Sun, 27 Dec 2026 11:28:00 -0300') =>
  `<item><title>${title}</title><link>${link}</link><pubDate>${date}</pubDate></item>`;

describe('Lectura de titulares', () => {
  it('lee CDATA, entidades y fecha con zona horaria', () => {
    const xml = `<rss><channel><title>Canal</title>${item('<![CDATA[Dólar: "sube" & baja]]>', 'https://www.ambito.com/a')}${item('El d&oacute;lar &amp;quot;blue&amp;quot; &#8211; hoy', 'https://www.ambito.com/b')}</channel></rss>`;
    expect(parseRss(xml, 'ambito.com')).toEqual([
      { title: 'Dólar: "sube" & baja', link: 'https://www.ambito.com/a', publishedAt: '2026-12-27T14:28:00.000Z' },
      { title: 'El dólar "blue" – hoy', link: 'https://www.ambito.com/b', publishedAt: '2026-12-27T14:28:00.000Z' },
    ]);
  });

  it('descarta enlaces ajenos o peligrosos y notas sin fecha', () => {
    const xml =
      item('x', 'javascript:alert(1)') +
      item('x', 'https://ambito.com.otro.net/a') +
      item('x', 'http://ambito.com/a') +
      item('x', 'https://ambito.com/a', 'ayer');
    expect(parseRss(xml, 'ambito.com')).toEqual([]);
    expect(parseRss('<html>error</html>', 'ambito.com')).toEqual([]);
  });
});

describe('Temas', () => {
  it('reconoce los temas por el título', () => {
    expect(topicsOf('Dólar hoy: a cuánto cotiza el blue')).toEqual(['dolar']);
    expect(topicsOf('Vaca Muerta: YPF firmó un acuerdo')).toEqual(['energia']);
    expect(topicsOf('La inflación de diciembre')).toEqual(['precios']);
  });

  it('no confunde palabras que contienen a otras', () => {
    expect(topicsOf('Gastronomía: nuevos locales')).toEqual([]);
    expect(topicsOf('Leyendas del tango')).toEqual([]);
  });
});

describe('Lista de titulares', () => {
  const now = Date.parse('2026-12-27T15:00:00Z');
  const row = (title: string, publishedAt: string, link = title) => ({ title, link, publishedAt });

  it('ordena por hora y quita repetidos, viejos y futuros', () => {
    const merged = mergeHeadlines(
      [
        { source: 'A', items: [row('Uno', '2026-12-27T10:00:00.000Z'), row('Viejo', '2026-12-20T10:00:00.000Z')] },
        {
          source: 'B',
          items: [
            row('Dos', '2026-12-27T12:00:00.000Z'),
            row('¡Uno!', '2026-12-27T09:00:00.000Z', 'z'),
            row('Futuro', '2026-12-29T09:00:00.000Z'),
          ],
        },
      ],
      now
    );
    expect(merged.map((h) => [h.source, h.title])).toEqual([
      ['B', 'Dos'],
      ['A', 'Uno'],
    ]);
  });
});
