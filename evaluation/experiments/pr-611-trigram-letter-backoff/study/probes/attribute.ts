// Attribute each odd spot of a spelled root to where it came from (#604 W4 odd-spelling study).
// An odd spot is a window of k letters of ^spelling$ that no reference spelling has: k = 3 is the scorer's writer
// rare (D1), k = 4 is the second detector (D2). Each window is mapped to the pairs that spelled it, read from the
// writer's trace, and to the chain's own counts for the draw that placed its last pair (or the root end).
import { Counts, EDGE, NONE, keyOf, type Root } from "./model.ts";
import { isKnownMisaligned, isVowel } from "./rules.ts";
import type { SpelledPair } from "./common.ts";

export const grams = (s: string, k: number) => { const m = `^${s}$`; return Array.from({ length: Math.max(0, m.length - k + 1) }, (_, i) => m.slice(i, i + k)); };
/** k-gram document counts over reference spellings, in total and per fold. */
function gramCounts(spellings: string[], k: number, foldOf?: (s: string) => number, folds = 10) {
  const total = new Map<string, number>(); const byFold = foldOf ? Array.from({ length: folds }, () => new Map<string, number>()) : [];
  for (const s of spellings) for (const g of new Set(grams(s, k))) { total.set(g, (total.get(g) ?? 0) + 1); if (foldOf) { const m = byFold[foldOf(s)]; m.set(g, (m.get(g) ?? 0) + 1); } }
  return (g: string, fold?: number) => (total.get(g) ?? 0) - (fold === undefined ? 0 : byFold[fold].get(g) ?? 0);
}
export interface Detector { k: number; odd: (g: string, fold?: number) => boolean; spots: (s: string, fold?: number) => number[] }
/** D1, the scorer's writer rare: window starts of letter trigrams no reference spelling outside `fold` has. */
export function d1(spellings: string[], foldOf?: (s: string) => number): Detector {
  const c3 = gramCounts(spellings, 3, foldOf);
  const odd = (g: string, fold?: number) => c3(g, fold) < 1;
  return { k: 3, odd, spots: (s, fold) => grams(s, 3).flatMap((g, j) => odd(g, fold) ? [j] : []) };
}
/** D2: window starts of letter 4-grams no reference spelling outside `fold` has, one of whose trigrams fewer than 20 have. */
export function d2(spellings: string[], foldOf?: (s: string) => number): Detector {
  const c3 = gramCounts(spellings, 3, foldOf), c4 = gramCounts(spellings, 4, foldOf);
  const odd = (g: string, fold?: number) => c4(g, fold) < 1 && (c3(g.slice(0, 3), fold) < 20 || c3(g.slice(1), fold) < 20);
  return { k: 4, odd, spots: (s, fold) => grams(s, 4).flatMap((g, j) => odd(g, fold) ? [j] : []) };
}

/** Per pair key: count in the fit and the share of it from known-misaligned roots. */
export function pairOrigins(fitRoots: Root[]) {
  const all = new Map<string, number>(), bad = new Map<string, number>();
  for (const r of fitRoots) { const m = isKnownMisaligned(r); for (const p of r.pairs) { const k = keyOf(p); all.set(k, (all.get(k) ?? 0) + 1); if (m) bad.set(k, (bad.get(k) ?? 0) + 1); } }
  return { count: (k: string) => all.get(k) ?? 0, badShare: (k: string) => (bad.get(k) ?? 0) / (all.get(k) || 1) };
}

const SILENT_CONSONANTS = /^(kn|gn|wr|mb|bt|mn|ps|pn|rh|wh|gh|lk|lm|sc)|(mb|bt|mn|gn|lk|lm)$/;
/** A one-sound group with a letter that spells nothing on its own: a vowel letter in a consonant's group, a silent consonant pair, or a consonant other than r, w, y in a vowel's group. */
export function hasSilentLetter(letters: string, sounds: string[]) {
  if (sounds.length !== 1) return false;
  if (isVowel(sounds[0])) return /[^aeiouyrw]/.test(letters);
  return /[aeiou]/.test(letters) && !/^(qu|gu)$/.test(letters) ? true : SILENT_CONSONANTS.test(letters);
}

export const CAUSES = [
  "aligner error pair",
  "odd group inside one pair",
  "one back: pair never before this sound (forced)",
  "one back: unseen pair drawn over seen ones",
  "two back: history never seen",
  "two back: history seen, never before this sound (forced)",
  "two back: unseen pair drawn over seen ones",
  "needs three pairs back (longer than the chain reads)",
  "seen in context, rare anyway",
] as const;
export type Cause = typeof CAUSES[number];

export interface Spot { optionsSeenTwo: boolean; optionsSeenOne: boolean; historyTotal: number; historyTypes: number; window: string; at: number; cause: Cause; span: number; level: number; historySeen: boolean; firstPair: boolean; position: string; minCount: number; twoSound: boolean; silent: boolean; badPair: string | null; tokens: string[]; drawP: number }

