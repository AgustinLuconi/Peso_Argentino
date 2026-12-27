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

const ACRONYM = /^(RIGI|RIIR|IVA|FMI|ARCA|ANSES|YPF|DNU|INTA|INTI|BCRA|CABA|CAEB|IFA|PCT|II|III|IV|VI|VII|VIII|IX|XI|XII)$/;

/** Abreviaturas de los registros, en el orden en que se reemplazan. */
const EXPANSIONS: readonly (readonly [RegExp, string])[] = [
  [/B\.C\.R\.A\.?/gi, 'BCRA'],
  [/C\.A\.B\.A\.?/gi, 'CABA'],
  [/I\.V\.A\.?/gi, 'IVA'],
  [/I\.F\.A\.?/gi, 'IFA'],
  [/BS\. ?AS\.?/gi, 'BUENOS AIRES'],
  [/REP\. ?ARG\.?/gi, 'REPÚBLICA ARGENTINA'],
  [/MOD\. SIMPL\./gi, 'MODALIDAD SIMPLIFICADA'],
  [/DECL\. JURADA/gi, 'DECLARACIÓN JURADA'],
  [/MAR\. MERCANTE/gi, 'MARINA MERCANTE'],
  [/MER\. CARBONO/gi, 'MERCADO DE CARBONO'],
  [/PROP\.? PRIV\b\.?/gi, 'PROPIEDAD PRIVADA'],
  [/\bE\/ /gi, 'ENTRE '],
  [/ASCOCIACI[OÓ]N/gi, 'ASOCIACIÓN'],
  [/\bSUS MODIF\b\.?/gi, 'SUS MODIFICATORIAS'],
  [/\bMODIF\b\.?/gi, 'MODIFICACIÓN'],
  [/\bTRANSF\b\.?/gi, 'TRANSFERENCIA'],
  [/\bPROV\b\./gi, 'PROVINCIA'],
  [/\bINTERNAC\b\.?/gi, 'INTERNACIONAL'],
  [/\b(?:INTL|INT)\b\./gi, 'INTERNACIONAL'],
  [/\bNAC\b\.?/gi, 'NACIONAL'],
  [/\bCOOP\b\./gi, 'COOPERACIÓN'],
  [/\bELAB\b\./gi, 'ELABORACIÓN'],
  [/\bIMP\b\./gi, 'IMPUESTO'],
  [/\bREP\b\./gi, 'REPÚBLICA'],
  [/\bPROP\b\./gi, 'PROPIEDAD'],
  [/\bSIST\b\./gi, 'SISTEMA'],
  [/\bJUD\b\./gi, 'JUDICIAL'],
  [/\bJUS\b\./gi, 'JUSTICIA'],
  [/\bCONV\b\./gi, 'CONVENIO'],
];

const PROPER_NAMES =
  /(?<!\p{L})(asociaci[oó]n europea de libre comercio|mercado com[uú]n del sur|mercosur|uni[oó]n europea|estados unidos|rep[uú]blica(?: argentina)?|argentina|naci[oó]n|la haya|haya|budapest|singapur|madrid|bruselas|ginebra|montevideo|washington|malvinas|buenos aires|mar del plata|tucum[aá]n|chaco|salta|corrientes|misiones|jujuy|c[oó]rdoba|mendoza|neuqu[eé]n|chubut|r[ií]o negro|santa cruz|tierra del fuego|joaqu[ií]n|hojarasca)(?!\p{L})/giu;

const SMALL_WORDS = /^(de|del|la|el|y)$/;
const capitalize = (words: string) =>
  words
    .toLowerCase()
    .split(' ')
    .map((w, i) => (i > 0 && SMALL_WORDS.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');

/** Los registros vienen en mayúsculas y abreviados: los pasa a texto normal sin perder siglas ni nombres propios. */
export const readable = (raw: string): string => {
  const full = EXPANSIONS.reduce((t, [pattern, word]) => t.replace(pattern, word), raw)
    // Al quitar el trámite puede quedar una frase cortada: "Modificación del"
    .replace(/(?:[ .,-]+(?:del?|la|las|los|al?|y|en|sobre|vot))+[ .,-]*$/i, '')
    .replace(/[ .,;-]+$/, '');
  const base =
    raw !== raw.toUpperCase()
      ? full
      : full
          .split(' ')
          .map((w) => (ACRONYM.test(w.replace(/[^A-ZÑ]/g, '')) ? w : w.toLowerCase()))
          .join(' ')
          .replace(/(^[^\p{L}]*|\. )(\p{Ll})/gu, (_m, start: string, letter: string) => start + letter.toUpperCase());
  return base.replace(PROPER_NAMES, capitalize).replace(/(?<!\p{L})s[uú]per rigi(?!\p{L})/giu, 'Súper RIGI');
};

const ORDER_OF_DAY = /^O\.? ?D\.? ?(?:N[°º] ?)?\d+(?:\/\d+)?(?![\d;,/]| y )[ .:-]*/i;
const PROCEDURAL =
  /mocion|apartamiento|cuestion de privilegio|plan de labor|cuarto intermedio|vuelta a comision|sobre tablas|preferencia|pliego|acuerdo para|designacion|juramento/;
/** Declaraciones honorarias. */
const HONORARY = /capital (nacional|simbolica)|dia nacional|heroes? nacional/;
/** Paquetes de varios temas votados juntos, sin un nombre que diga qué son. */
const BUNDLE = /^(od\b|acuerdos$|transferencias$|tratados internac)/;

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
  const name = plain(f.name);
  if (PROCEDURAL.test(plain(`${f.name} ${f.title}`)) || HONORARY.test(name) || BUNDLE.test(name)) return [];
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
      // "Presupuesto General de la Administración... Artículo 67" no es una votación en general
      isGeneral: /\ben (general|gral)\b/.test(detail) || !/\b(arts?|articulos?|titulo|capitulo|cap|inciso|anexo|particular)\b/.test(detail),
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
  /presupuest|\brigi\b|impuest|tribut|fiscal|ganancias|\biva\b|aranc|aduan|comerci|mercosur|mercado|inversi|deuda|financ|\bbcra\b|\bbanc|moneda|monetari|cambiari|laboral|trabaj|empleo|jubil|previsional|pension|coparticip|energ|combustible|hidrocarbur|\bgas\b|zonas frias|petrol|miner|glaciar|tarifa|pyme|industrial(?!es)|empresa|consumidor|competencia(?!s)|cabotaje|propiedad privada|hojarasca|economi|privatiz|alquiler|agropec|\bpesca|\bpuerto/;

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
