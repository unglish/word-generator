// Scratch pair n-gram spellers (#604 W4), string-keyed and recursive: an independent reference for the shipped
// pair chain, and the base for scratch variants. Not shipped.
// order 2 or 3; the root edge opens a root once, so a root's first pair has no two-pair history.
// key(pair) may add a tag to a pair (the stress variant); letters and width come from the pair itself.
import { readFileSync } from "node:fs";
export interface Sound { sound: string; stress?: string; slot?: string }
export interface AlignedRootLite { spelling: string; fold: number; pairs: { letters: string; sounds: Sound[] }[] }
export const readAligned = (path: string): AlignedRootLite[] => readFileSync(path, "utf8").trim().split("\n").map((l) => JSON.parse(l));
type Rand = () => number;
export interface Stats { transitions: number; level3: number; level2: number; level1: number; fallback: number }
export const newStats = (): Stats => ({ transitions: 0, level3: 0, level2: 0, level1: 0, fallback: 0 });
/** A pair's key: letters and sounds; `tag` adds a label per sound (e.g. vowel stress). */
export type Tag = (s: Sound) => string;
const plain: Tag = () => "";
export function buildNgram(roots: AlignedRootLite[], order: 2 | 3, fallback: Record<string, string>, tag: Tag = plain) {
  const EDGE = "", NONE = "\u0000";
  const soundKey = (s: Sound) => s.sound + tag(s);
  const keyOf = (p: AlignedRootLite["pairs"][number]) => [p.letters, ...p.sounds.map(soundKey)].join(" ");
  const uni = new Map<string, number>(); let N = 0;
  const ctx = new Map<string, { total: number; counts: Map<string, number> }>();
  const add = (h: string, w: string) => { let e = ctx.get(h); if (!e) ctx.set(h, e = { total: 0, counts: new Map() }); e.total++; e.counts.set(w, (e.counts.get(w) ?? 0) + 1); };
  for (const r of roots) {
    const toks = [NONE, EDGE, ...r.pairs.map(keyOf), EDGE];
    for (let i = 2; i < toks.length; i++) {
      uni.set(toks[i], (uni.get(toks[i]) ?? 0) + 1); N++;
      add(toks[i - 1], toks[i]);
      if (order === 3 && toks[i - 2] !== NONE) add(toks[i - 2] + "\t" + toks[i - 1], toks[i]);
    }
  }
  const starting = new Map<string, string[]>();
  for (const k of uni.keys()) { if (k === EDGE) continue; const s = k.split(" ").slice(1).join(" "); (starting.get(s) ?? starting.set(s, []).get(s)!).push(k); }
  const cmp = (a: string, b: string) => (uni.get(b)! - uni.get(a)!) || (a < b ? -1 : a > b ? 1 : 0);
  for (const list of starting.values()) list.sort(cmp);
  const fb = new Set<string>();
  const pu = (w: string) => (uni.get(w) ?? 1) / N;
  const wb = (h: string, w: string, lower: number) => { const e = ctx.get(h); if (!e) return lower; return ((e.counts.get(w) ?? 0) + e.counts.size * lower) / (e.total + e.counts.size); };
  const p2 = (b: string, w: string) => wb(b, w, pu(w));
  const p = order === 2 ? (_a: string, b: string, w: string) => p2(b, w) : (a: string, b: string, w: string) => wb(a + "\t" + b, w, p2(b, w));
  const level = (a: string, b: string, w: string) => order === 3 && ctx.get(a + "\t" + b)?.counts.get(w) ? 3 : ctx.get(b)?.counts.get(w) ? 2 : 1;
  const width = (k: string) => k.split(" ").length - 1;
  const letters = (k: string) => k.split(" ")[0];
  const spell = (sounds: Sound[], rand: Rand, stats?: Stats): string[] => {
    const n = sounds.length;
    const keys = sounds.map(soundKey);
    const single = (i: number) => {
      const got = starting.get(keys[i]); if (got) return got;
      const l = fallback[sounds[i].sound] ?? fallback[keys[i]]; if (!l) throw new Error(`no spelling for ${keys[i]}`);
      const k = `${l} ${keys[i]}`; fb.add(k); return [k];
    };
    const opts = sounds.map((_, i) => [...single(i), ...(i + 1 < n ? starting.get(keys[i] + " " + keys[i + 1]) ?? [] : [])]);
    const memo = new Map<string, number>();
    const finish = (i: number, a: string, b: string): number => {
      if (i === n) return p(a, b, EDGE);
      const key = `${i}\n${order === 3 ? a : ""}\n${b}`;
      const got = memo.get(key); if (got !== undefined) return got;
      let sum = 0; for (const w of opts[i]) sum += p(a, b, w) * finish(i + width(w), b, w);
      memo.set(key, sum); return sum;
    };
    const out: string[] = []; let a = NONE, b = EDGE;
    const count = (w: string) => { if (!stats) return; stats.transitions++; const l = level(a, b, w); if (l === 3) stats.level3++; else if (l === 2) stats.level2++; else stats.level1++; if (fb.has(w)) stats.fallback++; };
    for (let i = 0; i < n;) {
      const o = opts[i];
      const weights = o.map((w) => p(a, b, w) * finish(i + width(w), b, w));
      const total = weights.reduce((x, y) => x + y, 0);
      const roll = rand() * total; let c = 0;
      for (let bound = weights[0]; roll >= bound && c < o.length - 1;) bound += weights[++c];
      const w = o[c]; count(w);
      out.push(letters(w)); if (width(w) === 2) out.push("");
      a = b; b = w; i += width(w);
    }
    count(EDGE);
    return out;
  };
  return Object.assign(spell, { p, EDGE, NONE });
}
