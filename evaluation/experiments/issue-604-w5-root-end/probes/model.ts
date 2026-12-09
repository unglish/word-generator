// Scratch pair chain for the W5 root-end study (#604). String-keyed, with a pluggable probability, after the
// archive/pr-611 study model. With `shippedProb` it must reproduce the shipped `fitted-pair-trigram` draw for draw
// (verify.ts). `explain` breaks one probability into its Witten-Bell levels for the traces.
import { readFileSync } from "node:fs";

export interface AlignedSound { sound: string; syllable: number; slot: string; stress: string }
export interface Pair { letters: string; sounds: AlignedSound[] }
export interface Root { spelling: string; fold: number; pairs: Pair[] }
export const readAligned = (path: string): Root[] => readFileSync(path, "utf8").trim().split("\n").map((l) => JSON.parse(l));
export const keyOf = (p: Pair) => [p.letters, ...p.sounds.map((s) => s.sound)].join(" ");
export const lettersOf = (k: string) => k.split(" ")[0];
export const soundsOfKey = (k: string) => k.split(" ").slice(1);
export const widthOf = (k: string) => k.split(" ").length - 1;
export const EDGE = "", NONE = "\u0000";

/** A smoothing table: for each history, its followers' counts. */
export class Level {
  readonly map = new Map<string, { total: number; counts: Map<string, number> }>();
  add(h: string, w: string, n = 1) {
    let e = this.map.get(h);
    if (!e) this.map.set(h, e = { total: 0, counts: new Map() });
    e.total += n; e.counts.set(w, (e.counts.get(w) ?? 0) + n);
  }
  count(h: string, w: string) { return this.map.get(h)?.counts.get(w) ?? 0; }
  seen(h: string) { return this.map.has(h); }
  /** Witten-Bell: (c(h,w) + T(h)·lower) / (c(h) + T(h)); an unseen history passes `lower` through. */
  wb(h: string, w: string, lower: number) {
    const e = this.map.get(h);
    if (!e) return lower;
    return ((e.counts.get(w) ?? 0) + e.counts.size * lower) / (e.total + e.counts.size);
  }
  stats(h: string, w: string) { const e = this.map.get(h); return e ? { c: e.counts.get(w) ?? 0, total: e.total, types: e.counts.size } : undefined; }
}

/** The letters a history ends with: `^` before the root, then b's letters, after a's when b is short. */
export const lastLetters = (a: string, b: string, n: number) => {
  const tail = b === EDGE ? "^" : (a === EDGE ? "^" : a === NONE ? "" : lettersOf(a)) + lettersOf(b);
  return tail.slice(-n);
};
/** The letter just before b's letters: a's last letter, or `^` when b opens the root. */
export const letterBefore = (a: string) => a === EDGE ? "^" : lettersOf(a).slice(-1);

/** Counts of the pair chain over `roots`, every level the shipped trigram reads. Chains are [NONE, EDGE, ...pairs, EDGE]. */
export class Counts {
  readonly uni = new Map<string, number>(); N = 0;
  readonly one = new Level(); readonly two = new Level();
  readonly mid = new Level(); readonly l2 = new Level(); readonly l1 = new Level();
  /** Two pairs and a position tag (a variant's refinement above two pairs), when a tagger is given. */
  readonly twoTagged = new Level();
  readonly chains: string[][] = [];
  /**
   * `tagger`, when given, names each draw's position: one tag per drawn token, the end included, read from the
   * root's sounds (so a writer can compute it from the sounds it spells).
   */
  constructor(roots: Root[], tokens: (r: Root) => string[] = (r) => r.pairs.map(keyOf), tagger?: (r: Root) => string[]) {
    for (const r of roots) {
      const toks = [NONE, EDGE, ...tokens(r), EDGE];
      const tags = tagger?.(r);
      this.chains.push(toks);
      for (let i = 2; i < toks.length; i++) {
        const a = toks[i - 2], b = toks[i - 1], w = toks[i];
        if (tags && a !== NONE) this.twoTagged.add(a + "\t" + b + "\t" + tags[i - 2], w);
        this.uni.set(w, (this.uni.get(w) ?? 0) + 1); this.N++;
        this.one.add(b, w);
        if (a !== NONE) this.two.add(a + "\t" + b, w);
        if (b !== EDGE) this.mid.add(letterBefore(a) + "\t" + b, w);
        this.l2.add(lastLetters(a, b, 2), w); this.l1.add(lastLetters(a, b, 1), w);
      }
    }
  }
  pu = (w: string) => (this.uni.get(w) ?? 1) / this.N;
}

/** The chance of w after a, b; `tag` names the position when a variant reads it. */
export type Prob = (a: string, b: string, w: string, tag?: string) => number;
/** The shipped trigram: two pairs, then letter and pair, then pair, then last two letters, last letter, unigram. */
export const shippedProb = (c: Counts): Prob => {
  // Every level below two pairs depends on a only through its last letter, so it is cached on that.
  const cache = new Map<string, number>();
  const below = (a: string, b: string, w: string) => {
    const key = letterBefore(a) + "\t" + b + "\t" + w;
    let pm = cache.get(key);
    if (pm === undefined) {
      const floor = c.l2.wb(lastLetters(a, b, 2), w, c.l1.wb(lastLetters(a, b, 1), w, c.pu(w)));
      const p2 = c.one.wb(b, w, floor);
      pm = b === EDGE ? p2 : c.mid.wb(letterBefore(a) + "\t" + b, w, p2);
      cache.set(key, pm);
    }
    return pm;
  };
  return (a, b, w) => c.two.wb(a + "\t" + b, w, below(a, b, w));
};

