import React, { useEffect, useState } from 'react';
import { API_CONFIG } from '@core/config/api.config';

type Connection =
  | { readonly kind: 'checking' | 'waking' | 'offline' }
  | { readonly kind: 'online'; readonly ms: number };

const CHECK_EVERY_MS = 60_000;
const RETRY_MS = 10_000;
/** Render duerme el servidor gratuito si nadie lo usa. Despertarlo tarda cerca de un minuto. */
const WAKING_AFTER_MS = 4000;
const TIMEOUT_MS = 90_000;

const MESSAGES = {
  checking: 'Conectando con el servidor',
  waking: 'Despertando el servidor. Puede tardar un minuto.',
  offline: 'Sin conexión con el servidor. Volvemos a intentar solos.',
} as const;

/** Estado real del servidor: mide una consulta a /health en lugar de mostrar valores fijos. */
export const ConnectionStatus: React.FC = () => {
  const [state, setState] = useState<Connection>({ kind: 'checking' });

  useEffect(() => {
    let alive = true;
    let next: ReturnType<typeof setTimeout> | undefined;
    const check = async () => {
      const start = performance.now();
      const slow = setTimeout(() => alive && setState({ kind: 'waking' }), WAKING_AFTER_MS);
      let isOnline = false;
      try {
        const res = await fetch(API_CONFIG.getEndpoint('/api/v1/health'), { signal: AbortSignal.timeout(TIMEOUT_MS) });
        isOnline = res.ok;
      } catch {
        isOnline = false;
      }
      clearTimeout(slow);
      if (!alive) return;
      setState(isOnline ? { kind: 'online', ms: Math.round(performance.now() - start) } : { kind: 'offline' });
      next = setTimeout(check, isOnline ? CHECK_EVERY_MS : RETRY_MS);
    };
    check();
    return () => {
      alive = false;
      clearTimeout(next);
    };
  }, []);

  return (
    <p role="status" className="flex items-start gap-2 text-xs leading-snug text-white/65">
      <span
        aria-hidden
        className={`mt-1 h-2 w-2 rounded-full shrink-0 ${
          state.kind === 'online' ? 'bg-[#56cc9e]' : state.kind === 'offline' ? 'bg-[#f3be4e]' : state.kind === 'waking' ? 'bg-white/60 animate-pulse' : 'bg-white/40'
        }`}
      />
      <span className="num">{state.kind === 'online' ? `Servidor conectado, ${state.ms} ms` : MESSAGES[state.kind]}</span>
    </p>
  );
};
