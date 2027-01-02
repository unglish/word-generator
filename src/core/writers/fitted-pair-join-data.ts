/**
 * The pair join table (#604 W5), built from the aligned audited roots by
 * `npm run fit:writer-tables` (`evaluation/corpus/writer-fit.ts`)
 * in the same run as the pair tables. For each two sounds that some pair
 * spells as one, as `x` spells /k s/ and `le` spells /ə l/, it counts how
 * often a root spelled them with one pair (joined) and how often with a
 * one-sound pair followed by the second sound (split), by the last letter
 * written before them and the sound after.
 */
import type { FittedTableSource } from "./fitted-pair-bigram-data.js";

/** The start of a root, where the last letter written would be. */
export const ROOT_START = "^";

export const FITTED_PAIR_JOIN_TABLE_VERSION = "fitted-pair-join-v1" as const;

/**
 * The class of the last letter written before two sounds: `V` a vowel
 * letter, `N` the letter n, `C` any other letter, `^` the root's start.
 */
export type JoinBefore = "V" | "N" | "C" | "^";

/** What follows two sounds: `V` a vowel, `C` a consonant, `$` the root's end. */
export type JoinFollows = "V" | "C" | "$";

/** How often two sounds were spelled with one pair, and how often with two: `[joined, split]`. */
export type JoinCounts = readonly number[];

export interface FittedPairJoinTable {
  readonly version: typeof FITTED_PAIR_JOIN_TABLE_VERSION;
  readonly source: FittedTableSource;
  /**
   * For each two sounds that a pair in two or more fitted roots spells as
   * one, keyed `a b` with plain sounds, the counts by context, keyed
   * `joinContext`. Each pair that starts at the first sound with the second
   * after it is one count.
   */
  readonly windows: Readonly<Record<string, Readonly<Record<string, JoinCounts>>>>;
}

/** The sound after two sounds, and whether it is a vowel (a sound in a nucleus). */
export interface JoinAfter {
  readonly sound: string;
  readonly vowel: boolean;
}

/** The class of the last letter written, `^` at the root's start. */
export function joinBefore(letter: string): JoinBefore {
  if (letter === ROOT_START) return "^";
  if ("aeiouy".includes(letter)) return "V";
  return letter === "n" ? "N" : "C";
}

/** What follows two sounds; `undefined` is the root's end. */
export const joinFollows = (after: JoinAfter | undefined): JoinFollows => !after ? "$" : after.vowel ? "V" : "C";

/**
 * A context's key: the last letter written, what follows, and inside a root
 * the sound after, as `e C t`; at the root's end `e $`.
 */
export const joinContext = (letter: string, after: JoinAfter | undefined): string =>
  after ? `${letter} ${joinFollows(after)} ${after.sound}` : `${letter} ${joinFollows(after)}`;
