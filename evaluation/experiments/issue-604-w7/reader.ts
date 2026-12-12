/**
 * WX2 (#604): a letter-to-sound reader fitted from W3's aligned corpus.
 *
 * The reader sees letters only. For each letter group g (1 to 4 letters) at a
 * position in a spelling it estimates P(g is one unit spelling sounds s | the
 * letters around g). The estimate is a ratio of counts
 * in the training folds: how often g, in that letter context, was aligned as
 * one unit spelling s, over how often the letters of g occurred there at all.
 * The rest of the mass is "these letters are not one unit here", so the ratio
 * already prices segmentation: `c` before `h` is rarely a unit by itself.
 *
 * Contexts back off with Witten-Bell interpolation, from the letter before
 * and three letters after, down to no context (`CHAINS`).
 *
 * It does not read stress, syllables or sounds: a writer fitted on the same
 * alignments conditions on sounds, so the two models share only the letter
 * groups the aligner found.
 */
import { FOLD_COUNT } from "../../corpus/real-word-score.js";

export interface Pair { letters: string; sounds: string[] }
export interface AlignedWord { spelling: string; fold: number; pairs: Pair[]; syllables: number }

export const MAX_LETTERS = 4;
const LEVELS = 6;
export const DEFAULT_CHAIN: Chain = "left-first";
/** Weight of an arc the training folds never saw, used only on the intended path. */
export const FLOOR = 1e-6;

/**
 * Letter classes. `split` separates front vowel letters (e, i, y), which
 * soften a preceding c or g, from back ones (a, o, u); `vowel` lumps them.
 */
export const CLASSES = {
  split: (letter: string) => letter === "^" || letter === "$" ? letter : "eiy".includes(letter) ? "F" : "aou".includes(letter) ? "B" : "C",
  vowel: (letter: string) => letter === "^" || letter === "$" ? letter : "aeiou".includes(letter) ? "V" : letter === "y" ? "Y" : "C",
} as const;
export type Classes = keyof typeof CLASSES;
export const DEFAULT_CLASSES: Classes = "split";

/**
 * Context chains, from most to least specific. The right side reaches three
 * letters with the end marker, so `a` in `jane` sees `ne$`, a split vowel's
 * marker. `left-first` drops the left letter before narrowing the right side;
 * `left-last` keeps it until the right side is one letter.
 */
export const CHAINS = {
  "left-first": ["L1+R3", "Lclass+R3", "Lclass+R2", "Lclass+R1", "Lclass+Rclass", "none"],
  "left-last": ["L1+R3", "L1+R2", "L1+R1", "Lclass+R1", "Lclass+Rclass", "none"],
} as const;
export type Chain = keyof typeof CHAINS;

function contextsOf(word: string, i: number, j: number, chain: Chain, classes: Classes): string[] {
  const padded = `${word}$`;
  const parts: Record<string, string> = {
    L1: i === 0 ? "^" : word[i - 1],
    R1: padded[j] ?? "$",
    R2: padded.slice(j, j + 2) || "$",
    R3: padded.slice(j, j + 3) || "$",
  };
  parts.Lclass = CLASSES[classes](parts.L1);
  parts.Rclass = CLASSES[classes](parts.R1);
  return CHAINS[chain].map((level, k) => level === "none" ? `${k}|_` : `${k}|${level.split("+").map(name => parts[name]).join("_")}`);
}

type FoldCounts = Float64Array;
const zero = () => new Float64Array(FOLD_COUNT + 1); // last entry is the total

function bump(map: Map<string, FoldCounts>, key: string, fold: number) {
  let counts = map.get(key);
  if (!counts) map.set(key, counts = zero());
  counts[fold] += 1;
  counts[FOLD_COUNT] += 1;
}

const held = (counts: FoldCounts | undefined, fold: number) =>
  counts ? counts[FOLD_COUNT] - (fold >= 0 ? counts[fold] : 0) : 0;

export interface Arc { i: number; j: number; letters: string; sounds: string[]; p: number }

