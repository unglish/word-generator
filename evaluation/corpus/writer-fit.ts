/**
 * Count the aligned corpus into the fitted writer tables (#604 W4).
 *
 * One aligned root is one vote. Each one-sound pair counts its letters under
 * its sound. Each pair that starts at a sound followed by another sound is a
 * decision a left-to-right writer makes: either one pair spells both sounds
 * (`joint`), or a one-sound pair spells the first and the second follows
 * (`split`). Only sequences with at least one joint pair are kept, since the
 * others are always split.
 */
import { ROOT_EDGE, type FittedPairBigramTable } from "../../src/core/writers/fitted-pair-bigram-data.js";
import type { FittedPairTrigramTable } from "../../src/core/writers/fitted-pair-trigram-data.js";
import type { FittedReadBackTable } from "../../src/core/writers/fitted-read-back-data.js";
import type { FittedWriterTable, LetterCounts, SequenceCounts } from "../../src/core/writers/fitted-writer-data.js";
import {
  createReadBackReader, keyVowel, READ_BACK_BUCKETS, readBackBucket, readBackFallback, type ReadBackBucket,
} from "../../src/core/writers/read-back.js";
import type { AlignedRoot } from "./writer-alignment-corpus.js";

export type WriterTableCounts = Pick<FittedWriterTable, "sounds" | "sequences">;

const bump = (map: Map<string, number>, key: string) => map.set(key, (map.get(key) ?? 0) + 1);
const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;

/** Most frequent first, ties by letters. */
const ranked = (counts: ReadonlyMap<string, number>): LetterCounts =>
  Object.fromEntries([...counts].sort(([a, x], [b, y]) => y - x || compare(a, b)));

export function fitWriterTable(roots: Iterable<AlignedRoot>): WriterTableCounts {
  const sounds = new Map<string, Map<string, number>>();
  const joint = new Map<string, Map<string, number>>();
  const split = new Map<string, number>();
  for (const { pairs } of roots) {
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
  for (const { pairs } of roots) {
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

export type PairTrigramCounts = Pick<FittedPairTrigramTable, "pairCount" | "histories" | "follows">;

/**
 * Count what follows each two-pair history, numbering pairs as `pairs` (from
 * `fitPairBigramTable` on the same roots) does. The edge opens a root once,
 * so a root's first pair has no two-pair history. Histories are in pair
 * order.
 */
export function fitPairTrigramTable(roots: Iterable<AlignedRoot>, pairs: readonly string[]): PairTrigramCounts {
  const index = new Map(pairs.map((key, i) => [key, i]));
  const follows = new Map<number, Map<number, number>>();
  for (const { pairs: chain } of roots) {
    const ids = [ROOT_EDGE, ...chain.map(pair => index.get([pair.letters, ...pair.sounds.map(({ sound }) => sound)].join(" "))!), ROOT_EDGE];
    for (let k = 2; k < ids.length; k++) {
      const history = ids[k - 2] * pairs.length + ids[k - 1];
      if (!follows.has(history)) follows.set(history, new Map());
      const next = follows.get(history)!;
      next.set(ids[k], (next.get(ids[k]) ?? 0) + 1);
    }
  }
  const histories = [...follows.keys()].sort((a, b) => a - b);
  return {
    pairCount: pairs.length,
    histories: histories.flatMap(history => [Math.floor(history / pairs.length), history % pairs.length]),
    follows: histories.map(history => [...follows.get(history)!].sort(([a], [b]) => a - b).flat()),
  };
}

const STRESS_TAG = { primary: "p", secondary: "s", unstressed: "u" } as const;

/** The aligned roots with each nucleus sound keyed by its syllable's stress, as the read-back reader reads them. */
export function keyStress(roots: Iterable<AlignedRoot>): AlignedRoot[] {
  return [...roots].map(root => ({
    ...root,
    pairs: root.pairs.map(pair => ({
      ...pair,
      sounds: pair.sounds.map(sound => sound.slot === "nucleus" ? { ...sound, sound: keyVowel(sound.sound, STRESS_TAG[sound.stress]) } : sound),
    })),
  }));
}

/** The read-back reader's pair counts and two-pair histories: the pair chain at order 3 over stress-keyed roots. */
export function fitReadBackPairs(roots: Iterable<AlignedRoot>): Pick<FittedReadBackTable, "pairs" | "histories"> {
  const keyed = keyStress(roots);
  const pairs = fitPairBigramTable(keyed);
  const { histories, follows } = fitPairTrigramTable(keyed, pairs.pairs);
  return { pairs, histories: { histories, follows } };
}

/**
 * The 5th percentile of the dictionary's own spellings read back, by vowel
 * count. Each root is read by a reader fitted without its scorer fold, as a
 * generated root is read by a reader that never saw it. Every sound of a
 * held-out root is in the corpus, so a vowel under a stress the other folds
 * never saw it with takes its most frequent letters under any stress.
 */
export function readBackThresholds(roots: readonly AlignedRoot[]): FittedReadBackTable["thresholds"] {
  const keyed = keyStress(roots);
  const inventory = new Set(roots.flatMap(root => root.pairs.flatMap(pair => pair.sounds.map(({ sound }) => sound))));
  const scores = new Map<ReadBackBucket, number[]>(READ_BACK_BUCKETS.map(bucket => [bucket, []]));
  const folds = [...new Set(roots.map(root => root.fold))].sort((a, b) => a - b);
  for (const fold of folds) {
    const { pairs, histories } = fitReadBackPairs(roots.filter(root => root.fold !== fold));
    const reader = createReadBackReader(pairs, histories, readBackFallback(pairs, inventory, {}));
    keyed.forEach((root, index) => {
      if (root.fold !== fold) return;
      const sounds = root.pairs.flatMap(pair => pair.sounds.map(({ sound }) => sound));
      const tags = root.pairs.flatMap(pair => pair.sounds.filter(({ slot }) => slot === "nucleus").map(({ stress }) => STRESS_TAG[stress]));
      scores.get(readBackBucket(tags.length))!.push(reader.read(roots[index].spelling, { sounds, tags }).score);
    });
  }
  const at = (bucket: ReadBackBucket) => {
    const sorted = scores.get(bucket)!.sort((a, b) => a - b);
    return sorted[Math.floor(0.05 * (sorted.length - 1))];
  };
  return { "1": at("1"), "2": at("2"), "3": at("3"), "4+": at("4+") };
}
