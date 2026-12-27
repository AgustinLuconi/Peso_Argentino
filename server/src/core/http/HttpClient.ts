import { recordCall } from './sourceStatus';

export interface RequestOptions extends RequestInit {
  timeoutMs?: number;
}

export class HttpClient {
  static get<T>(url: string, options: RequestOptions = {}): Promise<T> {
    return this.request(url, options, async (response) => (await response.json()) as T);
  }

  static getText(url: string, options: RequestOptions = {}): Promise<string> {
    return this.request(url, options, (response) => response.text());
  }

  private static async request<T>(
    url: string,
    options: RequestOptions,
    read: (response: Response) => Promise<T>
  ): Promise<T> {
    const { timeoutMs = 15000, ...fetchOptions } = options;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const start = performance.now();
    let responded = false;

    try {
      const response = await fetch(url, {
        ...fetchOptions,
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'PesoArgentino-Backend/1.0',
          ...(fetchOptions.headers || {}),
        },
      });

      clearTimeout(timer);
      // Un 404 es una respuesta válida: la fuente funciona, pero no tiene ese dato
      responded = true;
      recordCall(url, response.ok || response.status === 404, performance.now() - start);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} from ${url}`);
      }

      return await read(response);
    } catch (err: any) {
      clearTimeout(timer);
      if (!responded) recordCall(url, false, performance.now() - start);
      if (err.name === 'AbortError') {
        throw new Error(`Timeout after ${timeoutMs}ms calling ${url}`);
      }
      throw err;
    }
  }
}
