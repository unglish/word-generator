/**
 * The pair trigram writer (#604 W4): the pair chain at order 3. The chance of
 * a pair depends on the two pairs before it, backing off through the letter
 * before the last pair, the last pair, the last two letters and the last
 * letter to the pair's share of all pairs. A pair the next letter would
 * misread, as `c` for /k/ before e, has no chance there, nor has a `ck` after
 * anything but a short vowel letter. Where a two-sound pair can start, the
 * join table sets the odds of one pair against two.
 * See `fitted-pair-chain.ts`.
 */
import { createFittedPairChainWriter, type MisreadPair, type ShortVowelPair } from "./fitted-pair-chain.js";
import type { FittedPairBigramConfig } from "./fitted-pair-bigram.js";
import type { JoinOdds } from "./fitted-pair-joins.js";
import type { FittedPairTrigramTable } from "./fitted-pair-trigram-data.js";
import type { Writer } from "./registry.js";

export const FITTED_PAIR_TRIGRAM_WRITER_ID = "fitted-pair-trigram";

export interface FittedPairTrigramConfig extends FittedPairBigramConfig {
  /** Two-pair histories, numbered by `table`'s pairs. The letter levels are summed from them and `table`. */
  readonly trigrams: FittedPairTrigramTable;
  /** Pairs that read as another sound before some letters: no root holds one there. */
  readonly misread: readonly MisreadPair[];
  /** Pairs that follow only one letter spelling a short vowel (`ck`): no root holds one elsewhere. Absent: none. */
  readonly afterShortVowel?: readonly ShortVowelPair[];
  /**
   * The odds that one pair spells two sounds, from the join table fitted
   * with `table`. Absent: the chain's own odds stand.
   */
  readonly joins?: JoinOdds;
}

export function createFittedPairTrigramWriter({ table, trigrams, fallback, misread, afterShortVowel, joins }: FittedPairTrigramConfig): Writer {
  return createFittedPairChainWriter(FITTED_PAIR_TRIGRAM_WRITER_ID, { table, trigrams, fallback, misread, afterShortVowel, joins });
}
