import { localDay } from '../dolar/dollarHistory';

export type Chamber = 'Senado' | 'Diputados';

export interface VoteRecord {
  readonly chamber: Chamber;
  /** ISO 8601 */
  readonly at: string;
  /** Nombre del proyecto, ya legible. */
  readonly bill: string;
  /** La votación decide el proyecto completo y no un artículo. */
  readonly isGeneral: boolean;
  readonly approved: boolean;
  readonly yes: number;
  readonly no: number;
  readonly abstentions: number;
}

export interface BillVote {
  readonly id: string;
  readonly chamber: Chamber;
  /** AAAA-MM-DD */
  readonly day: string;
  readonly bill: string;
  readonly approved: boolean;
  readonly yes: number;
  readonly no: number;
  readonly abstentions: number;
  /** Votaciones de artículos o capítulos del mismo proyecto. */
  readonly otherVotes: number;
  readonly isEconomic: boolean;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const text = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');
const count = (v: unknown) => (typeof v === 'number' && v >= 0 ? v : null);
const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const ACRONYM = /^(RIGI|IVA|FMI|ARCA|ANSES|YPF|DNU|INTA|INTI|BCRA|II|III|IV|VI|VII|VIII|IX|XI|XII)$/;
const PROPER_NAMES =
  /(?<!\p{L})(mercosur|uni[oó]n europea|estados unidos|rep[uú]blica argentina|argentina|naci[oó]n|budapest|singapur|madrid|bruselas|ginebra|malvinas)(?!\p{L})/giu;

/** Los registros vienen en mayúsculas: los pasa a texto normal sin perder siglas ni nombres propios. */
export const readable = (raw: string): string => {
  const base =
    raw !== raw.toUpperCase()
      ? raw
      : raw
          .split(' ')
          .map((w) => (ACRONYM.test(w.replace(/[^A-ZÑ]/g, '')) ? w : w.toLowerCase()))
          .join(' ')
          .replace(/(^|\. )(\p{Ll})/gu, (_m, start: string, letter: string) => start + letter.toUpperCase());
  return base
    .replace(PROPER_NAMES, (m) => m.toLowerCase().replace(/(^|\s)(\p{Ll})/gu, (_m, s: string, l: string) => s + l.toUpperCase()))
    .replace(/(?<!\p{L})s[uú]per rigi(?!\p{L})/giu, 'Súper RIGI');
};

const ORDER_OF_DAY = /^O\. ?D\. ?(?:N[°º] ?)?[\d/]+[ .,:-]*/i;
const PROCEDURAL =
  /mocion|apartamiento|cuestion de privilegio|plan de labor|cuarto intermedio|vuelta a comision|sobre tablas|preferencia|pliego|acuerdo para|designacion|juramento/;

interface Fields {
  readonly name: string;
  readonly title: string;
  readonly isGeneral: boolean;
  readonly yes: unknown;
  readonly no: unknown;
}

const toRecord = (chamber: Chamber, row: Record<string, unknown>, f: Fields): VoteRecord[] => {
  const at = typeof row.fecha === 'string' ? new Date(row.fecha) : null;
  const result = text(row.resultado);
  const yes = count(f.yes);
  const no = count(f.no);
  if (!at || Number.isNaN(at.getTime()) || yes === null || no === null || yes + no === 0) return [];
  if (!/^(afirmativ|negativ)/i.test(result) || f.name.length < 4) return [];
  if (PROCEDURAL.test(plain(`${f.name} ${f.title}`))) return [];
  return [
    {
      chamber,
      at: at.toISOString(),
      bill: readable(f.name),
      isGeneral: f.isGeneral,
      approved: /^afirmativ/i.test(result),
      yes,
      no,
      abstentions: count(row.abstenciones) ?? 0,
    },
  ];
};

const rowsOf = (raw: unknown): Record<string, unknown>[] => (Array.isArray(raw) ? raw.filter(isRecord) : []);

export const parseSenate = (raw: unknown): VoteRecord[] =>
  rowsOf(raw).flatMap((row) => {
    const title = text(row.titulo);
    // Sin nombre de proyecto, el título empieza con él: "Modernización Laboral. Título VII. PE-159/25"
    const name = (text(row.proyecto) || title.replace(ORDER_OF_DAY, '').split('. ')[0]).replace(ORDER_OF_DAY, '');
    const detail = plain(title);
    return toRecord('Senado', row, {
      name,
      title,
      isGeneral: /general/.test(detail) || !/\b(arts?|articulos?|titulo|capitulo|cap|inciso|anexo|particular)\b/.test(detail),
      yes: row.afirmativos,
      no: row.negativos,
    });
  });

const PROCEDURE_TAIL =
  /[ .,-]+(?:DICT\.|DICTAMEN|VOT\.|VOTACI[OÓ]N|CAP[IÍ]TULO|T[IÍ]TULO|ARTS?\.|ART[IÍ]CULOS?|EN GRAL|EN GENERAL|EN PART).*$/i;

export const parseDeputies = (raw: unknown): VoteRecord[] =>
  rowsOf(raw).flatMap((row) => {
    const title = text(row.titulo);
    return toRecord('Diputados', row, {
      name: title.replace(ORDER_OF_DAY, '').replace(PROCEDURE_TAIL, '').replace(/[ .,-]+$/, ''),
      title,
      isGeneral: /en gral|en general/.test(plain(title)),
      yes: row.votosAfirmativos,
      no: row.votosNegativos,
    });
  });

const ECONOMIC =
  /presupuest|\brigi\b|impuest|tribut|fiscal|ganancias|\biva\b|aranc|aduan|comerci|mercosur|inversi|deuda|financ|\bbanc|moneda|monetari|cambiari|labor|trabaj|empleo|jubil|previsional|pension|coparticip|energ|hidrocarbur|\bgas\b|petrol|miner|glaciar|tarifa|pyme|industri|empresa|consumidor|competencia|cabotaje|patente|economi|privatiz|alquiler|agropec|\bpesca|\bpuert/;

/** Junta las votaciones de un mismo proyecto en un día y se queda con la general. */
export const groupVotes = (records: readonly VoteRecord[]): BillVote[] => {
  const groups = new Map<string, VoteRecord[]>();
  for (const record of records) {
    const id = `${record.chamber}|${localDay(new Date(record.at))}|${plain(record.bill)}`;
    groups.set(id, [...(groups.get(id) ?? []), record]);
  }
  return [...groups]
    .flatMap(([id, group]) => {
      const main = [...group].sort((a, b) => a.at.localeCompare(b.at)).find((r) => r.isGeneral);
      if (!main) return [];
      const { isGeneral: _isGeneral, at, ...vote } = main;
      return [
        {
          at,
          vote: { id, ...vote, day: localDay(new Date(at)), otherVotes: group.length - 1, isEconomic: ECONOMIC.test(plain(vote.bill)) },
        },
      ];
    })
    .sort((a, b) => b.at.localeCompare(a.at))
    .map((g) => g.vote);
};
