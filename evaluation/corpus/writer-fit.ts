/**
 * Count the aligned corpus into the fitted writer tables (#604 W4).
 *
 * One aligned root is one vote. Each one-sound pair counts its letters under
 * its sound. Each pair that starts at a sound followed by another sound is a
 * decision a left-to-right writer makes: either one pair spells both sounds
 * (`joint`), or a one-sound pair spells the first and the second follows
 * (`split`). Only sequences with at least one joint pair are kept, since the
 * others are always split.
 *
 * Every fit leaves out the roots CMU reads by their letters' names (see
 * `isLeftOutOfFit`), so all three tables are fitted from the same roots.
 */
import { ROOT_EDGE, type FittedPairBigramTable } from "../../src/core/writers/fitted-pair-bigram-data.js";
import {
  lastLetters, letterPairKey, type FittedPairTrigramTable, type LetterFollows,
} from "../../src/core/writers/fitted-pair-trigram-data.js";
import type { FittedWriterTable, LetterCounts, SequenceCounts } from "../../src/core/writers/fitted-writer-data.js";
import type { AlignedRoot } from "./writer-alignment-corpus.js";

export type WriterTableCounts = Pick<FittedWriterTable, "sounds" | "sequences">;

const bump = (map: Map<string, number>, key: string) => map.set(key, (map.get(key) ?? 0) + 1);
const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;

/** Each letter's English name, in the aligned corpus's sounds. */
const LETTER_NAMES: Readonly<Record<string, readonly string[]>> = {
  a: ["eɪ"], b: ["b", "i:"], c: ["s", "i:"], d: ["d", "i:"], e: ["i:"], f: ["ɛ", "f"], g: ["dʒ", "i:"],
  h: ["eɪ", "tʃ"], i: ["aɪ"], j: ["dʒ", "eɪ"], k: ["k", "eɪ"], l: ["ɛ", "l"], m: ["ɛ", "m"], n: ["ɛ", "n"],
  o: ["əʊ"], p: ["p", "i:"], q: ["k", "j", "u"], r: ["ɑ", "r"], s: ["ɛ", "s"], t: ["t", "i:"], u: ["j", "u"],
  v: ["v", "i:"], w: ["d", "ʌ", "b", "ə", "l", "j", "u"], x: ["ɛ", "k", "s"], y: ["w", "aɪ"], z: ["z", "i:"],
};

/** Names the rule `isLeftOutOfFit` applies, for the tables' `source`. */
export const LEFT_OUT_RULE = "letter-name-roots-v1";

/** Whether every letter of the root is read by its name, in order, as CMU reads `r` /ɑ r/ and `ems` /i: ɛ m ɛ s/. */
export function isReadByLetterNames(root: AlignedRoot): boolean {
  const sounds = root.pairs.flatMap(pair => pair.sounds.map(({ sound }) => sound));
  let at = 0;
  for (const letter of root.spelling) {
    const name = LETTER_NAMES[letter];
    if (!name || name.some((sound, k) => sounds[at + k] !== sound)) return false;
    at += name.length;
  }
  return at === sounds.length;
}

/** Whether a spelling has no vowel letter, as the abbreviations `nth` and `ms` have. */
export const hasNoVowelLetter = (spelling: string): boolean => !/[aeiouy]/.test(spelling);

/**
 * Whether the fit leaves a root out. CMU lists letters and spelled-out
 * abbreviations as words; fitted from them, a pair writer learns `r` for
 * /ɑ r/ and spells a whole root that way.
 */
export const isLeftOutOfFit = (root: AlignedRoot): boolean =>
  isReadByLetterNames(root) || hasNoVowelLetter(root.spelling);

const fitted = (roots: Iterable<AlignedRoot>): AlignedRoot[] => [...roots].filter(root => !isLeftOutOfFit(root));

/** Most frequent first, ties by letters. */
const ranked = (counts: ReadonlyMap<string, number>): LetterCounts =>
  Object.fromEntries([...counts].sort(([a, x], [b, y]) => y - x || compare(a, b)));

export function fitWriterTable(roots: Iterable<AlignedRoot>): WriterTableCounts {
  const sounds = new Map<string, Map<string, number>>();
  const joint = new Map<string, Map<string, number>>();
  const split = new Map<string, number>();
  for (const { pairs } of fitted(roots)) {
    pairs.forEach((pair, index) => {
      const [first, second] = pair.sounds;
      if (second) {
        const key = `${first.sound} ${second.sound}`;
        if (!joint.has(key)) joint.set(key, new Map());
        bump(joint.get(key)!, pair.letters);
        return;
      }
      if (!sounds.has(first.sound)) sounds.set(first.sound, new Map());
      bump(sounds.get(first.sound)!, pair.letters);
      const next = pairs[index + 1]?.sounds[0];
      if (next) bump(split, `${first.sound} ${next.sound}`);
    });
  }
  const sequences: Record<string, SequenceCounts> = {};
  for (const key of [...joint.keys()].sort(compare)) {
    sequences[key] = { split: split.get(key) ?? 0, joint: ranked(joint.get(key)!) };
  }
  return {
    sounds: Object.fromEntries([...sounds.keys()].sort(compare).map(sound => [sound, ranked(sounds.get(sound)!)])),
    sequences,
  };
}

