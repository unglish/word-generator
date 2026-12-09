// Scratch pair chain model and chain reader (#604 W4 read-back, fork A option 2).
// The model mirrors src/core/writers/fitted-pair-chain.ts: pairs numbered as the bigram table, Witten-Bell smoothed,
// the trigram level backing off to the bigram, the first pair after the edge drawn with no two-pair history.
// The reader reads the chain the other way: P(sounds | letters) = sum over splits giving those letters and sounds of
// the chain's weight, over the sum over every split and reading of those letters.
const R = process.env.REPO!;
const { fitPairBigramTable, fitPairTrigramTable } = await import(`${R}/evaluation/corpus/writer-fit.ts`);
import type { AlignedRootLite } from "./ngram.ts";

export const EDGE = 0;
const NO_HISTORY = -1;

export interface Chain {
  order: 2 | 3;
  letters: string[];
  widths: number[];
  sounds: string[][];
  byLetters: Map<string, number[]>;
  maxLetters: number;
  /** P(w | a b); a = NO_HISTORY for the pair right after the edge. */
  p(a: number, b: number, w: number): number;
}

export function chainTables(roots: AlignedRootLite[]) {
  const bigram = fitPairBigramTable(roots as any);
  const trigrams = fitPairTrigramTable(roots as any, bigram.pairs);
  return { bigram, trigrams };
}

export function buildChain(tables: { bigram: any; trigrams: any }, order: 2 | 3, fallback: Record<string, string>): Chain {
  const { bigram, trigrams } = tables;
  const letters: string[] = [], widths: number[] = [], sounds: string[][] = [];
  const startingWith = new Set<string>();
  for (const [index, entry] of (bigram.pairs as string[]).entries()) {
    const [group, ...s] = entry.split(" ");
    letters.push(group); widths.push(s.length); sounds.push(index === EDGE ? [] : s);
    if (index !== EDGE) startingWith.add(s.join(" "));
  }
  const unigram = new Array<number>(bigram.pairs.length).fill(0);
  const level = (follows: number[][], uni?: number[]) => {
    const counts = follows.map((flat) => { const m = new Map<number, number>(); for (let k = 0; k < flat.length; k += 2) { m.set(flat[k], flat[k + 1]); if (uni) uni[flat[k]] += flat[k + 1]; } return m; });
    const types = counts.map((m) => m.size);
    const denom = counts.map((m) => [...m.values()].reduce((a, b) => a + b, 0) + m.size);
    return { counts, types, denom };
  };
  const pairLevel = level(bigram.follows, unigram);
  const tokens = unigram.reduce((a, b) => a + b, 0);
  const share = unigram.map((c) => c / tokens);
  for (const [sound, group] of Object.entries(fallback)) {
    if (startingWith.has(sound)) continue;
    letters.push(group); widths.push(1); sounds.push([sound]); share.push(1 / tokens);
  }
  const stride = letters.length;
  const seenBefore = bigram.follows.length;
  const p2 = (b: number, w: number) => b >= seenBefore ? share[w]
    : ((pairLevel.counts[b].get(w) ?? 0) + pairLevel.types[b] * share[w]) / pairLevel.denom[b];
  const histLevel = order === 3 ? level(trigrams.follows) : undefined;
  const histIndex = new Map<number, number>();
  if (order === 3) for (let k = 0; k < trigrams.histories.length; k += 2) histIndex.set(trigrams.histories[k] * stride + trigrams.histories[k + 1], k / 2);
  const p = order === 2 || !histLevel ? (_a: number, b: number, w: number) => p2(b, w) : (a: number, b: number, w: number) => {
    const lower = p2(b, w);
    if (a === NO_HISTORY) return lower;
    const h = histIndex.get(a * stride + b);
    if (h === undefined) return lower;
    return ((histLevel.counts[h].get(w) ?? 0) + histLevel.types[h] * lower) / histLevel.denom[h];
  };
  const byLetters = new Map<string, number[]>();
  let maxLetters = 1;
  for (let i = 1; i < letters.length; i++) {
    (byLetters.get(letters[i]) ?? byLetters.set(letters[i], []).get(letters[i])!).push(i);
    maxLetters = Math.max(maxLetters, letters[i].length);
  }
  return { order, letters, widths, sounds, byLetters, maxLetters, p };
}

