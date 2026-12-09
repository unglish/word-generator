/**
 * The pair trigram table (#604 W4), built from the aligned audited roots by
 * `npm run fit:writer-tables` (`evaluation/corpus/build-fitted-writer-data.ts`)
 * in the same run as the pair bigram table, whose pair numbers it uses.
 * Loaded with a static JSON import so the browser bundle never pulls in
 * `node:fs`.
 */
import table from "./data/fitted-pair-trigram-v1.json" with { type: "json" };
import type { FittedPairBigramTable } from "./fitted-pair-bigram-data.js";
import type { FittedTableSource } from "./fitted-writer-data.js";

export const FITTED_PAIR_TRIGRAM_TABLE_VERSION = "fitted-pair-trigram-v1" as const;

export interface FittedPairTrigramTable {
  readonly version: typeof FITTED_PAIR_TRIGRAM_TABLE_VERSION;
  readonly source: FittedTableSource;
  /** How many entries the pair bigram table's `pairs` has. Pair numbers here index that list. */
  readonly pairCount: number;
  /**
   * Each two-pair history seen in an aligned root, flat as
   * `[before, last, before, last, …]` in pair order. The root edge opens a
   * root once, so the first pair of a root has no two-pair history and the
   * second has `[ROOT_EDGE, first]`.
   */
  readonly histories: readonly number[];
  /**
   * For each history, the pairs that follow it and how often, flat as
   * `[pair, count, pair, count, …]` in pair order. `ROOT_EDGE` following a
   * history ends the root.
   */
  readonly follows: readonly (readonly number[])[];
}

const bundledTable = table as FittedPairTrigramTable;

/** The bundled trigram table, checked against the bigram table whose pair numbers it uses. */
export function loadFittedPairTrigramTable(bigram: FittedPairBigramTable): FittedPairTrigramTable {
  if (bundledTable.version !== FITTED_PAIR_TRIGRAM_TABLE_VERSION) {
    throw new Error(`Unexpected pair trigram table version: ${bundledTable.version}`);
  }
  if (bundledTable.pairCount !== bigram.pairs.length
    || bundledTable.source.alignedDigest !== bigram.source.alignedDigest) {
    throw new Error("The pair trigram table was not fitted with the pair bigram table.");
  }
  return bundledTable;
}
