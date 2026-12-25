import { DollarType } from '../domain/MarketQuote';

export interface DollarDetails {
  readonly shortName: string;
  readonly settlement: string;
  readonly taxes: string;
  readonly limit: string;
  readonly market: string;
}

export const DOLLAR_DETAILS: Readonly<Record<DollarType, DollarDetails>> = {
  mayorista: {
    shortName: 'Mayorista',
    settlement: 'Inmediato',
    taxes: 'Régimen general',
    limit: 'Regulado por el BCRA',
    market: 'Mercado oficial de cambios, entre bancos',
  },
  oficial: {
    shortName: 'Oficial',
    settlement: 'Inmediato (MULC)',
    taxes: 'Sin recargo (comercio exterior e importación)',
    limit: 'Cupo mensual del BCRA, con declaración jurada',
    market: 'Banco Central (MULC)',
  },
  mep: {
    shortName: 'MEP',
    settlement: '1 día hábil (bonos AL30 o GD30)',
    taxes: 'Exento de Impuesto PAIS y Ganancias',
    limit: 'Sin límite para personas y empresas',
    market: 'Bolsas y Mercados Argentinos (BYMA)',
  },
  ccl: {
    shortName: 'Contado con liqui',
    settlement: '1 día hábil para girar al exterior',
    taxes: 'Exento de retenciones impositivas',
    limit: 'Sin tope con fondos declarados',
    market: 'BYMA y mercado internacional (cable)',
  },
  cripto: {
    shortName: 'Cripto',
    settlement: 'Inmediato, todos los días del año',
    taxes: 'Sin impuestos bancarios directos',
    limit: 'P2P o exchange regulado, según KYC',
    market: 'Plataformas cripto (USDT y USDC)',
  },
  blue: {
    shortName: 'Blue',
    settlement: 'Inmediato en efectivo',
    taxes: 'Mercado informal, no bancarizado',
    limit: 'Según el efectivo disponible en plaza',
    market: 'Mercado informal',
  },
  tarjeta: {
    shortName: 'Tarjeta',
    settlement: 'Al liquidar el resumen',
    taxes: '30% Impuesto PAIS y 30% percepción de Ganancias (60% en total)',
    limit: 'El límite de crédito de la tarjeta',
    market: 'Entidades emisoras de tarjetas',
  },
};