export interface ChainReading {
  /** P(letters), summed over every split and reading. */
  total: number;
  /** P(letters, intended sounds). */
  intended: number;
  posterior: number;
  /** The single most likely split and reading (Viterbi). */
  best: { sounds: string[]; units: string[] };
  /** The most likely split that gives the intended sounds, unit by unit, with each unit's local share (see below). */
  units: { letters: string; sounds: string[]; share: number }[];
}

/**
 * Read `word` with the chain. With `intended`, also the weight of the splits that give those sounds.
 * Each unit's `share`: over every split and reading of the word, the share of weight whose reading of that unit's
 * letters (same span, same split boundaries) is the intended sounds, among readings that split that span the same way.
 */
export function readChain(chain: Chain, word: string, intended: readonly string[], tags?: readonly string[]): ChainReading {
  const L = word.length, m = intended.length;
  const { p, byLetters, maxLetters, letters, widths, sounds, order } = chain;
  const stride = letters.length + 1;
  const VV = tags ? tags.length + 1 : 1;
  // With `tags` (one per vowel, in order), every reading must give its vowels those stress tags (`ɚ~p`).
  const pairTags = sounds.map((ss) => ss.filter((x) => x.includes("~")).map((x) => x.slice(x.indexOf("~") + 1)));
  const fits = (w: number, v: number) => { if (!tags) return true; const t = pairTags[w]; if (v + t.length > tags.length) return false; for (let i = 0; i < t.length; i++) if (t[i] !== tags[v + i]) return false; return true; };
  const nv = (w: number, v: number) => tags ? v + pairTags[w].length : 0;
  const key = (a: number, b: number, v: number) => ((a + 1) * stride + b) * VV + v;
  const unkey = (k: number) => { const v = k % VV; const r = (k - v) / VV; return [Math.floor(r / stride) - 1, r % stride, v] as const; };
  const done = (v: number) => !tags || v === tags.length;
  const next = (b: number, w: number, v: number) => key(order === 3 ? b : NO_HISTORY, w, nv(w, v));
  const fwd: Map<number, number>[] = Array.from({ length: L + 1 }, () => new Map());
  const vit: Map<number, { v: number; from: number; at: number }>[] = Array.from({ length: L + 1 }, () => new Map());
  fwd[0].set(key(NO_HISTORY, EDGE, 0), 1); vit[0].set(key(NO_HISTORY, EDGE, 0), { v: 1, from: -1, at: -1 });
  for (let i = 0; i < L; i++) {
    for (const [k, alpha] of fwd[i]) {
      const [a, b, v] = unkey(k); const vb = vit[i].get(k)!.v;
      for (let l = 1; l <= maxLetters && i + l <= L; l++) {
        const ids = byLetters.get(word.slice(i, i + l)); if (!ids) continue;
        for (const w of ids) {
          if (!fits(w, v)) continue;
          const pr = p(a, b, w); const nk = next(b, w, v);
          fwd[i + l].set(nk, (fwd[i + l].get(nk) ?? 0) + alpha * pr);
          const cand = vb * pr; const cur = vit[i + l].get(nk);
          if (!cur || cand > cur.v) vit[i + l].set(nk, { v: cand, from: k, at: i });
        }
      }
    }
  }
  let total = 0, bestV = -1, bestK = -1;
  for (const [k, alpha] of fwd[L]) { const [a, b, v] = unkey(k); if (!done(v)) continue; const e = p(a, b, EDGE); total += alpha * e; const x = vit[L].get(k)!.v * e; if (x > bestV) { bestV = x; bestK = k; } }
  const bestSounds: string[] = [], bestUnits: string[] = [];
  for (let at = L, k = bestK; at > 0 && k >= 0;) { const [, b] = unkey(k); bestSounds.unshift(...sounds[b]); bestUnits.unshift(letters[b]); const cell = vit[at].get(k)!; at = cell.at; k = cell.from; }
  // Intended: forward over (letter position, sound index).
  const fi: Map<number, number>[][] = Array.from({ length: L + 1 }, () => Array.from({ length: m + 1 }, () => new Map()));
  const vi: Map<number, { v: number; from: number; at: number; ks: number }>[][] = Array.from({ length: L + 1 }, () => Array.from({ length: m + 1 }, () => new Map()));
  fi[0][0].set(key(NO_HISTORY, EDGE, 0), 1); vi[0][0].set(key(NO_HISTORY, EDGE, 0), { v: 1, from: -1, at: -1, ks: -1 });
  for (let i = 0; i < L; i++) for (let s = 0; s < m; s++) {
    for (const [k, alpha] of fi[i][s]) {
      const [a, b, v] = unkey(k); const vb = vi[i][s].get(k)!.v;
      for (let l = 1; l <= maxLetters && i + l <= L; l++) {
        const ids = byLetters.get(word.slice(i, i + l)); if (!ids) continue;
        for (const w of ids) {
          const ws = sounds[w]; if (s + ws.length > m) continue;
          let ok = true; for (let t = 0; t < ws.length; t++) if (ws[t] !== intended[s + t]) { ok = false; break; }
          if (!ok || !fits(w, v)) continue;
          const pr = p(a, b, w); const nk = next(b, w, v); const ns = s + widths[w];
          fi[i + l][ns].set(nk, (fi[i + l][ns].get(nk) ?? 0) + alpha * pr);
          const cand = vb * pr; const cur = vi[i + l][ns].get(nk);
          if (!cur || cand > cur.v) vi[i + l][ns].set(nk, { v: cand, from: k, at: i, ks: s });
        }
      }
    }
  }
  let inten = 0, ibV = -1, ibK = -1;
  for (const [k, alpha] of fi[L][m]) { const [a, b, v] = unkey(k); if (!done(v)) continue; const e = p(a, b, EDGE); inten += alpha * e; const x = vi[L][m].get(k)!.v * e; if (x > ibV) { ibV = x; ibK = k; } }
  // Backward over every reading, for each intended unit's marginal: the share of all readings' weight that reads
  // that unit's letters, at that place, as that pair.
  const bwd: Map<number, number>[] = Array.from({ length: L + 1 }, () => new Map());
  for (const k of fwd[L].keys()) { const [a, b, v] = unkey(k); bwd[L].set(k, done(v) ? p(a, b, EDGE) : 0); }
  for (let i = L - 1; i >= 0; i--) {
    for (const k of fwd[i].keys()) {
      const [a, b, v] = unkey(k); let sum = 0;
      for (let l = 1; l <= maxLetters && i + l <= L; l++) {
        const ids = byLetters.get(word.slice(i, i + l)); if (!ids) continue;
        for (const w of ids) if (fits(w, v)) sum += p(a, b, w) * (bwd[i + l].get(next(b, w, v)) ?? 0);
      }
      bwd[i].set(k, sum);
    }
  }
  const marginal = (i: number, w: number) => {
    let sum = 0; const j = i + letters[w].length;
    for (const [k, alpha] of fwd[i]) { const [a, b, v] = unkey(k); if (fits(w, v)) sum += alpha * p(a, b, w) * (bwd[j].get(next(b, w, v)) ?? 0); }
    return total > 0 ? sum / total : 0;
  };
  const units: ChainReading["units"] = [];
  for (let at = L, s = m, k = ibK; at > 0 && k >= 0;) { const [, b] = unkey(k); const cell = vi[at][s].get(k)!; units.unshift({ letters: letters[b], sounds: sounds[b], share: marginal(cell.at, b) }); at = cell.at; s = cell.ks; k = cell.from; }
  return { total, intended: inten, posterior: total > 0 ? inten / total : 0, best: { sounds: bestSounds, units: bestUnits }, units };
}
