import React, { useEffect, useState } from 'react';
import { API_CONFIG } from '@core/config/api.config';

type Connection = { readonly kind: 'checking' } | { readonly kind: 'online'; readonly ms: number } | { readonly kind: 'offline' };

const CHECK_EVERY_MS = 60_000;

/** Estado real del servidor: mide una consulta a /health en lugar de mostrar valores fijos. */
export const ConnectionStatus: React.FC = () => {
  const [state, setState] = useState<Connection>({ kind: 'checking' });

  useEffect(() => {
    let alive = true;
    const check = async () => {
      const start = performance.now();
      try {
        const res = await fetch(API_CONFIG.getEndpoint('/api/v1/health'), { signal: AbortSignal.timeout(8000) });
        if (alive) setState(res.ok ? { kind: 'online', ms: Math.round(performance.now() - start) } : { kind: 'offline' });
      } catch {
        if (alive) setState({ kind: 'offline' });
      }
    };
    check();
    const id = setInterval(check, CHECK_EVERY_MS);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  return (
    <p role="status" className="flex items-start gap-2 text-xs leading-snug text-white/65">
      <span
        aria-hidden
        className={`mt-1 h-2 w-2 rounded-full shrink-0 ${
          state.kind === 'online' ? 'bg-[#56cc9e]' : state.kind === 'offline' ? 'bg-[#f3be4e]' : 'bg-white/40'
        }`}
      />
      {state.kind === 'online' && <span className="num">Servidor conectado, {state.ms} ms</span>}
      {state.kind === 'offline' && <span>Sin conexión con el servidor. Algunos datos pueden ser de respaldo.</span>}
      {state.kind === 'checking' && <span>Conectando con el servidor</span>}
    </p>
  );
};
