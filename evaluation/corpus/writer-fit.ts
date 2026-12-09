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
import type { FittedWriterTable, LetterCounts, SequenceCounts } from "../../src/core/writers/fitted-writer-data.js";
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
