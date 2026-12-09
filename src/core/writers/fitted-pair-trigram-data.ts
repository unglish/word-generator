/**
 * The pair trigram table (#604 W4), built from the aligned audited roots by
 * `npm run fit:writer-tables` (`evaluation/corpus/build-fitted-writer-data.ts`)
 * in the same run as the pair bigram table, whose pair numbers it uses.
 * Loaded with a static JSON import so the browser bundle never pulls in
 * `node:fs`.
 */
import table from "./data/fitted-pair-trigram-v2.json" with { type: "json" };
import { ROOT_EDGE, type FittedPairBigramTable } from "./fitted-pair-bigram-data.js";
import type { FittedTableSource } from "./fitted-writer-data.js";

export const FITTED_PAIR_TRIGRAM_TABLE_VERSION = "fitted-pair-trigram-v2" as const;

/** For each letter history, the pairs that follow it and how often, flat as `[pair, count, …]` in pair order. */
export type LetterFollows = Readonly<Record<string, readonly number[]>>;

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
  /**
   * What follows a pair given the letter written just before it, keyed
   * `letterPairKey`. A root's first pair has `^` before it.
   */
  readonly letterAndPair: LetterFollows;
  /** What follows the last two letters written, keyed `lastLetters(…, 2)`. */
  readonly lastTwoLetters: LetterFollows;
  /** What follows the last letter written, keyed `lastLetters(…, 1)`. */
  readonly lastLetter: LetterFollows;
}

/** The root's start, as a letter: a letter history reads the root edge as `^`. */
export const ROOT_START = "^";

/** A pair's letters as a letter history reads them: the root edge is `^`. */
const historyLetters = (pair: number, letters: (pair: number) => string) => pair === ROOT_EDGE ? ROOT_START : letters(pair);

/**
 * The last `n` letters written before the next pair, after `last` and, when
 * there is one, `before`. Before a root's first pair this is `^`; before its
 * second it is `^` and the first pair's letters.
 */
export function lastLetters(before: number | undefined, last: number, n: number, letters: (pair: number) => string): string {
  const tail = last === ROOT_EDGE || before === undefined ? "" : historyLetters(before, letters);
  return (tail + historyLetters(last, letters)).slice(-n);
}

/** The key of a pair and the letter written just before it, `^` for a root's first pair. */
export const letterPairKey = (before: number, last: number, letters: (pair: number) => string): string =>
  `${historyLetters(before, letters).slice(-1)} ${last}`;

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
