import { BondDetail } from '../domain/BondDetail';

export interface BondRepositoryPort {
  getBondByTicker(ticker: string): Promise<BondDetail>;
}
