export interface RssItem {
  readonly title: string;
  readonly link: string;
  /** ISO 8601 */
  readonly publishedAt: string;
}

const NAMED: Readonly<Record<string, string>> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', laquo: '«', raquo: '»', ldquo: '“', rdquo: '”',
  lsquo: '‘', rsquo: '’', hellip: '…', ndash: '–', mdash: '—', iquest: '¿', iexcl: '¡', deg: '°',
  aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', uuml: 'ü',
  Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Ntilde: 'Ñ',
};

const decode = (text: string): string =>
  text.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (whole, entity: string) => {
    if (!entity.startsWith('#')) return NAMED[entity] ?? whole;
    const code = /^#x/i.test(entity) ? parseInt(entity.slice(2), 16) : Number(entity.slice(1));
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
  });

const readTag = (xml: string, tag: string): string => {
  const raw = xml.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`))?.[1] ?? '';
  const text = raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  // Algunos medios codifican dos veces: `&amp;quot;`
  return decode(decode(text)).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
};

/** Lee título, enlace y fecha. Descarta lo incompleto y los enlaces que no son del medio. */
export const parseRss = (xml: string, host: string): RssItem[] =>
  [...xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/g)].flatMap(([, item]) => {
    const title = readTag(item, 'title');
    const date = new Date(readTag(item, 'pubDate'));
    if (!title || Number.isNaN(date.getTime())) return [];
    try {
      const url = new URL(readTag(item, 'link'));
      const isOwn = url.hostname === host || url.hostname.endsWith(`.${host}`);
      return url.protocol === 'https:' && isOwn ? [{ title, link: url.href, publishedAt: date.toISOString() }] : [];
    } catch {
      return [];
    }
  });