/** Attribute the odd windows of one spelled root. `order` caps the level the writer could use (2 for the bigram). */
export function attribute(pairs: SpelledPair[], spots: number[], k: number, c: Counts, origins: ReturnType<typeof pairOrigins>, order: 2 | 3): Spot[] {
  const toks = [EDGE, ...pairs.map((p) => p.key), EDGE];
  const owner: number[] = [0]; pairs.forEach((p, t) => { for (const _ of p.letters) owner.push(t + 1); }); owner.push(toks.length - 1);
  const marked = `^${pairs.map((p) => p.letters).join("")}$`;
  const sylFirst = (t: number) => t === 0 ? -1 : t === toks.length - 1 ? 1e9 : pairs[t - 1].syllables[0];
  const sylLast = (t: number) => t === 0 ? -1 : t === toks.length - 1 ? 1e9 : pairs[t - 1].syllables.at(-1)!;
  return spots.map((j) => {
    const first = owner[j], last = owner[j + k - 1];
    const real = Array.from({ length: last - first + 1 }, (_, i) => first + i).filter((t) => t > 0 && t < toks.length - 1);
    const a = last >= 2 ? toks[last - 2] : NONE, b = toks[last - 1] ?? NONE, w = toks[last];
    const span = last - first + 1;
    const level = last === 0 ? 3 : Math.min(order, c.level(a, b, w));
    const firstPair = last === 1;
    const historySeen = order === 3 && last >= 2 && c.two.seen(a + "\t" + b);
    const keys = real.map((t) => toks[t]);
    const badPair = keys.find((key) => origins.badShare(key) > 0.5) ?? null;
    // The draw's options: every pair that could spell the sound(s) at that point, read from the trace's candidates.
    const at = last <= pairs.length ? pairs.slice(0, last - 1).reduce((n, p) => n + p.sounds.length, 0) : -1;
    const snd = pairs.flatMap((p) => p.sounds);
    const options = at < 0 ? [EDGE] : [...new Set(pairs[last - 1].weights.map(([l]) => l))].flatMap((l) => [`${l} ${snd[at]}`, `${l} ${snd[at]} ${snd[at + 1]}`]).filter((o) => c.uni.has(o));
    const optionsSeenTwo = historySeen && options.some((o) => c.two.count(a + "\t" + b, o) > 0);
    const optionsSeenOne = options.some((o) => c.one.count(b, o) > 0);
    const h = c.two.map.get(a + "\t" + b);
    let cause: Cause;
    if (badPair) cause = "aligner error pair";
    else if (span === 1) cause = "odd group inside one pair";
    else if (level === 1) cause = optionsSeenOne ? "one back: unseen pair drawn over seen ones" : "one back: pair never before this sound (forced)";
    else if (level === 2 && span >= 3) cause = !historySeen ? "two back: history never seen" : optionsSeenTwo ? "two back: unseen pair drawn over seen ones" : "two back: history seen, never before this sound (forced)";
    else if (level === 3 && span >= 4) cause = "needs three pairs back (longer than the chain reads)";
    else cause = "seen in context, rare anyway";
    const position = first === 0 ? "start" : last === toks.length - 1 ? "end"
      : span === 1 ? (sylFirst(first) !== sylLast(first) ? "syllable boundary" : "inside a syllable")
      : sylLast(last - 1) !== sylFirst(last) ? "syllable boundary" : "inside a syllable";
    return {
      optionsSeenTwo, optionsSeenOne, historyTotal: historySeen ? h!.total : 0, historyTypes: historySeen ? h!.counts.size : 0,
      window: marked.slice(j, j + k), at: j, cause, span, level, historySeen, firstPair, position,
      minCount: keys.length ? Math.min(...keys.map(origins.count)) : 0,
      twoSound: keys.some((key) => key.split(" ").length === 3),
      silent: real.some((t) => hasSilentLetter(pairs[t - 1].letters, pairs[t - 1].sounds)),
      badPair, tokens: toks.slice(first, last + 1).map((t) => t === EDGE ? "#" : t.replace(" ", "=/") + "/"),
      drawP: last >= 1 && last <= pairs.length ? pairs[last - 1].p : NaN,
    };
  });
}
export const countBucket = (n: number) => n < 10 ? "<10" : n < 100 ? "10–99" : "≥100";

/**
 * The fewest odd windows any spelling of `sounds` from the table's pairs can have: a shortest path over the
 * last k − 1 letters. When the writer's spelling has more, some of its odd spots were avoidable; when it has
 * no more, the sounds themselves force them.
 */
export function minOdd(sounds: string[], c: Counts, fallback: Record<string, string>, det: Detector, fold?: number): number {
  const starting = startingOf(c);
  const n = sounds.length;
  const single = (i: number) => starting.get(sounds[i]) ?? [`${fallback[sounds[i]]} ${sounds[i]}`];
  let frontier = new Map<string, number>([[`^`, 0]]);
  const step = (state: string, letters: string, cost: number) => {
    let s = state;
    for (const ch of letters) { s += ch; if (s.length >= det.k) { if (det.odd(s.slice(-det.k), fold)) cost++; } s = s.slice(-(det.k - 1)); }
    return [s, cost] as const;
  };
  // Positions advance by one or two sounds; keep a frontier per position.
  const at: Map<string, number>[] = Array.from({ length: n + 1 }, () => new Map());
  at[0] = frontier;
  for (let i = 0; i < n; i++) {
    const opts = [...single(i).map((k) => [k, 1] as const), ...(i + 1 < n ? (starting.get(sounds[i] + " " + sounds[i + 1]) ?? []).map((k) => [k, 2] as const) : [])];
    for (const [state, cost] of at[i]) for (const [key, w] of opts) {
      const [s2, c2] = step(state, lettersOfKey(key), cost);
      const m = at[i + w]; if ((m.get(s2) ?? Infinity) > c2) m.set(s2, c2);
    }
  }
  let best = Infinity;
  for (const [state, cost] of at[n]) best = Math.min(best, step(state, "$", cost)[1]);
  return best;
}
const lettersOfKey = (k: string) => k.split(" ")[0];
const startingCache = new WeakMap<Counts, Map<string, string[]>>();
function startingOf(c: Counts) {
  let m = startingCache.get(c); if (m) return m;
  m = new Map();
  for (const k of c.uni.keys()) { if (k === EDGE) continue; const s = k.split(" ").slice(1).join(" "); (m.get(s) ?? m.set(s, []).get(s)!).push(k); }
  startingCache.set(c, m); return m;
}
