/**
 * The pair bigram writer (#604 W4).
 *
 * It reads an aligned root as a chain of pairs, each a letter group with the
 * one or two sounds it spells, between a start and an end mark. The chance of
 * a pair depends on the pair before it, so it learns that `ck` does not open
 * a root and that `te` closes one. Given a root's sounds it draws a whole
 * spelling at once, in proportion to the chain's probability: a backward pass
 * sums every way to finish the root from each pair, and a forward pass draws
 * each pair with those sums, so an early letter never strands a later sound.
 */
import { startFittedSpelling, type FittedDraw } from "./fitted-spelling.js";
import { ROOT_EDGE, type FittedPairBigramTable } from "./fitted-pair-bigram-data.js";
import type { Writer } from "./registry.js";

export const FITTED_PAIR_BIGRAM_WRITER_ID = "fitted-pair-bigram";

export interface FittedPairBigramConfig {
  readonly table: FittedPairBigramTable;
  /**
   * The spelling of each sound the generator can emit that no one-sound pair
   * in the table spells. A table pair always wins.
   */
  readonly fallback: Readonly<Record<string, string>>;
}

interface Pair {
  readonly letters: string;
  /** How many sounds the letters spell: 1 or 2. */
  readonly width: number;
}

/** What followed one pair in the aligned roots. */
interface Followers {
  readonly counts: ReadonlyMap<number, number>;
  /** Distinct pairs seen after it. */
  readonly types: number;
  /** All pairs seen after it, plus `types`. */
  readonly denominator: number;
}

/** The pairs that can spell a root from one sound onward, and the probability of finishing the root after each. */
interface Step {
  readonly options: readonly number[];
  readonly after: Float64Array;
}

const NO_DRAW: FittedDraw = { weights: [], roll: 0 };
const EDGE_ONLY: readonly number[] = [ROOT_EDGE];
const NONE: readonly number[] = [];

const pairKey = (sounds: readonly string[]) => sounds.join(" ");

export function createFittedPairBigramWriter({ table, fallback }: FittedPairBigramConfig): Writer {
  const pairs: Pair[] = [];
  const startingWith = new Map<string, number[]>();
  for (const [index, entry] of table.pairs.entries()) {
    const [letters, ...sounds] = entry.split(" ");
    pairs.push({ letters, width: sounds.length });
    if (index === ROOT_EDGE) continue;
    const key = pairKey(sounds);
    if (!startingWith.has(key)) startingWith.set(key, []);
    startingWith.get(key)!.push(index);
  }

  // Each pair's unigram count is how often it follows anything, the end mark included.
  const unigram = new Array<number>(pairs.length).fill(0);
  const followers: Followers[] = table.follows.map((flat) => {
    const counts = new Map<number, number>();
    let total = 0;
    for (let k = 0; k < flat.length; k += 2) {
      counts.set(flat[k], flat[k + 1]);
      unigram[flat[k]] += flat[k + 1];
      total += flat[k + 1];
    }
    return { counts, types: counts.size, denominator: total + counts.size };
  });
  const tokens = unigram.reduce((sum, count) => sum + count, 0);
  const unigramShare = unigram.map((count) => count / tokens);

  // A sound no one-sound pair spells takes the fallback, weighted as if seen once and with nothing seen after it.
  for (const [sound, letters] of Object.entries(fallback)) {
    if (startingWith.has(sound)) continue;
    startingWith.set(sound, [pairs.length]);
    pairs.push({ letters, width: 1 });
    unigramShare.push(1 / tokens);
  }

  /** Witten-Bell: (c(h, w) + T(h)·P(w)) / (c(h) + T(h)); a pair never seen before anything takes P(w). */
  const probability = (history: number, next: number): number => {
    const seen = followers[history];
    if (!seen) return unigramShare[next];
    return ((seen.counts.get(next) ?? 0) + seen.types * unigramShare[next]) / seen.denominator;
  };

  const single = (sound: string): readonly number[] => {
    const found = startingWith.get(sound);
    if (!found) throw new Error(`Writer "${FITTED_PAIR_BIGRAM_WRITER_ID}" has no spelling for /${sound}/.`);
    return found;
  };
  const double = (first: string, second: string): readonly number[] => startingWith.get(`${first} ${second}`) ?? [];

  return {
    id: FITTED_PAIR_BIGRAM_WRITER_ID,
    write: ({ syllables, rand, trace }) => {
      const spelling = startFittedSpelling(syllables, trace);
      const { phones } = spelling;
      const sounds = phones.map((phone) => phone.soundAtSpelling);
      const n = sounds.length;
      const singles = sounds.map(single);
      const doubles = sounds.map((sound, i) => i + 1 < n ? double(sound, sounds[i + 1]) : NONE);
      /** The pairs that can stand just before sound `i`: one-sound pairs first, then two-sound pairs. */
      const histories = (i: number): readonly number[] =>
        i === 0 ? EDGE_ONLY : i === 1 ? singles[0] : [...singles[i - 1], ...doubles[i - 2]];

      // finish[i][k] is the probability of every way to spell sound i onward and end, after the k-th of histories(i).
      const finish: Float64Array[] = new Array(n + 1);
      finish[n] = Float64Array.from(histories(n), (history) => probability(history, ROOT_EDGE));
      const steps: Step[] = new Array(n);
      for (let i = n - 1; i >= 0; i--) {
        // A one-sound pair at i is the same-numbered history at i + 1; a two-sound pair follows the one-sound pairs at i + 2.
        const offset = i + 1 < n ? singles[i + 1].length : 0;
        const options = [...singles[i], ...doubles[i]];
        const after = Float64Array.from(options, (_, k) =>
          k < singles[i].length ? finish[i + 1][k] : finish[i + 2][offset + k - singles[i].length]);
        steps[i] = { options, after };
        finish[i] = Float64Array.from(histories(i), (history) => {
          let sum = 0;
          for (let k = 0; k < options.length; k++) sum += probability(history, options[k]) * after[k];
          return sum;
        });
      }

      let history = ROOT_EDGE;
      for (let i = 0; i < n;) {
        const { options, after } = steps[i];
        const weights = options.map((next, k) => probability(history, next) * after[k]);
        const total = weights.reduce((sum, weight) => sum + weight, 0);
        const roll = rand() * total;
        let chosen = 0;
        for (let bound = weights[0]; roll >= bound && chosen < options.length - 1;) bound += weights[++chosen];
        const pair = pairs[options[chosen]];
        const draw = trace
          ? { weights: options.map((next, k) => [pairs[next].letters, weights[k] / total] as const), roll: roll / total }
          : NO_DRAW;
        spelling.append(phones[i], pair.letters, draw, pair.width === 2 ? phones[i + 1] : undefined);
        history = options[chosen];
        i += pair.width;
      }
      return spelling.finish();
    },
  };
}
