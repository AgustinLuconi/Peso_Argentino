import { useCallback, useEffect, useState } from 'react';
import { MarketData } from '../application/MarketRepositoryPort';
import { BackendMarketRepository } from '../infrastructure/BackendMarketRepository';

const REFRESH_EVERY_MS = 60_000;
const repository = new BackendMarketRepository();

/** Datos de mercado, que se actualizan solos mientras la vista está abierta. */
export const useMarkets = () => {
  const [data, setData] = useState<MarketData | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const result = await repository.getMarketData();
        if (!alive) return;
        setData(result);
        setHasFailed(false);
      } catch (error) {
        console.warn('[useMarkets]', error);
        if (alive) setHasFailed(true);
      }
    };
    load();
    const id = setInterval(load, REFRESH_EVERY_MS);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setHasFailed(false);
    setAttempt((n) => n + 1);
  }, []);

  return { data, hasFailed, retry };
};
