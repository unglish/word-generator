/**
 * The pair trigram writer (#604 W4): the pair chain at order 3. The chance of
 * a pair depends on the two pairs before it, backing off through the letter
 * before the last pair, the last pair, the last two letters and the last
 * letter to the pair's share of all pairs. See `fitted-pair-chain.ts`.
 */
import { createFittedPairChainWriter } from "./fitted-pair-chain.js";
import type { FittedPairBigramConfig } from "./fitted-pair-bigram.js";
import type { FittedPairTrigramTable } from "./fitted-pair-trigram-data.js";
import type { Writer } from "./registry.js";

export const FITTED_PAIR_TRIGRAM_WRITER_ID = "fitted-pair-trigram";

export interface FittedPairTrigramConfig extends FittedPairBigramConfig {
  /** Two-pair histories, numbered by `table`'s pairs. The letter levels are summed from them and `table`. */
  readonly trigrams: FittedPairTrigramTable;
}

export function createFittedPairTrigramWriter({ table, trigrams, fallback }: FittedPairTrigramConfig): Writer {
  return createFittedPairChainWriter(FITTED_PAIR_TRIGRAM_WRITER_ID, { table, trigrams, fallback });
}
