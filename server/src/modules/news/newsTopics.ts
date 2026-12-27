export const NEWS_TOPICS = ['dolar', 'bonos', 'precios', 'empresas', 'energia', 'politica', 'mundo'] as const;
export type NewsTopic = (typeof NEWS_TOPICS)[number];

/** Palabras que definen cada tema, sin tildes. `*` acepta cualquier terminación. */
const WORDS: Readonly<Record<NewsTopic, readonly string[]>> = {
  dolar: ['dolar', 'dolares', 'blue', 'mep', 'ccl', 'brecha', 'cambiari*', 'bcra', 'banco central', 'reservas', 'cepo', 'tipo de cambio', 'bandas'],
  bonos: ['bonos', 'deuda', 'credito', 'creditos', 'mora', 'riesgo pais', 'lecap', 'lecaps', 'boncap', 'boncaps', 'licitacion', 'bonistas', 'fmi', 'tesoro', 'al30', 'gd30', 'plazo fijo', 'plazos fijos', 'tasa', 'tasas'],
  precios: ['inflacion', 'ipc', 'precios', 'canasta', 'salario', 'salarios', 'sueldo', 'sueldos', 'jubilacion', 'jubilaciones', 'jubilados', 'paritaria', 'paritarias', 'tarifa', 'tarifas', 'consumo', 'alquiler', 'alquileres', 'aumento', 'aumentos', 'anses', 'auh'],
  empresas: ['acciones', 'merval', 'adr', 'adrs', 'cedear', 'cedears', 'bolsa', 'empresa', 'empresas', 'banco', 'bancos', 'mercado libre', 'inversion', 'inversiones', 'inversor*', 'rigi', 'pymes', 'industria*'],
  energia: ['ypf', 'vaca muerta', 'petrole*', 'gas', 'gnl', 'miner*', 'litio', 'cobre', 'soja', 'maiz', 'trigo', 'campo', 'cosecha', 'retenciones', 'nafta', 'combustible*', 'energia', 'energetic*', 'electric*'],
  politica: ['milei', 'gobierno', 'congreso', 'senado', 'senadores', 'diputados', 'ley', 'decreto', 'caputo', 'presupuesto', 'eleccion*', 'gobernador*', 'reforma', 'ministro', 'ministerio', 'arca', 'impuesto', 'impuestos', 'monotributo'],
  mundo: ['wall street', 'fed', 'reserva federal', 'trump', 'estados unidos', 'eeuu', 'ee.uu', 'ee. uu', 'china', 'brasil', 'europa', 'nasdaq', 's&p 500', 'bitcoin', 'cripto*', 'global*', 'aranceles', 'oro', 'medio oriente', 'rusia', 'iran'],
};

const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const PATTERNS = NEWS_TOPICS.map((topic) => {
  const words = WORDS[topic].map((w) => {
    const escaped = w.replace(/\*$/, '').replace(/[.&]/g, '\\$&');
    return w.endsWith('*') ? `${escaped}[a-z]*` : escaped;
  });
  return [topic, new RegExp(`(?<![a-z0-9])(?:${words.join('|')})(?![a-z0-9])`)] as const;
});

export const topicsOf = (title: string): NewsTopic[] => {
  const text = plain(title);
  return PATTERNS.flatMap(([topic, pattern]) => (pattern.test(text) ? [topic] : []));
};
