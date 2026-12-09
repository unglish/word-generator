/**
 * The read-back reader (#604 W4): how surely a spelling's letters say the
 * sounds they were written for.
 *
 * It reads the pair chain the other way. The chain is a joint model of
 * letters and sounds, fitted with every vowel keyed by its syllable's stress
 * (`ɚ~p`, `ɚ~u`). Given a spelling and the intended sounds and stresses, the
 * score is P(sounds | letters, stresses): the chain's weight over every split
 * of the letters into pairs that gives the intended sounds, over its weight
 * over every split and reading of the letters whose vowels carry the
 * intended stresses in order. A reader that knows the stress can tell that
 * `or` is /ɚ/ in unstressed `doctor` but not in stressed `vork`.
 *
 * Each unit of the most likely split that gives the intended sounds has a
 * share: the part of all readings' weight that reads those letters, at that
 * place, as that pair. The unit with the lowest share is the weakest.
 */
import type { Syllable } from "../../types.js";
import { ROOT_EDGE } from "./fitted-pair-bigram-data.js";
import { createPairChainModel, UNSEEN, type PairCounts, type PairHistoryCounts } from "./pair-chain-model.js";

/** The vowel counts a threshold is kept for; four or more share the last. */
export const READ_BACK_BUCKETS = ["1", "2", "3", "4+"] as const;
export type ReadBackBucket = typeof READ_BACK_BUCKETS[number];

/** The threshold bucket of a root with this many vowels. */
export const readBackBucket = (vowels: number): ReadBackBucket =>
  vowels >= 4 ? "4+" : vowels <= 1 ? "1" : String(vowels) as ReadBackBucket;

/** A root's sounds in phone order with each nucleus sound keyed by stress, and the vowels' stress tags in order. */
export interface KeyedSounds {
  readonly sounds: readonly string[];
  readonly tags: readonly string[];
}

const SEGMENTS = ["onset", "nucleus", "coda"] as const;
const tagOf = (stress: Syllable["stress"]) => stress === "ˈ" ? "p" : stress === "ˌ" ? "s" : "u";
/** `ɚ` in a primary-stressed syllable is `ɚ~p`. */
export const keyVowel = (sound: string, tag: string) => `${sound}~${tag}`;
const tagOfKey = (key: string) => key.slice(key.indexOf("~") + 1);

export function stressKeyedSounds(syllables: readonly Syllable[]): KeyedSounds {
  const sounds: string[] = [];
  const tags: string[] = [];
  for (const syllable of syllables) {
    const tag = tagOf(syllable.stress);
    for (const segment of SEGMENTS) {
      for (const { sound } of syllable[segment]) {
        if (segment !== "nucleus") {
          sounds.push(sound);
          continue;
        }
        sounds.push(keyVowel(sound, tag));
        tags.push(tag);
      }
    }
  }
  return { sounds, tags };
}

/** One unit of a reading: letters, the keyed sounds they spell, and their share of all readings. */
export interface ReadBackUnit {
  readonly letters: string;
  readonly sounds: readonly string[];
  readonly share: number;
}

export interface ReadBackReading {
  /** P(intended sounds | letters, stresses); 0 when no split of the letters gives them. */
  readonly score: number;
  /** The weakest unit of the most likely split that gives the intended sounds. Absent when none does. */
  readonly weakest?: ReadBackUnit;
}

export interface ReadBackReader {
  read(letters: string, intended: KeyedSounds): ReadBackReading;
}

/** A lattice state: the pair before the last (order 3 history), the last pair, and how many vowels were read. */
type Lattice = Map<number, number>[];

/**
 * Build a reader from stress-keyed pair counts, their two-pair histories, and
 * the letters of each keyed sound no one-sound pair spells.
 */
