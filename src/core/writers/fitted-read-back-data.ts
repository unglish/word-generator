/**
 * The read-back table (#604 W4), built from the aligned audited roots by
 * `npm run fit:writer-tables` (`evaluation/corpus/build-fitted-writer-data.ts`)
 * in the same run as the pair tables. Loaded with a static JSON import so the
 * browser bundle never pulls in `node:fs`.
 */
import table from "./data/fitted-read-back-v1.json" with { type: "json" };
import type { PairCounts, PairHistoryCounts } from "./pair-chain-model.js";
import type { ReadBackBucket } from "./read-back.js";
import type { FittedTableSource } from "./fitted-writer-data.js";

export const FITTED_READ_BACK_TABLE_VERSION = "fitted-read-back-v1" as const;

export interface FittedReadBackTable {
  readonly version: typeof FITTED_READ_BACK_TABLE_VERSION;
  readonly source: FittedTableSource;
  /**
   * The pair chain at order 3 over the aligned roots with each vowel keyed by
   * its syllable's stress: `a æ~p`, `er ɚ~u`, `le ə~u l`. `p` is primary,
   * `s` secondary and `u` unstressed. Numbered and counted as the pair bigram
   * table is; entry `ROOT_EDGE` is the root edge.
   */
  readonly pairs: PairCounts;
  /** Two-pair histories over those pairs, as the pair trigram table keeps them. */
  readonly histories: PairHistoryCounts;
  /**
   * Below this score a spelling is flagged: the 5th percentile of the
   * dictionary's own spellings read back, each by a reader fitted without
   * the root's scorer fold, by the root's vowel count.
   */
  readonly thresholds: Readonly<Record<ReadBackBucket, number>>;
}

const bundledTable = table as FittedReadBackTable;

export function loadFittedReadBackTable(): FittedReadBackTable {
  if (bundledTable.version !== FITTED_READ_BACK_TABLE_VERSION) {
    throw new Error(`Unexpected read-back table version: ${bundledTable.version}`);
  }
  return bundledTable;
}
