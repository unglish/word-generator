/**
 * The pair bigram writer (#604 W4): the pair chain at order 2. The chance of
 * a pair depends on the pair before it, so it learns that `ck` does not open
 * a root and that `te` closes one. See `fitted-pair-chain.ts`.
 */
import { createFittedPairChainWriter } from "./fitted-pair-chain.js";
import type { FittedPairBigramTable } from "./fitted-pair-bigram-data.js";
import type { Writer } from "./registry.js";

export const FITTED_PAIR_BIGRAM_WRITER_ID = "fitted-pair-bigram";

export interface FittedPairBigramConfig {
  readonly table: FittedPairBigramTable;
  /**
   * The spelling of each sound the generator can emit that no one-sound pair
   * in the table spells. A table pair always wins.
   */
  readonly fallback: Readonly<Record<string, string>>;
}

export function createFittedPairBigramWriter({ table, fallback }: FittedPairBigramConfig): Writer {
  return createFittedPairChainWriter(FITTED_PAIR_BIGRAM_WRITER_ID, { table, fallback });
}
