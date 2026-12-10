/**
 * The letter levels the pair trigram backs off through (#604 W4): what follows
 * a pair given the letter written just before it, what follows the last two
 * letters written and what follows the last letter, with `^` standing for the
 * root's start.
 *
 * A letter history marks each letter that continues a pair (`CONTINUES`), so
 * the `u` of `au` is read as `·u`, apart from a `u` written alone (#604 W5).
 *
 * They are not stored. Every step `before, last → next` of a fitted root that
 * has a pair before its last is counted once in the trigram table, under the
 * two-pair history `before, last`, and its letter keys depend only on those
 * two pairs. So each letter level is the two-pair level summed over the
 * histories that share a key. The one step with no pair before its last is a
 * root's first, after the edge, whose keys are all `^`; the bigram table
 * counts those after `ROOT_EDGE`.
 */
import { ROOT_EDGE, type FittedPairBigramTable } from "./fitted-pair-bigram-data.js";
import type { FittedPairTrigramTable } from "./fitted-pair-trigram-data.js";

/** The root's start, as a letter: a letter history reads the root edge as `^`. */
export const ROOT_START = "^";

/** For each history of one level, how often each pair follows it. */
export type LetterLevel = ReadonlyMap<string, ReadonlyMap<number, number>>;

export interface LetterLevels {
  /** Keyed `letterPairKey`. */
  readonly letterAndPair: LetterLevel;
  /** Keyed `lastLetters(…, 2)`. */
  readonly lastTwoLetters: LetterLevel;
  /** Keyed `lastLetters(…, 1)`. */
  readonly lastLetter: LetterLevel;
}

/**
 * The mark on a letter that continues the pair it belongs to. A history reads
 * `au` as `a·u` and `ck` as `c·k`, so a vowel group's last letter or a doubled
 * consonant's second is not counted with the same letter written alone.
 */
export const CONTINUES = "·";

/** A pair's letters as a letter history reads them, one by one: the root edge is `^`, and each letter after a pair's first is marked. */
export const historyLetters = (pair: number, letters: (pair: number) => string): readonly string[] =>
  pair === ROOT_EDGE ? [ROOT_START] : [...letters(pair)].map((letter, k) => (k === 0 ? letter : CONTINUES + letter));

/**
 * The last `n` letters written before the next pair, after `before` and
 * `last`, as a history reads them. Before a root's first pair, after the edge
 * alone, this is `^`; before its second it is `^` and the first pair's letters.
 */
export function lastLetters(before: number | undefined, last: number, n: number, letters: (pair: number) => string): string {
  const written = before === undefined ? historyLetters(last, letters) : [...historyLetters(before, letters), ...historyLetters(last, letters)];
  return written.slice(-n).join("");
}

/** The key of a pair and the letter written just before it as a history reads it, `^` for a root's first pair. */
export const letterPairKey = (before: number, last: number, letters: (pair: number) => string): string =>
  `${historyLetters(before, letters).at(-1)} ${last}`;

/** Add a flat `[pair, count, …]` list to what follows `history` in `level`. */
function addFollows(level: Map<string, Map<number, number>>, history: string, flat: readonly number[]): void {
  let counts = level.get(history);
  if (!counts) level.set(history, counts = new Map());
  for (let k = 0; k < flat.length; k += 2) counts.set(flat[k], (counts.get(flat[k]) ?? 0) + flat[k + 1]);
}

/** The three letter levels, summed from the trigram table's two-pair level and the bigram table's root starts. */
export function deriveLetterLevels(
  table: FittedPairBigramTable, trigrams: FittedPairTrigramTable, letters: (pair: number) => string,
): LetterLevels {
  const letterAndPair = new Map<string, Map<number, number>>();
  const lastTwoLetters = new Map<string, Map<number, number>>();
  const lastLetter = new Map<string, Map<number, number>>();
  const starts = table.follows[ROOT_EDGE];
  addFollows(lastTwoLetters, lastLetters(undefined, ROOT_EDGE, 2, letters), starts);
  addFollows(lastLetter, lastLetters(undefined, ROOT_EDGE, 1, letters), starts);
  for (let k = 0; k < trigrams.follows.length; k++) {
    const before = trigrams.histories[2 * k];
    const last = trigrams.histories[2 * k + 1];
    addFollows(letterAndPair, letterPairKey(before, last, letters), trigrams.follows[k]);
    addFollows(lastTwoLetters, lastLetters(before, last, 2, letters), trigrams.follows[k]);
    addFollows(lastLetter, lastLetters(before, last, 1, letters), trigrams.follows[k]);
  }
  return { letterAndPair, lastTwoLetters, lastLetter };
}
