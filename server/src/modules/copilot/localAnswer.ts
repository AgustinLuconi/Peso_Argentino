import { bestSavings, describeRow, describeSaving, MarketContext } from './marketContext';

const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

interface Topic {
  readonly pattern: RegExp;
  /** Explicación sin cifras que se desactualicen. */
  readonly text: string;
  /** Secciones del informe con los valores del tema. */
  readonly sections: readonly string[];
  /** Si está, solo las filas que coinciden. */
  readonly rows?: RegExp;
  readonly withSavings?: boolean;
}

const TOPICS: readonly Topic[] = [
  {
    pattern: /\blefis?\b|pasivos? remunerad|\bpases?\b/,
    text: 'Las LEFI eran letras del Tesoro que los bancos usaban para colocar su liquidez. Reemplazaron a los pases del Banco Central en julio de 2024 y dejaron de ofrecerse el 10 de julio de 2025.',
    sections: ['Reservas, tasas e inflación'],
    rows: /base monetaria|tamar/i,
  },
  {
    pattern: /carry/,
    text: 'El carry trade consiste en vender dólares, invertir los pesos y recomprar al vencimiento. Ganás en dólares solo si el dólar sube menos que la tasa. El simulador de la sección Banco Central te dice desde qué precio perdés.',
    sections: ['Lecaps y Boncaps', 'Dólar'],
    rows: /vence|mep/i,
  },
  {
    pattern: /plazos? fijos?|billetera|cuenta remunerada|\btasas?\b|rinde|rendimiento/,
    text: 'La TNA es la tasa anual sin reinvertir los intereses. Mirá también el tope: muchas cuentas pagan esa tasa solo hasta cierto monto.',
    sections: [],
    withSavings: true,
  },
  {
    pattern: /\blecaps?\b|\bboncaps?\b|\bletras?\b/,
    text: 'Las Lecaps y los Boncaps son deuda del Tesoro en pesos a tasa fija: pagan todo al vencimiento. Si los vendés antes, el precio puede ser menor al que pagaste.',
    sections: ['Lecaps y Boncaps'],
  },
  {
    pattern: /\b(al|gd|ae)\d\d|\bbonos?\b|\btir\b|paridad|deuda/,
    text: 'Los bonos AL se rigen por ley argentina y los GD por ley de Nueva York. El AL30 y el GD30 pagan lo mismo en las mismas fechas, pero el GD suele cotizar más caro y rendir menos, porque ante un litigio se recurre a tribunales extranjeros.',
    sections: ['Bonos en dólares'],
  },
  {
    pattern: /riesgo pais/,
    text: 'El riesgo país mide cuánto más rinden los bonos argentinos en dólares que los de Estados Unidos. Cada 100 puntos equivalen a un punto porcentual.',
    sections: ['Reservas, tasas e inflación'],
    rows: /riesgo/i,
  },
  {
    pattern: /reservas|base monetaria|banco central|\bbcra\b/,
    text: 'Las reservas son los activos en moneda extranjera del Banco Central. La base monetaria son los billetes en circulación más los depósitos de los bancos en el Central.',
    sections: ['Reservas, tasas e inflación'],
    rows: /reservas|base/i,
  },
  {
    pattern: /inflacion|\bipc\b|precios/,
    text: 'La inflación mensual es la variación del índice de precios al consumidor que publica el INDEC.',
    sections: ['Reservas, tasas e inflación'],
    rows: /inflaci/i,
  },
  {
    pattern: /\brigi\b/,
    text: 'El RIGI es el régimen de incentivos para grandes inversiones creado por la Ley 27.742. En la sección Política y leyes están los montos aprobados, con su fecha, y las votaciones del Congreso.',
    sections: [],
  },
  {
    pattern: /\bacciones?\b|merval|bolsa|\bypf\b|galicia/,
    text: 'Estas son las que más se movieron en el panel líder. En Acciones y bonos está la lista completa.',
    sections: ['Acciones'],
  },
  {
    pattern: /dolar|\bmep\b|\bccl\b|\bblue\b|brecha|liquidacion/,
    text: 'El MEP y el contado con liquidación surgen de comprar un bono en pesos y venderlo en dólares. La brecha compara un dólar financiero con el mayorista.',
    sections: ['Dólar'],
  },
];

/** Respuesta sin IA: una explicación fija y los valores del momento. */
export const answerLocally = (question: string, context: MarketContext): string => {
  const text = plain(question);
  const topic = TOPICS.find((t) => t.pattern.test(text));
  if (!topic) {
    return 'No tengo una respuesta para eso. Puedo explicarte el dólar, los bonos, las Lecaps, las tasas, la inflación, las reservas o el RIGI.';
  }
  const blocks = [topic.text];
  for (const section of context.report?.sections ?? []) {
    if (!topic.sections.includes(section.title)) continue;
    const rows = section.rows.map((r) => describeRow(section, r)).filter((r) => !topic.rows || topic.rows.test(r));
    if (rows.length > 0) blocks.push([`**${section.title}**`, ...rows.map((r) => `* ${r}`)].join('\n'));
  }
  if (topic.withSavings) {
    const options = /plazos? fijos?/.test(text) ? context.savings.filter((o) => o.kind === 'term') : context.savings;
    for (const g of bestSavings(options)) {
      blocks.push([`**${g.title} con mejor tasa**`, ...g.options.map((o) => `* ${describeSaving(o)}`)].join('\n'));
    }
  }
  const expectsValues = topic.sections.length > 0 || topic.withSavings;
  if (expectsValues && blocks.length === 1) blocks.push('Ahora no tengo los valores: las fuentes no respondieron.');
  return blocks.join('\n\n');
};