export interface LevelTrace { level: string; key: string; seen: boolean; c: number; total: number; types: number; value: number }
/** Every level of the shipped probability for a → b → w, lowest first, with the value after each. */
export function explain(c: Counts, a: string, b: string, w: string): LevelTrace[] {
  const out: LevelTrace[] = [];
  let v = c.pu(w);
  out.push({ level: "unigram", key: "", seen: true, c: c.uni.get(w) ?? 0, total: c.N, types: 0, value: v });
  const step = (level: string, table: Level, key: string) => {
    const s = table.stats(key, w);
    v = table.wb(key, w, v);
    out.push({ level, key, seen: !!s, c: s?.c ?? 0, total: s?.total ?? 0, types: s?.types ?? 0, value: v });
  };
  step("last letter", c.l1, lastLetters(a, b, 1));
  step("last two letters", c.l2, lastLetters(a, b, 2));
  step("pair", c.one, b);
  if (b !== EDGE) step("letter and pair", c.mid, letterBefore(a) + "\t" + b);
  step("two pairs", c.two, a + "\t" + b);
  return out;
}
/** The highest level whose history the counts saw. */
export const topSeen = (t: LevelTrace[]) => [...t].reverse().find((x) => x.seen)!.level;

export interface Draw { i: number; a: string; b: string; w: string; options: string[]; weights: number[]; finish: number[]; roll: number }
export interface SamplerOptions {
  /** Pairs that may stand at sounds i.. (default: every pair whose sounds match). */
  options?: (sounds: string[], i: number, base: string[]) => string[];
}
/** A whole-root sampler: backward sums, then forward draws, one rand() per draw, as the shipped chain does. */
export function sampler(c: Counts, p: Prob, fallback: Record<string, string>, opt: SamplerOptions = {}) {
  const starting = new Map<string, string[]>();
  for (const k of c.uni.keys()) {
    if (k === EDGE) continue;
    const s = soundsOfKey(k).join(" ");
    (starting.get(s) ?? starting.set(s, []).get(s)!).push(k);
  }
  const cmp = (a: string, b: string) => (c.uni.get(b)! - c.uni.get(a)!) || (a < b ? -1 : a > b ? 1 : 0);
  for (const list of starting.values()) list.sort(cmp);
  return (sounds: string[], rand: () => number, tags?: readonly string[]): Draw[] => {
    const n = sounds.length;
    const pt = (a: string, b: string, w: string, i: number) => p(a, b, w, tags?.[i]);
    const single = (i: number) => {
      // A marked sound (a variant's end or stress mark) no pair spells takes its pairs under fewer marks.
      for (const s of unmark(sounds[i])) { const got = starting.get(s); if (got) return got; }
      const bare = unmark(sounds[i]).at(-1)!;
      const l = fallback[bare]; if (!l) throw new Error(`no spelling for ${sounds[i]}`);
      return [`${l} ${bare}`];
    };
    const opts = sounds.map((_, i) => {
      const base = [...single(i), ...(i + 1 < n ? starting.get(sounds[i] + " " + sounds[i + 1]) ?? [] : [])];
      return opt.options ? opt.options(sounds, i, base) : base;
    });
    const memo = new Map<string, number>();
    const finish = (i: number, a: string, b: string): number => {
      if (i === n) return pt(a, b, EDGE, n);
      const key = `${i}\n${a}\n${b}`;
      const got = memo.get(key); if (got !== undefined) return got;
      let sum = 0;
      for (const w of opts[i]) if (i + widthOf(w) <= n) sum += pt(a, b, w, i) * finish(i + widthOf(w), b, w);
      memo.set(key, sum); return sum;
    };
    const draws: Draw[] = []; let a = NONE, b = EDGE;
    for (let i = 0; i < n;) {
      const o = opts[i].filter((w) => i + widthOf(w) <= n);
      const fin = o.map((w) => finish(i + widthOf(w), b, w));
      const weights = o.map((w, k) => pt(a, b, w, i) * fin[k]);
      const total = weights.reduce((x, y) => x + y, 0);
      const roll = rand() * total; let k = 0;
      for (let bound = weights[0]; roll >= bound && k < o.length - 1;) bound += weights[++k];
      const w = o[k];
      draws.push({ i, a, b, w, options: o, weights: weights.map((x) => x / total), finish: fin, roll: roll / total });
      a = b; b = w; i += widthOf(w);
    }
    return draws;
  };
}
export type Sampler = ReturnType<typeof sampler>;
/**
 * A marked sound, then the same sound under other or fewer marks, for a sound no pair spells as marked: `k$` then
 * `k`; `ɪ+$`, `ɪ-$`, `ɪ+`, `ɪ-`, `ɪ`. A `$` marks a root's last sound, `+`/`-` a stressed/unstressed nucleus.
 */
export function unmark(sound: string): string[] {
  const final = sound.endsWith("$");
  const core = final ? sound.slice(0, -1) : sound;
  const stress = /[+\-]$/.test(core) ? core.slice(-1) : "";
  const bare = stress ? core.slice(0, -1) : core;
  const stresses = stress ? [stress, stress === "+" ? "-" : "+"] : [""];
  const out: string[] = [];
  for (const f of final ? ["$", ""] : [""]) for (const st of stresses) out.push(bare + st + f);
  if (!out.includes(bare)) out.push(bare);
  return out;
}
/** Letter groups of a drawn root: [letters, sound indices]. */
export const groupsOf = (draws: Draw[]): [string, number[]][] =>
  draws.map((d) => [lettersOf(d.w), Array.from({ length: widthOf(d.w) }, (_, k) => d.i + k)]);
export const spelled = (draws: Draw[]) => draws.map((d) => lettersOf(d.w)).join("");
