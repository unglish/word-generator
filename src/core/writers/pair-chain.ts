/**
 * Spelling as a chain of pairs. A pair is a letter group with the one or two sounds
 * it spells. The chance of each depends on the two before it, smoothed level by level
 * (Witten and Bell): the pair's share of all pairs, what follows the last letter, the
 * last two letters, the last pair, that pair and the letter before it, and both pairs.
 */
import { memo } from "../../utils/memo.js";
import type { FittedPairBigramTable } from "./fitted-pair-bigram-data.js";
import { ROOT_EDGE } from "./fitted-pair-bigram-data.js";
import { ROOT_START } from "./fitted-pair-join-data.js";
import type { FittedPairTrigramTable } from "./fitted-pair-trigram-data.js";

export interface Pair {
  /** Where its chance is in a list of chances. */
  readonly place: number;
  readonly letters: string;
  /** Its last letter, or the mark for a root's start. */
  readonly lastLetter: string;
  /** The sounds as the table keys them. A root's last sound carries its stress and the end: `k+$`. */
  readonly key: string;
  readonly width: number;
}

/** The ways to spell one sound, or two sounds together, as the table orders them. Their places follow each other. */
export interface Spellings {
  readonly id: number;
  readonly pairs: readonly Pair[];
  /** The place of the first. */
  readonly from: number;
}

/** The chance of every pair to come next, by its place. */
export type Chances = Float64Array;

/** How often each pair, by its place, follows one history. */
export interface Follows {
  readonly counts: readonly (readonly [place: number, n: number])[];
  readonly total: number;
}

export interface PairChain {
  /** The start and the end of a root. */
  readonly edge: Pair;
  readonly start: Chances;
  readonly spellings: ReadonlyMap<string, Spellings>;
  /** What can follow a pair, if one that ends in `letter` came before it. */
  readonly afterLetter: (letter: string, last: Pair) => Chances;
  /** Those of the spellings that the table also counts after this whole pair, and what follows the two. */
  readonly afterPair: (before: Pair, spellings: Spellings) => readonly { readonly last: Pair; readonly follows: Follows }[];
}

/** Witten and Bell: what follows a history gives the chance after a broader one as much weight as it has different pairs. */
export const smooth = ({ counts, total }: Follows, broader: number, seen: number): number =>
  (counts.length * broader + seen) / (total + counts.length);

function followsOf(counts: ReadonlyMap<number, number>): Follows {
  return { counts: [...counts], total: [...counts.values()].reduce((sum, n) => sum + n, 0) };
}

export function createPairChain(
  table: FittedPairBigramTable, trigrams: FittedPairTrigramTable, fallback: Readonly<Record<string, string>>,
): PairChain {
  const known = table.pairs.map((entry, index) => {
    const [letters, ...sounds] = entry.split(" ");
    return { index, letters, key: sounds.join(" "), width: sounds.length };
  });
  const unseen = Object.entries(fallback).map(([key, letters], i) => ({ index: known.length + i, letters, key, width: 1 }));
  const entries = [...known, ...unseen];
  const keys = [...new Set(entries.map(({ key }) => key))];
  const places = keys.flatMap((own) => entries.filter(({ key }) => key === own));
  const pairs: Pair[] = [];
  places.forEach(({ index, ...pair }, place) => { pairs[index] = { ...pair, place, lastLetter: pair.letters.slice(-1) || ROOT_START }; });
  const spellings = keys.map((own, id) => {
    const options = pairs.filter(({ key }) => key === own);
    return [own, { id, pairs: options, from: options[0].place }] as const;
  });
  const edge = pairs[ROOT_EDGE];

  /** The histories that count for what follows `last`, from broad to narrow. `letter` came before it. */
  const historiesOf = (letter: string, { place, letters, lastLetter }: Pair): readonly string[] =>
    [`1 ${lastLetter}`, `2 ${(letter + (letters || ROOT_START)).slice(-2)}`, `${place}`, `${letter}>${place}`];

  /** How often each pair follows each history, by its place. */
  const tallies = new Map<string, Map<number, number>>();
  function count(histories: readonly string[], followers: readonly number[]): void {
    for (const history of histories) {
      const counts = tallies.get(history) ?? new Map<number, number>();
      tallies.set(history, counts);
      for (let i = 0; i < followers.length; i += 2) {
        const { place } = pairs[followers[i]];
        counts.set(place, (counts.get(place) ?? 0) + followers[i + 1]);
      }
    }
  }
  table.follows.forEach((followers, last) => count(["anything", `${pairs[last].place}`], followers));
  count(historiesOf("", edge).slice(0, 2), table.follows[ROOT_EDGE]);
  const followed = new Map<Pair, { last: Pair; follows: Follows }[]>();
  trigrams.follows.forEach((followers, i) => {
    const [before, last] = [pairs[trigrams.histories[2 * i]], pairs[trigrams.histories[2 * i + 1]]];
    const [first, second, , narrow] = historiesOf(before.lastLetter, last);
    count([first, second, narrow], followers);
    const counts = new Map(followers.flatMap((n, k) => k % 2 ? [[pairs[followers[k - 1]].place, n] as const] : []));
    followed.set(before, [...followed.get(before) ?? [], { last, follows: followsOf(counts) }]);
  });

  const everything = followsOf(tallies.get("anything") ?? new Map<number, number>());
  const shares = new Float64Array(pairs.length).fill(1 / everything.total);
  for (const { place } of pairs.slice(0, known.length)) shares[place] = 0;
  for (const [place, n] of everything.counts) shares[place] = n / everything.total;
  /** The chances after the last of these histories, smoothed with those after the ones before it. */
  const chancesAfter = memo((histories: string): Chances => {
    if (!histories) return shares;
    const at = histories.lastIndexOf("|");
    const counts = tallies.get(histories.slice(at + 1)) ?? new Map<number, number>();
    const follows = followsOf(counts);
    return chancesAfter(histories.slice(0, Math.max(at, 0))).map((broader, place) => smooth(follows, broader, counts.get(place) ?? 0));
  });
  const chancesOf = (letter: string, last: Pair) =>
    chancesAfter(historiesOf(letter, last).filter((history) => tallies.has(history)).join("|"));

  const byLetter = memo<string, (Chances | undefined)[]>(() => []);
  const byPair = memo((before: Pair) => {
    const own = followed.get(before) ?? [];
    return spellings.map(([, { pairs: options }]) => own.filter(({ last }) => options.includes(last)));
  });
  return {
    edge, start: chancesOf("", edge), spellings: new Map(spellings),
    afterLetter: (letter, last) => byLetter(letter)[last.place] ??= chancesOf(letter, last),
    afterPair: (before, { id }) => byPair(before)[id],
  };
}
