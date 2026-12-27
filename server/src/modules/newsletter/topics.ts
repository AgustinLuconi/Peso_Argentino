export const TOPIC_IDS = [
  'dolar_brecha',
  'macro_inflacion',
  'bonos_lecaps',
  'acciones_merval',
  'rigi_energia',
  'balance_bcra',
  'fed_tasas_usa',
  'commodities_agro_oil',
  'wall_street_global',
  'fmi_deuda_externa',
] as const;

export type TopicId = (typeof TOPIC_IDS)[number];
export const isTopicId = (value: unknown): value is TopicId => TOPIC_IDS.some((id) => id === value);
