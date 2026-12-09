/**
 * The pair chain's probabilities (#604 W4), shared by the pair chain writer
 * and the read-back reader.
 *
 * A pair is a letter group with the one or two sounds it spells, as `ck k` or
 * `x k s`. The chance of a pair after the one before it is Witten-Bell
 * smoothed down to the pair's share of all pairs:
 * P(w | b) = (c(b, w) + T(b)·P(w)) / (c(b) + T(b)). With two-pair histories,
 * P(w | a b) = (c(ab, w) + T(ab)·P(w | b)) / (c(ab) + T(ab)), and a history
 * the table never saw takes P(w | b).
 */
import { ROOT_EDGE } from "./fitted-pair-bigram-data.js";

/** Pairs and what follows each, as the pair bigram table stores them. */
export interface PairCounts {
  /** `letters sound [sound]`, joined by spaces; entry `ROOT_EDGE` is the root edge. */
  readonly pairs: readonly string[];
  /** For each pair, `[pair, count, …]` of the pairs that follow it. */
  readonly follows: readonly (readonly number[])[];
}

/** Two-pair histories, as the pair trigram table stores them. */
export interface PairHistoryCounts {
  /** `[before, last, …]` for each history, numbered by the pairs of `PairCounts`. */
  readonly histories: readonly number[];
  /** For each history, `[pair, count, …]` of the pairs that follow it. */
  readonly follows: readonly (readonly number[])[];
}

/** No two-pair history: before the root edge, or one the table never saw. */
export const UNSEEN = -1;

export interface PairChainModel {
  /** Each pair's letters: the table's pairs, then one pair per fallback sound. */
  readonly letters: readonly string[];
  /** The sounds each pair spells. Empty for the root edge. */
  readonly sounds: readonly (readonly string[])[];
  /** Pairs by the sounds they spell, joined by spaces; one-sound pairs in table order. */
  readonly startingWith: ReadonlyMap<string, readonly number[]>;
  /** Whether the model has two-pair histories (order 3). */
  readonly ordered3: boolean;
  /** P(next | history pair), backed off to `next`'s share of all pairs. */
  pairProbability(history: number, next: number): number;
  /** The two-pair history `before last`, or `UNSEEN`. */
  twoPairHistory(before: number, last: number): number;
  /** P(next | two-pair history), given `lower` = P(next | last pair). */
  historyProbability(history: number, next: number, lower: number): number;
}

/** A smoothing level: for each history, its followers' counts, and T(h) and c(h) + T(h). */
interface Level {
  readonly counts: readonly ReadonlyMap<number, number>[];
  readonly types: Float64Array;
  readonly denominator: Float64Array;
}

function countLevel(follows: readonly (readonly number[])[], unigram?: number[]): Level {
  const types = new Float64Array(follows.length);
  const denominator = new Float64Array(follows.length);
  const counts = follows.map((flat, history) => {
    const next = new Map<number, number>();
    let total = 0;
    for (let k = 0; k < flat.length; k += 2) {
      next.set(flat[k], flat[k + 1]);
      if (unigram) unigram[flat[k]] += flat[k + 1];
      total += flat[k + 1];
    }
    types[history] = next.size;
    denominator[history] = total + next.size;
    return next;
  });
  return { counts, types, denominator };
}

const pairKey = (sounds: readonly string[]) => sounds.join(" ");

/**
 * Build the model from a pair table, its two-pair histories when it has
 * them, and the spelling of each sound no one-sound pair spells. Each such
 * sound becomes a pair seen once, with nothing seen before or after it.
 */
export function createPairChainModel(
  table: PairCounts, histories: PairHistoryCounts | undefined, fallback: Readonly<Record<string, string>>,
): PairChainModel {
  const letters: string[] = [];
  const sounds: string[][] = [];
  const startingWith = new Map<string, number[]>();
  for (const [index, entry] of table.pairs.entries()) {
    const [group, ...spelled] = entry.split(" ");
    letters.push(group);
    sounds.push(index === ROOT_EDGE ? [] : spelled);
    if (index === ROOT_EDGE) continue;
    const key = pairKey(spelled);
    if (!startingWith.has(key)) startingWith.set(key, []);
    startingWith.get(key)!.push(index);
  }
  const fallbackSounds = Object.entries(fallback).filter(([sound]) => !startingWith.has(sound));
  const stride = table.pairs.length + fallbackSounds.length;

  // Each pair's unigram count is how often it follows anything, the end mark included.
  const unigram = new Array<number>(table.pairs.length).fill(0);
  const pairLevel = countLevel(table.follows, unigram);
  const tokens = unigram.reduce((sum, count) => sum + count, 0);
  const unigramShare = unigram.map((count) => count / tokens);
  for (const [sound, group] of fallbackSounds) {
    startingWith.set(sound, [letters.length]);
    letters.push(group);
    sounds.push([sound]);
    unigramShare.push(1 / tokens);
  }
  const seenBefore = table.follows.length;

  const historyLevel = histories && countLevel(histories.follows);
  const historyIndex = new Map<number, number>();
  if (histories) {
    for (let k = 0; k < histories.histories.length; k += 2) {
      historyIndex.set(histories.histories[k] * stride + histories.histories[k + 1], k / 2);
    }
  }

  return {
    letters, sounds, startingWith, ordered3: !!histories,
    pairProbability: (history, next) => {
      if (history >= seenBefore) return unigramShare[next];
      return ((pairLevel.counts[history].get(next) ?? 0) + pairLevel.types[history] * unigramShare[next])
        / pairLevel.denominator[history];
    },
    twoPairHistory: (before, last) => historyIndex.get(before * stride + last) ?? UNSEEN,
    historyProbability: (history, next, lower) =>
      ((historyLevel!.counts[history].get(next) ?? 0) + historyLevel!.types[history] * lower)
        / historyLevel!.denominator[history],
  };
}
