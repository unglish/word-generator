/**
 * The pair chain model behind the pair bigram and pair trigram writers (#604 W4).
 *
 * It reads an aligned root as a chain of pairs, each a letter group with the
 * one or two sounds it spells, between a start and an end mark. The chance of
 * a pair depends on the one pair before it (order 2) or the two before it
 * (order 3), Witten-Bell smoothed down to the pair's share of all pairs.
 * Given a root's sounds it draws a whole spelling at once, in proportion to
 * the chain's probability: a backward pass sums every way to finish the root
 * from each state, and a forward pass draws each pair with those sums, so an
 * early letter never strands a later sound.
 */
import { startFittedSpelling, type FittedDraw } from "./fitted-spelling.js";
import { ROOT_EDGE, type FittedPairBigramTable } from "./fitted-pair-bigram-data.js";
import type { FittedPairTrigramTable } from "./fitted-pair-trigram-data.js";
import type { Writer } from "./registry.js";

export interface FittedPairChainConfig {
  readonly table: FittedPairBigramTable;
  /** Two-pair histories. Present for order 3, absent for order 2. */
  readonly trigrams?: FittedPairTrigramTable;
  /**
   * The spelling of each sound the generator can emit that no one-sound pair
   * in the table spells. A table pair always wins.
   */
  readonly fallback: Readonly<Record<string, string>>;
}

const NO_DRAW: FittedDraw = { weights: [], roll: 0 };
const NONE: readonly number[] = [];
/** No two-pair history: before the root edge, or one the table never saw. */
const UNSEEN = -1;

const pairKey = (sounds: readonly string[]) => sounds.join(" ");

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

/**
 * Build a pair chain writer. Order 2 when `trigrams` is absent, order 3 when
 * it is present; both share every part but the two-pair level.
 */
