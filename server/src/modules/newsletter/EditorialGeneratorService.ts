export interface EditorialContext {
  readonly cclPrice: number;
  readonly oficialPrice: number;
  readonly mepPrice: number;
  readonly breachPercent: number;
  readonly riesgoPais: number;
  readonly reservasUsdM: number;
  readonly topNewsHeadline?: string;
}

export interface EditorialOutput {
  readonly executiveSummary: string;
  readonly keyHighlights: readonly string[];
}

export class EditorialGeneratorService {
  /**
   * Genera el comentario editorial y puntos clave del cierre de mercados
   * utilizando Google Gemini Flash (Free Tier) o el motor analítico institucional local.
   */
  static async generateEditorial(context: EditorialContext): Promise<EditorialOutput> {
    const apiKey = process.env.GEMINI_API_KEY;

    if (apiKey) {
      try {
        const prompt = `Eres el editor en jefe institucional de "Peso Argentino Intelligence".
Redacta el Resumen Ejecutivo y 4 Puntos Clave para el newsletter corporativo de cierre de mercados.
Usa tono profesional, institucional, riguroso, sin jerga informal ni emojis.

Variables de la jornada:
- Dólar CCL: $${context.cclPrice.toFixed(2)}
- Dólar Oficial Mayorista: $${context.oficialPrice.toFixed(2)}
- Dólar MEP: $${context.mepPrice.toFixed(2)}
- Brecha Cambiaria CCL/Oficial: ${context.breachPercent.toFixed(2)}%
- Riesgo País EMBI+: ${context.riesgoPais} bps
- Reservas Internacionales Brutas: USD ${context.reservasUsdM.toLocaleString('es-AR')} M
${context.topNewsHeadline ? `- Noticia Destacada: ${context.topNewsHeadline}` : ''}

Devuelve estrictamente un JSON con esta estructura:
{
  "executiveSummary": "Párrafo de 3 a 4 oraciones resumiendo el comportamiento cambiario, monetario y de bonos.",
  "keyHighlights": [
    "Punto clave 1...",
    "Punto clave 2...",
    "Punto clave 3...",
    "Punto clave 4..."
  ]
}`;

        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: 'application/json',
            },
          }),
        });

        if (response.ok) {
          const json = await response.json();
          const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
          if (rawText) {
            const parsed = JSON.parse(rawText);
            if (parsed.executiveSummary && Array.isArray(parsed.keyHighlights)) {
              return {
                executiveSummary: parsed.executiveSummary,
                keyHighlights: parsed.keyHighlights,
              };
            }
          }
        }
      } catch (err) {
        console.warn('[EditorialGeneratorService] ⚠️ Fallback analítico activado:', err);
      }
    }

    // Motor Analítico Local (Deterministic Financial NLP)
    const formattedCcl = context.cclPrice.toLocaleString('es-AR', { minimumFractionDigits: 2 });
    const formattedOficial = context.oficialPrice.toLocaleString('es-AR', { minimumFractionDigits: 2 });
    const formattedMep = context.mepPrice.toLocaleString('es-AR', { minimumFractionDigits: 2 });

    const executiveSummary =
      `Jornada financiera caracterizada por una brecha cambiaria consolidada en ${context.breachPercent.toFixed(2)}% entre el Dólar CCL ($${formattedCcl}) y el Dólar Oficial Mayorista ($${formattedOficial}). ` +
      `En el plano monetario, las Reservas Internacionales Brutas se ubican en USD ${context.reservasUsdM.toLocaleString('es-AR')} millones, mientras que el Riesgo País EMBI+ de J.P. Morgan operó en la zona de los ${context.riesgoPais} puntos básicos. ` +
      `La curva de deuda soberana en dólares y letras a tasa fija mantuvo cotizaciones firmes ante la continua demanda de cobertura y carry trade.`;

    const keyHighlights: string[] = [
      `Dólar CCL finalizó la rueda en $${formattedCcl} con una brecha cambiaria relativa del ${context.breachPercent.toFixed(2)}% vs Mayorista.`,
      `Dólar MEP cerró en $${formattedMep}, manteniendo acotado el costo del canje cable bursátil hacia cuentas del exterior.`,
      `El Banco Central preserva un stock de Reservas Brutas de USD ${context.reservasUsdM.toLocaleString('es-AR')} millones, consolidando estabilidad cambiaria.`,
      context.topNewsHeadline
        ? `Destacado de la rueda: ${context.topNewsHeadline}`
        : `Riesgo País se mantuvo en ${context.riesgoPais} bps con paridades de bonos soberanos AL30 y GD30 en niveles máximos del ciclo.`,
    ];

    return {
      executiveSummary,
      keyHighlights,
    };
  }
}
