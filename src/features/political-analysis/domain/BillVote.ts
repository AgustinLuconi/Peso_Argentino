export interface BillVote {
  readonly id: string;
  readonly chamber: 'Senado' | 'Diputados';
  /** AAAA-MM-DD */
  readonly day: string;
  readonly bill: string;
  readonly approved: boolean;
  readonly yes: number;
  readonly no: number;
  readonly abstentions: number;
  /** Votaciones de artículos del mismo proyecto. */
  readonly otherVotes: number;
  readonly isEconomic: boolean;
  /** Con esta votación se convirtió en ley. */
  readonly isLaw: boolean;
}

export interface CongressOverview {
  readonly votes: readonly BillVote[];
  /** Cámaras que no respondieron. */
  readonly missing: readonly BillVote['chamber'][];
}