export class LetterReader {
  /** `${g}#${ctx}` → sounds key → counts. */
  private units = new Map<string, Map<string, FoldCounts>>();
  /** `${g}#${ctx}` → occurrence counts. */
  private occurrences = new Map<string, FoldCounts>();
  /** Letter groups ever aligned as a unit, with their sound keys. */
  private unitSounds = new Map<string, Set<string>>();
  private cache = new Map<string, number>();
  /** Held-out fold; -1 uses every fold. */
  fold = -1;

  constructor(words: readonly AlignedWord[], readonly chain: Chain = DEFAULT_CHAIN, readonly classes: Classes = DEFAULT_CLASSES) {
    for (const word of words) {
      let i = 0;
      for (const pair of word.pairs) {
        const j = i + pair.letters.length;
        const key = pair.sounds.join(" ");
        if (!this.unitSounds.has(pair.letters)) this.unitSounds.set(pair.letters, new Set());
        this.unitSounds.get(pair.letters)!.add(key);
        for (const ctx of contextsOf(word.spelling, i, j, this.chain, this.classes)) {
          const unitKey = `${pair.letters}#${ctx}`;
          let bySound = this.units.get(unitKey);
          if (!bySound) this.units.set(unitKey, bySound = new Map());
          bump(bySound, key, word.fold);
        }
        i = j;
      }
      if (i !== word.spelling.length) throw new Error(`Pairs do not cover ${word.spelling}`);
    }
    for (const word of words) {
      const w = word.spelling;
      for (let i = 0; i < w.length; i++) {
        for (let l = 1; l <= MAX_LETTERS && i + l <= w.length; l++) {
          const g = w.slice(i, i + l);
          if (!this.unitSounds.has(g)) continue;
          for (const ctx of contextsOf(w, i, i + l, this.chain, this.classes)) bump(this.occurrences, `${g}#${ctx}`, word.fold);
        }
      }
    }
  }

  setFold(fold: number) {
    if (fold !== this.fold) this.cache.clear();
    this.fold = fold;
  }

  /** Sound keys the held-out training folds align with `g`. */
  soundsFor(g: string): string[] {
    const keys = this.unitSounds.get(g);
    if (!keys) return [];
    return [...keys].filter(key => held(this.units.get(`${g}#5|_`)?.get(key), this.fold) > 0).sort();
  }

  /** Interpolated P(g at [i,j) is one unit spelling `soundKey`). */
  probability(word: string, i: number, j: number, soundKey: string): number {
    const g = word.slice(i, j);
    const ctxs = contextsOf(word, i, j, this.chain, this.classes);
    const cacheKey = `${g}#${ctxs[0]}#${soundKey}`;
    const hit = this.cache.get(cacheKey);
    if (hit !== undefined) return hit;
    let p = 0;
    for (let level = LEVELS - 1; level >= 0; level--) {
      const key = `${g}#${ctxs[level]}`;
      const occurrences = held(this.occurrences.get(key), this.fold);
      if (occurrences === 0) continue;
      const bySound = this.units.get(key);
      const unit = held(bySound?.get(soundKey), this.fold);
      // Witten-Bell: distinct outcomes, counting "not a unit" when it occurs.
      let types = 0;
      let unitTotal = 0;
      for (const counts of bySound?.values() ?? []) {
        const c = held(counts, this.fold);
        if (c > 0) { types++; unitTotal += c; }
      }
      if (unitTotal < occurrences) types++;
      p = level === LEVELS - 1 ? unit / occurrences : (unit + types * p) / (occurrences + types);
    }
    this.cache.set(cacheKey, p);
    return p;
  }

  /** Every arc the training folds support for `word`. */
  arcs(word: string): Arc[] {
    const arcs: Arc[] = [];
    for (let i = 0; i < word.length; i++) {
      for (let l = 1; l <= MAX_LETTERS && i + l <= word.length; l++) {
        const g = word.slice(i, i + l);
        for (const key of this.soundsFor(g)) {
          const p = this.probability(word, i, i + l, key);
          if (p > 0) arcs.push({ i, j: i + l, letters: g, sounds: key.split(" "), p });
        }
      }
    }
    return arcs;
  }

