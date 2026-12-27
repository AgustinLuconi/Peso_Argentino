import { localDay } from '../dolar/dollarHistory';

export type Chamber = 'Senado' | 'Diputados';

export interface VoteRecord {
  readonly chamber: Chamber;
  /** ISO 8601 */
  readonly at: string;
  /** Identifica el proyecto entre las votaciones de un día. */
  readonly key: string;
  /** Nombre del proyecto, ya legible. */
  readonly bill: string;
  /** La votación decide el proyecto completo y no un artículo. */
  readonly isGeneral: boolean;
  /** Una cámara acepta los cambios de la otra: si se aprueba, es ley. */
  readonly isFinal: boolean;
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
  /** Con esta votación se convirtió en ley. Si no se sabe, `false`. */
  readonly isLaw: boolean;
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
  [/REP\. ?ARG\b\.?/gi, 'REPÚBLICA ARGENTINA'],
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
  [/\bGRAL\b\.?/gi, 'GENERAL'],
  [/\bCORRESP\b\.?/gi, 'CORRESPONDIENTE'],
  [/\bGOB\b\./gi, 'GOBIERNO'],
  [/-?\bEEUU(?: DE AM[EÉ]RICA)?-?/gi, 'ESTADOS UNIDOS'],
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
    .replace(/[ .,;-]+$/, '')
    .replace(/(?<=[^., ])(?<! de)(?= MODIFICACIÓN$)/, '.');
  const base =
    raw !== raw.toUpperCase()
      ? full
      : full
          .split(' ')
          .map((w) => (ACRONYM.test(w.replace(/[^A-ZÑ]/g, '')) ? w : w.toLowerCase()))
          .join(' ')
          .replace(/(^[^\p{L}]*|\. )(\p{Ll})/gu, (_m, start: string, letter: string) => start + letter.toUpperCase());
  return base
    .replace(PROPER_NAMES, capitalize)
    .replace(/(?<=República de )\p{Ll}/gu, (letter) => letter.toUpperCase())
    .replace(/(?<!\p{L})s[uú]per rigi(?!\p{L})/giu, 'Súper RIGI');
};

const ORDER_OF_DAY = /^O\.? ?D\.? ?(?:N[°º] ?)?\d+(?:\/\d+)?(?![\d;,/]| y )[ .:-]*/i;
const PROCEDURAL =
  /mocion|apartamiento|cuestion de privilegio|plan de labor|cuarto intermedio|vuelta a comision|sobre tablas|preferencia|pliego|acuerdo para|designacion|juramento/;
/** Declaraciones honorarias. */
const HONORARY = /capital (nacional|simbolica)|dia nacional|heroes? nacional|fiesta nacional/;
/** Paquetes de varios temas votados juntos, sin un nombre que diga qué son. */
const BUNDLE = /^(od\b|acuerdos$|transferencias$|tratados internac|acuerdos para|a \d)/;

interface Fields {
  readonly name: string;
  readonly title: string;
  readonly key: string;
  readonly isGeneral: boolean;
  readonly isFinal: boolean;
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
      key: plain(f.key),
      bill: readable(f.name),
      isGeneral: f.isGeneral,
      isFinal: f.isFinal,
      approved: /^afirmativ/i.test(result),
      yes,
      no,
      abstentions: count(row.abstenciones) ?? 0,
    },
  ];
};

const rowsOf = (raw: unknown): Record<string, unknown>[] => (Array.isArray(raw) ? raw.filter(isRecord) : []);

const FINAL = /aceptacion de las modif/;

