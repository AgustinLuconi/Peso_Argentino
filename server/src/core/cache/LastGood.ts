/** Guarda la última respuesta buena de una fuente y la reutiliza un tiempo si la fuente falla. */
export class LastGood<T> {
  private readonly entries = new Map<string, { readonly at: number; readonly value: T }>();
  private readonly pending = new Map<string, Promise<T | null>>();

  constructor(
    private readonly freshMs: number,
    private readonly maxStaleMs: number
  ) {}

  /** `null` si la fuente falla y no hay nada guardado. Nunca lanza un error. */
  get(key: string, load: () => Promise<T | null>): Promise<T | null> {
    const entry = this.entries.get(key);
    if (entry && Date.now() - entry.at < this.freshMs) return Promise.resolve(entry.value);
    const running = this.pending.get(key);
    if (running) return running;

    const request = load()
      .then((value) => {
        if (value !== null) this.entries.set(key, { at: Date.now(), value });
        return value;
      })
      .catch((error: unknown) => {
        console.warn(`[LastGood] ${key}:`, error instanceof Error ? error.message : error);
        return null;
      })
      .then((value) => value ?? (entry && Date.now() - entry.at < this.maxStaleMs ? entry.value : null))
      .finally(() => this.pending.delete(key));
    this.pending.set(key, request);
    return request;
  }
}