  /** Local ratio: P(intended) over the best reading of the same letters in the same place. */
  localRatio(word: string, i: number, j: number, soundKey: string): number {
    const g = word.slice(i, j);
    const own = this.probability(word, i, j, soundKey);
    let best = own;
    for (const key of this.soundsFor(g)) best = Math.max(best, this.probability(word, i, j, key));
    return best > 0 ? Math.max(own, FLOOR) / best : 0;
  }
}

export interface Reading {
  /** The reader's single best sound sequence and its log weight. */
  best: string[];
  bestLog: number;
  /** Best path that yields the intended sounds, its log weight and its units. */
  intendedLog: number;
  intendedUnits: Array<{ letters: string; sounds: string[]; p: number; ratio: number; floored: boolean }>;
  /** log of the summed weight of all readings, and of all paths yielding the intended sounds. */
  allLogSum: number;
  intendedLogSum: number;
}

const logAdd = (a: number, b: number) => {
  if (a === -Infinity) return b;
  if (b === -Infinity) return a;
  const m = Math.max(a, b);
  return m + Math.log(Math.exp(a - m) + Math.exp(b - m));
};

/** Read `word` and score it against `intended`. The reader's fold must already be set. */
export function read(reader: LetterReader, word: string, intended: readonly string[]): Reading {
  const n = word.length;
  const arcs = reader.arcs(word);
  const byStart: Arc[][] = Array.from({ length: n }, () => []);
  for (const arc of arcs) byStart[arc.i].push(arc);

  // Best reading and total weight over every path.
  const best: Array<{ log: number; from: Arc | null }> = Array.from({ length: n + 1 }, () => ({ log: -Infinity, from: null }));
  const sum = new Array<number>(n + 1).fill(-Infinity);
  best[0].log = 0;
  sum[0] = 0;
  for (let i = 0; i < n; i++) {
    if (best[i].log === -Infinity) continue;
    for (const arc of byStart[i]) {
      const lp = Math.log(arc.p);
      if (best[i].log + lp > best[arc.j].log) best[arc.j] = { log: best[i].log + lp, from: arc };
      sum[arc.j] = logAdd(sum[arc.j], sum[i] + lp);
    }
  }
  const bestSounds: string[] = [];
  for (let at = n; at > 0 && best[at].from;) { const arc = best[at].from!; bestSounds.unshift(...arc.sounds); at = arc.i; }

  // Intended path: state (letters read, sounds read). Unseen arcs take FLOOR.
  const m = intended.length;
  const vit = Array.from({ length: n + 1 }, () => new Array<{ log: number; from: [number, number, number, number] | null }>(m + 1));
  const fwd = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(-Infinity));
  for (const row of vit) for (let k = 0; k <= m; k++) row[k] = { log: -Infinity, from: null };
  vit[0][0].log = 0;
  fwd[0][0] = 0;
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < m; k++) {
      if (vit[i][k].log === -Infinity) continue;
      for (let l = 1; l <= MAX_LETTERS && i + l <= n; l++) {
        for (let s = 1; s <= 2 && k + s <= m; s++) {
          const key = intended.slice(k, k + s).join(" ");
          const p = Math.max(reader.probability(word, i, i + l, key), FLOOR);
          // A floor arc over many letters or two sounds is a last resort; charge it per letter and sound.
          const lp = p === FLOOR ? Math.log(FLOOR) * (l + s - 1) : Math.log(p);
          const cand = vit[i][k].log + lp;
          if (cand > vit[i + l][k + s].log) vit[i + l][k + s] = { log: cand, from: [i, k, l, s] };
          fwd[i + l][k + s] = logAdd(fwd[i + l][k + s], fwd[i][k] + lp);
        }
      }
    }
  }
  const units: Reading["intendedUnits"] = [];
  for (let i = n, k = m; i > 0 || k > 0;) {
    const from = vit[i][k].from;
    if (!from) break;
    const [pi, pk, l, s] = from;
    const key = intended.slice(pk, pk + s).join(" ");
    const p = reader.probability(word, pi, pi + l, key);
    units.unshift({ letters: word.slice(pi, pi + l), sounds: intended.slice(pk, pk + s), p, ratio: reader.localRatio(word, pi, pi + l, key), floored: p < FLOOR });
    i = pi; k = pk;
  }
  return {
    best: bestSounds,
    bestLog: Math.max(best[n].log, vit[n][m].log),
    intendedLog: vit[n][m].log,
    intendedUnits: units,
    allLogSum: logAdd(sum[n], fwd[n][m]),
    intendedLogSum: fwd[n][m],
  };
}