export const parseSenate = (raw: unknown): VoteRecord[] =>
  rowsOf(raw).flatMap((row) => {
    const title = text(row.titulo);
    const project = text(row.proyecto).replace(ORDER_OF_DAY, '');
    // Si el título trae el nombre completo es mejor que el proyecto, que suele ser una sigla:
    // "Régimen de Incentivo para Inversiones Relevantes. Artículo 3. O.D. 413/2026" frente a "OD 413/26 - RIIR"
    // Algunos títulos son solo el número de expediente: "S-611/26-PL"
    const isCode = /^(O\. ?D\.|[A-Z]{1,3}-\d)/i.test(title);
    const fullName = isCode ? '' : title.split(/\. (?=\p{Lu})| O\. ?D\. ?\d/u)[0];
    const name = fullName || project;
    const detail = plain(`${title} ${text(row.descripcion)}`);
    return toRecord('Senado', row, {
      name,
      title,
      key: project || name,
      // "Presupuesto General de la Administración... Artículo 67" no es una votación en general
      isGeneral: /\ben (general|gral)\b/.test(detail) || !/\b(arts?|articulos?|tit|titulo|capitulo|cap|inciso|anexo|particular)\b/.test(detail),
      isFinal: FINAL.test(detail),
      yes: row.afirmativos,
      no: row.negativos,
    });
  });

const PROCEDURE_TAIL =
  /[ .,-]+(?:DICT\.|DICTAMEN|VOT\.?|VOTACI[OÓ]N|CAP[IÍ]TULO|T[IÍ]TULO|ARTS?\.|ART[IÍ]CULOS?|EN GRAL|EN GENERAL|EN PART|ACEPTACI[OÓ]N DE LAS)(?![\p{L}]).*$/iu;

export const parseDeputies = (raw: unknown): VoteRecord[] =>
  rowsOf(raw).flatMap((row) => {
    const title = text(row.titulo);
    const name = title.replace(ORDER_OF_DAY, '').replace(PROCEDURE_TAIL, '').replace(/[ .,-]+$/, '');
    const isFinal = FINAL.test(plain(title));
    return toRecord('Diputados', row, {
      name,
      title,
      key: name,
      isGeneral: isFinal || /\ben (gral|general)\b/.test(plain(title)),
      isFinal,
      yes: row.votosAfirmativos,
      no: row.votosNegativos,
    });
  });

const ECONOMIC =
  /presupuest|\brigi\b|impuest|tribut|fiscal|ganancias|\biva\b|aranc|aduan|comerci|mercosur|mercado|inversi|deuda|financ|\bbcra\b|\bbanc|moneda|monetari|cambiari|laboral|trabaj|empleo|jubil|previsional|pension|coparticip|energ|combustible|hidrocarbur|\bgas\b|zonas? fria|petrol|miner|glaciar|tarifa|pyme|industrial(?!es)|empresa|consumidor|competencia(?!s)|cabotaje|propiedad privada|hojarasca|economi|privatiz|alquiler|agropec|\bpesca/;

/** Junta las votaciones de un mismo proyecto en un día y se queda con la general. */
export const groupVotes = (records: readonly VoteRecord[]): BillVote[] => {
  const groups = new Map<string, VoteRecord[]>();
  for (const record of records) {
    const id = `${record.chamber}|${localDay(new Date(record.at))}|${record.key}`;
    groups.set(id, [...(groups.get(id) ?? []), record]);
  }
  return [...groups]
    .flatMap(([id, group]) => {
      // Si la votación en general se repite, vale la última
      const main = group.filter((r) => r.isGeneral).sort((a, b) => b.at.localeCompare(a.at))[0];
      if (!main) return [];
      const { chamber, bill, approved, yes, no, abstentions, at } = main;
      const vote: BillVote = {
        id,
        chamber,
        day: localDay(new Date(at)),
        bill,
        approved,
        yes,
        no,
        abstentions,
        otherVotes: group.filter((r) => !r.isGeneral).length,
        isEconomic: ECONOMIC.test(plain(bill)),
        isLaw: approved && main.isFinal,
      };
      return [{ at, vote }];
    })
    .sort((a, b) => b.at.localeCompare(a.at))
    .map((g) => g.vote);
};
