// Scratch pair chain (#604 W4 odd-spelling study). String-keyed, recursive, with a pluggable probability so variants
// can be scouted. With the shipped probability it must reproduce the shipped writers draw for draw (see verify.ts).
import { readFileSync } from "node:fs";
export interface Sound { sound: string }
export interface Pair { letters: string; sounds: Sound[] }
export interface Root { spelling: string; fold: number; pairs: Pair[] }
export const readAligned = (path: string): Root[] => readFileSync(path, "utf8").trim().split("\n").map((l) => JSON.parse(l));
export const keyOf = (p: Pair) => [p.letters, ...p.sounds.map((s) => s.sound)].join(" ");
export const lettersOf = (k: string) => k.split(" ")[0];
export const widthOf = (k: string) => k.split(" ").length - 1;
export const EDGE = "", NONE = "\u0000";

/** A smoothing table: for each history, its followers' counts. */
export class Level {
  readonly map = new Map<string, { total: number; counts: Map<string, number> }>();
  add(h: string, w: string) { let e = this.map.get(h); if (!e) this.map.set(h, e = { total: 0, counts: new Map() }); e.total++; e.counts.set(w, (e.counts.get(w) ?? 0) + 1); }
  count(h: string, w: string) { return this.map.get(h)?.counts.get(w) ?? 0; }
  seen(h: string) { return this.map.has(h); }
  /** Witten-Bell: (c(h,w) + T(h)·lower) / (c(h) + T(h)); an unseen history passes `lower` through. */
  wb(h: string, w: string, lower: number) { const e = this.map.get(h); if (!e) return lower; return ((e.counts.get(w) ?? 0) + e.counts.size * lower) / (e.total + e.counts.size); }
}

/** Counts of the pair chain over `roots`: unigram, one-pair and two-pair levels. Chains are [NONE, EDGE, ...pairs, EDGE]. */
export class Counts {
  readonly uni = new Map<string, number>(); N = 0;
  readonly one = new Level(); readonly two = new Level();
  readonly chains: string[][] = [];
  constructor(roots: Root[]) {
    for (const r of roots) {
      const toks = [NONE, EDGE, ...r.pairs.map(keyOf), EDGE];
      this.chains.push(toks);
      for (let i = 2; i < toks.length; i++) {
        this.uni.set(toks[i], (this.uni.get(toks[i]) ?? 0) + 1); this.N++;
        this.one.add(toks[i - 1], toks[i]);
        if (toks[i - 2] !== NONE) this.two.add(toks[i - 2] + "\t" + toks[i - 1], toks[i]);
      }
    }
  }
  pu = (w: string) => (this.uni.get(w) ?? 1) / this.N;
  /** The highest level at which a → b → w was seen: 3 two pairs back, 2 one pair back, 1 neither. */
  level = (a: string, b: string, w: string) => this.two.count(a + "\t" + b, w) ? 3 : this.one.count(b, w) ? 2 : 1;
}

export type Prob = (a: string, b: string, w: string) => number;
export const bigramProb = (c: Counts): Prob => (_a, b, w) => c.one.wb(b, w, c.pu(w));
export const trigramProb = (c: Counts): Prob => (a, b, w) => c.two.wb(a + "\t" + b, w, c.one.wb(b, w, c.pu(w)));

export interface Draw { a: string; b: string; w: string; options: string[]; weights: number[]; roll: number }
/** A whole-root sampler: backward sums, then forward draws, one rand() per draw, as the shipped chain does. */
export function sampler(c: Counts, p: Prob, fallback: Record<string, string>, order: 2 | 3) {
  const starting = new Map<string, string[]>();
  for (const k of c.uni.keys()) { if (k === EDGE) continue; const s = k.split(" ").slice(1).join(" "); (starting.get(s) ?? starting.set(s, []).get(s)!).push(k); }
  const cmp = (a: string, b: string) => (c.uni.get(b)! - c.uni.get(a)!) || (a < b ? -1 : a > b ? 1 : 0);
  for (const list of starting.values()) list.sort(cmp);
  return (sounds: string[], rand: () => number): Draw[] => {
    const n = sounds.length;
    const single = (i: number) => { const got = starting.get(sounds[i]); if (got) return got; const l = fallback[sounds[i]]; if (!l) throw new Error(`no spelling for ${sounds[i]}`); return [`${l} ${sounds[i]}`]; };
    const opts = sounds.map((_, i) => [...single(i), ...(i + 1 < n ? starting.get(sounds[i] + " " + sounds[i + 1]) ?? [] : [])]);
    const memo = new Map<string, number>();
    const finish = (i: number, a: string, b: string): number => {
      if (i === n) return p(a, b, EDGE);
      const key = `${i}\n${order === 3 ? a : ""}\n${b}`;
      const got = memo.get(key); if (got !== undefined) return got;
      let sum = 0; for (const w of opts[i]) sum += p(a, b, w) * finish(i + widthOf(w), b, w);
      memo.set(key, sum); return sum;
    };
    const draws: Draw[] = []; let a = NONE, b = EDGE;
    for (let i = 0; i < n;) {
      const o = opts[i];
      const weights = o.map((w) => p(a, b, w) * finish(i + widthOf(w), b, w));
      const total = weights.reduce((x, y) => x + y, 0);
      const roll = rand() * total; let k = 0;
      for (let bound = weights[0]; roll >= bound && k < o.length - 1;) bound += weights[++k];
      const w = o[k];
      draws.push({ a, b, w, options: o, weights: weights.map((x) => x / total), roll: roll / total });
      a = b; b = w; i += widthOf(w);
    }
    return draws;
  };
}

/** A Writer from a sampler, built on the repository's fitted spelling so writeRoot and the trace work as shipped. */
export function asWriter(id: string, sample: ReturnType<typeof sampler>, startFittedSpelling: any) {
  return {
    id,
    write: ({ syllables, rand, trace }: any) => {
      const spelling = startFittedSpelling(syllables, trace);
      const phones = spelling.phones; let i = 0;
      for (const d of sample(phones.map((ph: any) => ph.soundAtSpelling), rand)) {
        const draw = { weights: d.options.map((o, k) => [lettersOf(o), d.weights[k]] as const), roll: d.roll };
        spelling.append(phones[i], lettersOf(d.w), draw, widthOf(d.w) === 2 ? phones[i + 1] : undefined);
        i += widthOf(d.w);
      }
      return spelling.finish();
    },
  };
}