export function editDistance(a: readonly string[], b: readonly string[]): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...new Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return d[a.length][b.length];
}

/** The score forms compared in WX2. */
export interface Scores {
  exact: boolean;
  /** Sound error rate of the best reading against the intended sounds. */
  ser: number;
  /** log P(intended path) − log P(best path), Viterbi; 0 when the best reading is the intended one. */
  logRatio: number;
  /** P(intended sounds | letters): summed weight of intended paths over all paths. */
  posterior: number;
  /** The weakest unit on the intended path: its local ratio, and which unit it is. */
  weakest: number;
  weakestUnit: string;
  /** The same over units that spell no vowel sound, and over units that spell one. */
  weakestConsonant: number;
  weakestConsonantUnit: string;
  weakestVowel: number;
  weakestVowelUnit: string;
}

export const VOWEL_SOUNDS = new Set(["ə", "ɪ", "i:", "ɛ", "æ", "ɑ", "ɔ", "ʊ", "u", "ʌ", "eɪ", "aɪ", "aʊ", "ɔɪ", "əʊ", "ɚ", "ɜ"]);
export const isVowelUnit = (sounds: readonly string[]) => sounds.some(sound => VOWEL_SOUNDS.has(sound));

export function scores(reading: Reading, intended: readonly string[]): Scores {
  const weakestOf = (units: Reading["intendedUnits"]) => {
    let ratio = 1;
    let label = "";
    for (const unit of units) {
      if (unit.ratio < ratio) { ratio = unit.ratio; label = `${unit.letters}=/${unit.sounds.join(" ")}/`; }
    }
    return [ratio, label] as const;
  };
  const [weakest, weakestUnit] = weakestOf(reading.intendedUnits);
  const [weakestConsonant, weakestConsonantUnit] = weakestOf(reading.intendedUnits.filter(unit => !isVowelUnit(unit.sounds)));
  const [weakestVowel, weakestVowelUnit] = weakestOf(reading.intendedUnits.filter(unit => isVowelUnit(unit.sounds)));
  return {
    exact: reading.best.join(" ") === intended.join(" "),
    ser: editDistance(reading.best, intended) / Math.max(1, intended.length),
    logRatio: reading.intendedLog - reading.bestLog,
    posterior: Math.exp(reading.intendedLogSum - reading.allLogSum),
    weakest, weakestUnit, weakestConsonant, weakestConsonantUnit, weakestVowel, weakestVowelUnit,
  };
}

export function parseAligned(text: string): AlignedWord[] {
  return text.trim().split("\n").map(line => {
    const { spelling, fold, pairs } = JSON.parse(line) as { spelling: string; fold: number; pairs: Array<Pair & { slots: string[] }> };
    const syllables = pairs.reduce((sum, pair) => sum + pair.slots.filter(slot => slot === "nucleus").length, 0);
    return { spelling, fold, syllables, pairs: pairs.map(({ letters, sounds }) => ({ letters, sounds })) };
  });
}

export const soundsOf = (word: AlignedWord) => word.pairs.flatMap(pair => pair.sounds);