export function createReadBackReader(
  pairs: PairCounts, histories: PairHistoryCounts, fallback: Readonly<Record<string, string>>,
): ReadBackReader {
  const model = createPairChainModel(pairs, histories, fallback);
  const { letters, sounds, pairProbability, twoPairHistory, historyProbability } = model;
  const byLetters = new Map<string, number[]>();
  let longest = 1;
  for (let pair = 0; pair < letters.length; pair++) {
    if (pair === ROOT_EDGE) continue;
    if (!byLetters.has(letters[pair])) byLetters.set(letters[pair], []);
    byLetters.get(letters[pair])!.push(pair);
    longest = Math.max(longest, letters[pair].length);
  }
  const pairTags = sounds.map((spelled) => spelled.filter((key) => key.includes("~")).map(tagOfKey));
  const stride = letters.length + 1;

  /** P(w | a b); `a` is UNSEEN for the pair right after the root edge, which has no two-pair history. */
  const probability = (a: number, b: number, w: number): number => {
    const lower = pairProbability(b, w);
    if (a === UNSEEN) return lower;
    const history = twoPairHistory(a, b);
    return history === UNSEEN ? lower : historyProbability(history, w, lower);
  };

  return {
    read(word, { sounds: intended, tags }) {
      const n = word.length;
      const m = intended.length;
      const vowels = tags.length + 1;
      const key = (a: number, b: number, v: number) => ((a + 1) * stride + b) * vowels + v;
      const unkey = (state: number) => {
        const v = state % vowels;
        const rest = (state - v) / vowels;
        return [Math.floor(rest / stride) - 1, rest % stride, v] as const;
      };
      /** Whether pair `w`'s vowels carry the next stresses after `v` vowels. */
      const fits = (w: number, v: number) => {
        const own = pairTags[w];
        if (v + own.length > tags.length) return false;
        for (let k = 0; k < own.length; k++) if (own[k] !== tags[v + k]) return false;
        return true;
      };
      const next = (b: number, w: number, v: number) => key(b, w, v + pairTags[w].length);
      const end = (state: number) => {
        const [a, b, v] = unkey(state);
        return v === tags.length ? probability(a, b, ROOT_EDGE) : 0;
      };
      /** Each pair that can read letters from `i`, with where it ends. */
      const each = (i: number, visit: (w: number, j: number) => void) => {
        for (let length = 1; length <= longest && i + length <= n; length++) {
          const found = byLetters.get(word.slice(i, i + length));
          if (found) for (const w of found) visit(w, i + length);
        }
      };
      const start = key(UNSEEN, ROOT_EDGE, 0);

      // Every reading: forward and backward sums over letter positions.
      const forward: Lattice = Array.from({ length: n + 1 }, () => new Map());
      forward[0].set(start, 1);
      for (let i = 0; i < n; i++) {
        for (const [state, alpha] of forward[i]) {
          const [a, b, v] = unkey(state);
          each(i, (w, j) => {
            if (!fits(w, v)) return;
            const to = next(b, w, v);
            forward[j].set(to, (forward[j].get(to) ?? 0) + alpha * probability(a, b, w));
          });
        }
      }
      let total = 0;
      for (const [state, alpha] of forward[n]) total += alpha * end(state);
      if (!(total > 0)) return { score: 0 };
      const backward: Lattice = Array.from({ length: n + 1 }, () => new Map());
      for (const state of forward[n].keys()) backward[n].set(state, end(state));
      for (let i = n - 1; i >= 0; i--) {
        for (const state of forward[i].keys()) {
          const [a, b, v] = unkey(state);
          let sum = 0;
          each(i, (w, j) => {
            if (fits(w, v)) sum += probability(a, b, w) * (backward[j].get(next(b, w, v)) ?? 0);
          });
          backward[i].set(state, sum);
        }
      }

      // The readings that give the intended sounds: sums and the most likely split, over (letter, sound) positions.
      const cell = (i: number, s: number) => i * (m + 1) + s;
      const sums: Lattice = Array.from({ length: (n + 1) * (m + 1) }, () => new Map());
      const best = Array.from({ length: (n + 1) * (m + 1) }, () => new Map<number, { weight: number; from: number; i: number; s: number }>());
      sums[cell(0, 0)].set(start, 1);
      best[cell(0, 0)].set(start, { weight: 1, from: -1, i: -1, s: -1 });
      for (let i = 0; i < n; i++) {
        for (let s = 0; s < m; s++) {
          for (const [state, alpha] of sums[cell(i, s)]) {
            const [a, b, v] = unkey(state);
            const here = best[cell(i, s)].get(state)!.weight;
            each(i, (w, j) => {
              const spelled = sounds[w];
              if (s + spelled.length > m || !fits(w, v)) return;
              for (let k = 0; k < spelled.length; k++) if (spelled[k] !== intended[s + k]) return;
              const p = probability(a, b, w);
              const to = next(b, w, v);
              const at = cell(j, s + spelled.length);
              sums[at].set(to, (sums[at].get(to) ?? 0) + alpha * p);
              const known = best[at].get(to);
              if (!known || here * p > known.weight) best[at].set(to, { weight: here * p, from: state, i, s });
            });
          }
        }
      }
      let reached = 0;
      let last = -1;
      let lastWeight = 0;
      for (const [state, alpha] of sums[cell(n, m)]) {
        const closing = end(state);
        reached += alpha * closing;
        const weight = best[cell(n, m)].get(state)!.weight * closing;
        if (weight > lastWeight) { lastWeight = weight; last = state; }
      }
      if (!(reached > 0)) return { score: 0 };

      /** The share of every reading's weight that reads letters from `i` as pair `w`. */
      const share = (i: number, w: number) => {
        let sum = 0;
        for (const [state, alpha] of forward[i]) {
          const [a, b, v] = unkey(state);
          if (fits(w, v)) sum += alpha * probability(a, b, w) * (backward[i + letters[w].length].get(next(b, w, v)) ?? 0);
        }
        return sum / total;
      };
      let weakest: ReadBackUnit | undefined;
      for (let i = n, s = m, state = last; i > 0;) {
        const step = best[cell(i, s)].get(state)!;
        const w = unkey(state)[1];
        const unit = { letters: letters[w], sounds: sounds[w], share: share(step.i, w) };
        if (!weakest || unit.share <= weakest.share) weakest = unit;
        i = step.i;
        s = step.s;
        state = step.from;
      }
      return { score: Math.min(1, reached / total), weakest };
    },
  };
}

/**
 * The letters a reader takes for each keyed sound no one-sound pair spells:
 * for a vowel under a stress the table never saw it with, the letters that
 * spell that vowel most often under any stress; otherwise the writer's own
 * fallback. A sound with neither is left out and reads with score 0.
 */
export function readBackFallback(
  pairs: PairCounts, inventory: Iterable<string>, fallback: Readonly<Record<string, string>>,
): Record<string, string> {
  const spelled = new Set<string>();
  const mostFrequent = new Map<string, string>();
  for (const [index, entry] of pairs.pairs.entries()) {
    if (index === ROOT_EDGE) continue;
    const [group, ...keys] = entry.split(" ");
    if (keys.length !== 1) continue;
    spelled.add(keys[0]);
    const sound = keys[0].split("~")[0];
    if (!mostFrequent.has(sound)) mostFrequent.set(sound, group);
  }
  const out: Record<string, string> = {};
  for (const sound of inventory) {
    for (const key of [sound, ...["p", "s", "u"].map((tag) => keyVowel(sound, tag))]) {
      if (spelled.has(key) || out[key]) continue;
      const letters = (key === sound ? undefined : mostFrequent.get(sound)) ?? fallback[sound];
      if (letters) out[key] = letters;
    }
  }
  return out;
}