export type PairBigramCounts = Pick<FittedPairBigramTable, "pairs" | "follows">;

/**
 * Count the aligned roots as chains of pairs between root edges. Each pair is
 * its letters and sounds, joined by spaces. Pairs are numbered most frequent
 * first, ties by key, after the edge.
 */
export function fitPairBigramTable(roots: Iterable<AlignedRoot>): PairBigramCounts {
  const chains: string[][] = [];
  const frequency = new Map<string, number>();
  for (const { pairs } of fitted(roots)) {
    const chain = pairs.map(pair => [pair.letters, ...pair.sounds.map(({ sound }) => sound)].join(" "));
    for (const key of chain) bump(frequency, key);
    chains.push(chain);
  }
  const keys = ["", ...[...frequency].sort(([a, x], [b, y]) => y - x || compare(a, b)).map(([key]) => key)];
  const index = new Map(keys.map((key, i) => [key, i]));
  const follows = keys.map(() => new Map<number, number>());
  for (const chain of chains) {
    const ids = [ROOT_EDGE, ...chain.map(key => index.get(key)!), ROOT_EDGE];
    for (let k = 1; k < ids.length; k++) follows[ids[k - 1]].set(ids[k], (follows[ids[k - 1]].get(ids[k]) ?? 0) + 1);
  }
  return { pairs: keys, follows: follows.map(next => [...next].sort(([a], [b]) => a - b).flat()) };
}

export type PairTrigramCounts = Pick<
  FittedPairTrigramTable, "pairCount" | "histories" | "follows" | "letterAndPair" | "lastTwoLetters" | "lastLetter"
>;

/** Flatten followers to `[pair, count, …]` in pair order. */
const flatFollows = (next: ReadonlyMap<number, number>): number[] => [...next].sort(([a], [b]) => a - b).flat();

/** Count `next` after `history` in a string-keyed level. */
const countAfter = (level: Map<string, Map<number, number>>, history: string, next: number) => {
  if (!level.has(history)) level.set(history, new Map());
  const counts = level.get(history)!;
  counts.set(next, (counts.get(next) ?? 0) + 1);
};

/** A string-keyed level as the table stores it, keys in order. */
const letterFollows = (level: ReadonlyMap<string, ReadonlyMap<number, number>>): LetterFollows =>
  Object.fromEntries([...level.keys()].sort(compare).map(key => [key, flatFollows(level.get(key)!)]));

/**
 * Count what follows each two-pair history, numbering pairs as `pairs` (from
 * `fitPairBigramTable` on the same roots) does. The edge opens a root once,
 * so a root's first pair has no two-pair history. Histories are in pair
 * order.
 *
 * The same chains give the letter levels the trigram backs off through: what
 * follows a pair after the letter written before it, and what follows the
 * last two letters and the last letter, with `^` standing for the root's
 * start. Every pair, the root's first and its closing edge included, is
 * counted once at each letter level it has a history for.
 */
export function fitPairTrigramTable(roots: Iterable<AlignedRoot>, pairs: readonly string[]): PairTrigramCounts {
  const index = new Map(pairs.map((key, i) => [key, i]));
  const letters = (pair: number) => pairs[pair].split(" ")[0];
  const follows = new Map<number, Map<number, number>>();
  const letterAndPair = new Map<string, Map<number, number>>();
  const lastTwo = new Map<string, Map<number, number>>();
  const lastOne = new Map<string, Map<number, number>>();
  for (const { pairs: chain } of fitted(roots)) {
    const ids = [ROOT_EDGE, ...chain.map(pair => index.get([pair.letters, ...pair.sounds.map(({ sound }) => sound)].join(" "))!), ROOT_EDGE];
    for (let k = 1; k < ids.length; k++) {
      const before = k >= 2 ? ids[k - 2] : undefined;
      const last = ids[k - 1];
      countAfter(lastTwo, lastLetters(before, last, 2, letters), ids[k]);
      countAfter(lastOne, lastLetters(before, last, 1, letters), ids[k]);
      if (before === undefined) continue;
      countAfter(letterAndPair, letterPairKey(before, last, letters), ids[k]);
      const history = before * pairs.length + last;
      if (!follows.has(history)) follows.set(history, new Map());
      const next = follows.get(history)!;
      next.set(ids[k], (next.get(ids[k]) ?? 0) + 1);
    }
  }
  const histories = [...follows.keys()].sort((a, b) => a - b);
  return {
    pairCount: pairs.length,
    histories: histories.flatMap(history => [Math.floor(history / pairs.length), history % pairs.length]),
    follows: histories.map(history => flatFollows(follows.get(history)!)),
    letterAndPair: letterFollows(letterAndPair),
    lastTwoLetters: letterFollows(lastTwo),
    lastLetter: letterFollows(lastOne),
  };
}