export function createFittedPairChainWriter(id: string, { table, trigrams, fallback }: FittedPairChainConfig): Writer {
  const letters: string[] = [];
  const widths: number[] = [];
  const startingWith = new Map<string, number[]>();
  for (const [index, entry] of table.pairs.entries()) {
    const [group, ...sounds] = entry.split(" ");
    letters.push(group);
    widths.push(sounds.length);
    if (index === ROOT_EDGE) continue;
    const key = pairKey(sounds);
    if (!startingWith.has(key)) startingWith.set(key, []);
    startingWith.get(key)!.push(index);
  }
  // A sound no one-sound pair spells takes the fallback, as a pair with nothing seen before or after it.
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
    widths.push(1);
    unigramShare.push(1 / tokens);
  }
  const seenBefore = table.follows.length;

  /** Witten-Bell: (c(h, w) + T(h)·P(w)) / (c(h) + T(h)); a pair never seen before anything takes P(w). */
  const pairProbability = (history: number, next: number): number => {
    if (history >= seenBefore) return unigramShare[next];
    return ((pairLevel.counts[history].get(next) ?? 0) + pairLevel.types[history] * unigramShare[next])
      / pairLevel.denominator[history];
  };

  // The two-pair level: each history numbered, keyed `before · stride + last`.
  const historyLevel = trigrams && countLevel(trigrams.follows);
  const historyIndex = new Map<number, number>();
  if (trigrams) {
    for (let k = 0; k < trigrams.histories.length; k += 2) {
      historyIndex.set(trigrams.histories[k] * stride + trigrams.histories[k + 1], k / 2);
    }
  }
  const twoPairHistory = (before: number, last: number): number => historyIndex.get(before * stride + last) ?? UNSEEN;
  /** The same smoothing one level up: (c(ab, w) + T(ab)·P(w | b)) / (c(ab) + T(ab)), given P(w | b). */
  const historyProbability = (history: number, next: number, lower: number): number =>
    ((historyLevel!.counts[history].get(next) ?? 0) + historyLevel!.types[history] * lower)
      / historyLevel!.denominator[history];

  const single = (sound: string): readonly number[] => {
    const found = startingWith.get(sound);
    if (!found) throw new Error(`Writer "${id}" has no spelling for /${sound}/.`);
    return found;
  };
  const double = (first: string, second: string): readonly number[] => startingWith.get(`${first} ${second}`) ?? [];

  return {
    id,
    write: ({ syllables, rand, trace }) => {
      const spelling = startFittedSpelling(syllables, trace);
      const { phones } = spelling;
      const n = phones.length;
      const singles = phones.map((phone) => single(phone.soundAtSpelling));
      const doubles = phones.map((phone, i) => i + 1 < n ? double(phone.soundAtSpelling, phones[i + 1].soundAtSpelling) : NONE);

      // A slot is a pair that can stand just before sound i: one-sound pairs first, then two-sound pairs.
      // A state is a slot and, for order 3, a slot before it. An option is a pair that can spell sound i onward.
      let options = 0;
      let widest = 1;
      for (let i = 0; i < n; i++) {
        options += singles[i].length + doubles[i].length;
        widest = Math.max(widest, singles[i].length + doubles[i].length);
      }
      const slots = options + 1;
      const slotStart = new Int32Array(n + 2);
      const slotPair = new Int32Array(slots);
      /** The first slot and slot count of the position a slot's pair starts at; the edge at position 0 has one, unseen. */
      const beforeStart = new Int32Array(slots);
      const beforeCount = new Int32Array(slots);
      const stateStart = new Int32Array(slots + 1);
      const optionStart = new Int32Array(n + 1);
      const optionPair = new Int32Array(options);
      const optionSlot = new Int32Array(options);

      for (let i = 0; i <= n; i++) {
        slotStart[i + 1] = slotStart[i] + (i === 0 ? 1 : singles[i - 1].length + (i >= 2 ? doubles[i - 2].length : 0));
      }
      for (let i = 0; i <= n; i++) {
        const ones = i === 0 ? 0 : singles[i - 1].length;
        for (let s = slotStart[i]; s < slotStart[i + 1]; s++) {
          const k = s - slotStart[i];
          slotPair[s] = i === 0 ? ROOT_EDGE : k < ones ? singles[i - 1][k] : doubles[i - 2][k - ones];
          const from = i === 0 ? -1 : k < ones ? i - 1 : i - 2;
          beforeStart[s] = from < 0 ? 0 : slotStart[from];
          beforeCount[s] = from < 0 || !trigrams ? 1 : slotStart[from + 1] - slotStart[from];
          stateStart[s + 1] = stateStart[s] + beforeCount[s];
        }
      }
      for (let i = 0; i < n; i++) {
        const ones = singles[i].length;
        let o = optionStart[i];
        // A one-sound pair at i is the same-numbered slot at i + 1; a two-sound pair follows the one-sound pairs at i + 2.
        for (let k = 0; k < ones; k++, o++) {
          optionPair[o] = singles[i][k];
          optionSlot[o] = slotStart[i + 1] + k;
        }
        for (let k = 0; k < doubles[i].length; k++, o++) {
          optionPair[o] = doubles[i][k];
          optionSlot[o] = slotStart[i + 2] + singles[i + 1].length + k;
        }
        optionStart[i + 1] = o;
      }
      const states = stateStart[slots];
      /** history[state]: its two-pair history's number, or UNSEEN. */
      const history = new Int32Array(states).fill(UNSEEN);
      if (trigrams) {
        for (let s = slotStart[1]; s < slots; s++) {
          for (let a = 0; a < beforeCount[s]; a++) {
            history[stateStart[s] + a] = twoPairHistory(slotPair[beforeStart[s] + a], slotPair[s]);
          }
        }
      }
      /** finish[state]: the probability of every way to spell the rest of the root and end, from that state. */
      const finish = new Float64Array(states);
      /** For one slot's options: P(w | b) for the slot's pair b, and the draw weights. */
      const lower = new Float64Array(widest);
      const weights = new Float64Array(widest);
      /** The state an option at sound i leads to from slot `from` there: the option's slot, after `from`. */
      const nextState = (i: number, o: number, from: number) =>
        stateStart[optionSlot[o]] + (trigrams ? from - slotStart[i] : 0);

      for (let s = slotStart[n]; s < slots; s++) {
        const end = pairProbability(slotPair[s], ROOT_EDGE);
        for (let state = stateStart[s]; state < stateStart[s + 1]; state++) {
          finish[state] = history[state] === UNSEEN ? end : historyProbability(history[state], ROOT_EDGE, end);
        }
      }
      for (let i = n - 1; i >= 0; i--) {
        const first = optionStart[i];
        const count = optionStart[i + 1] - first;
        for (let s = slotStart[i]; s < slotStart[i + 1]; s++) {
          const last = slotPair[s];
          let shorter = 0;
          for (let k = 0; k < count; k++) {
            lower[k] = pairProbability(last, optionPair[first + k]);
            shorter += lower[k] * finish[nextState(i, first + k, s)];
          }
          for (let state = stateStart[s]; state < stateStart[s + 1]; state++) {
            const seen = history[state];
            if (seen === UNSEEN) {
              finish[state] = shorter;
              continue;
            }
            let sum = 0;
            for (let k = 0; k < count; k++) {
              sum += historyProbability(seen, optionPair[first + k], lower[k]) * finish[nextState(i, first + k, s)];
            }
            finish[state] = sum;
          }
        }
      }

      // The forward pass: from the state at the edge, draw each pair with its weight times the finish it leads to.
      let slot = 0;
      let state = 0;
      for (let i = 0; i < n;) {
        const first = optionStart[i];
        const count = optionStart[i + 1] - first;
        const last = slotPair[slot];
        const seen = history[state];
        let total = 0;
        for (let k = 0; k < count; k++) {
          const next = optionPair[first + k];
          const shorter = pairProbability(last, next);
          weights[k] = (seen === UNSEEN ? shorter : historyProbability(seen, next, shorter)) * finish[nextState(i, first + k, slot)];
          total += weights[k];
        }
        const roll = rand() * total;
        let chosen = 0;
        for (let bound = weights[0]; roll >= bound && chosen < count - 1;) bound += weights[++chosen];
        const pair = optionPair[first + chosen];
        const draw = trace
          ? { weights: Array.from({ length: count }, (_, k) => [letters[optionPair[first + k]], weights[k] / total] as const), roll: roll / total }
          : NO_DRAW;
        spelling.append(phones[i], letters[pair], draw, widths[pair] === 2 ? phones[i + 1] : undefined);
        state = nextState(i, first + chosen, slot);
        slot = optionSlot[first + chosen];
        i += widths[pair];
      }
      return spelling.finish();
    },
  };
}
