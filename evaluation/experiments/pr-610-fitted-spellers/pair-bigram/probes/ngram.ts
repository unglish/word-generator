// Scratch pair n-gram spellers for the variant check (#604 W4). Not shipped.
// order 2 or 3, mode "whole" (backward sums, then forward draws) or "ltr" (left to right, local weights, no look-ahead).
import { readFileSync } from "node:fs";
export interface AlignedRootLite { spelling: string; fold: number; pairs: { letters: string; sounds: { sound: string }[] }[] }
export const readAligned = (path: string): AlignedRootLite[] => readFileSync(path, "utf8").trim().split("\n").map((l) => JSON.parse(l));
const keyOf = (p: AlignedRootLite["pairs"][number]) => [p.letters, ...p.sounds.map((s) => s.sound)].join(" ");
type Rand = () => number;
export interface Stats { transitions: number; backoff: number; fallback: number }
export function buildNgram(roots: AlignedRootLite[], order: 2 | 3, fallback: Record<string, string>) {
  const EDGE = "";
  const uni = new Map<string, number>(); let N = 0;
  const ctx = new Map<string, { total: number; counts: Map<string, number> }>(); // key: history joined by \t
  const add = (h: string, w: string) => { let e = ctx.get(h); if (!e) ctx.set(h, e = { total: 0, counts: new Map() }); e.total++; e.counts.set(w, (e.counts.get(w) ?? 0) + 1); };
  for (const r of roots) {
    const toks = [EDGE, EDGE, ...r.pairs.map(keyOf), EDGE];
    for (let i = 2; i < toks.length; i++) {
      uni.set(toks[i], (uni.get(toks[i]) ?? 0) + 1); N++;
      add(toks[i - 1], toks[i]);
      if (order === 3) add(toks[i - 2] + "\t" + toks[i - 1], toks[i]);
    }
  }
  const starting = new Map<string, string[]>();
  for (const k of uni.keys()) { if (k === EDGE) continue; const s = k.split(" ").slice(1).join(" "); (starting.get(s) ?? starting.set(s, []).get(s)!).push(k); }
  // keep the same order as the shipped table: most frequent first, ties by key
  const cmp = (a: string, b: string) => (uni.get(b)! - uni.get(a)!) || (a < b ? -1 : a > b ? 1 : 0);
  for (const list of starting.values()) list.sort(cmp);
  const pu = (w: string) => (uni.get(w) ?? 1) / N;
  for (const [s, l] of Object.entries(fallback)) if (!starting.has(s)) starting.set(s, [`${l} ${s}`]);
  const wb = (h: string, w: string, lower: number) => { const e = ctx.get(h); if (!e) return lower; return ((e.counts.get(w) ?? 0) + e.counts.size * lower) / (e.total + e.counts.size); };
  const p2 = (b: string, w: string) => wb(b, w, pu(w));
  const p = order === 2 ? (_a: string, b: string, w: string) => p2(b, w) : (a: string, b: string, w: string) => wb(a + "\t" + b, w, p2(b, w));
  const seen = (a: string, b: string, w: string) => order === 2 ? !!ctx.get(b)?.counts.get(w) : !!ctx.get(a + "\t" + b)?.counts.get(w);
  const width = (k: string) => k.split(" ").length - 1;
  const letters = (k: string) => k.split(" ")[0];
  return (sounds: string[], rand: Rand, mode: "whole" | "ltr", stats?: Stats): string[] => {
    const n = sounds.length;
    const opts = sounds.map((s, i) => [...(starting.get(s) ?? []), ...(i + 1 < n ? starting.get(s + " " + sounds[i + 1]) ?? [] : [])]);
    const memo = new Map<string, number>();
    const finish = (i: number, a: string, b: string): number => {
      if (i === n) return p(a, b, EDGE);
      const key = `${i}\n${order === 3 ? a : ""}\n${b}`;
      const got = memo.get(key); if (got !== undefined) return got;
      let sum = 0; for (const w of opts[i]) sum += p(a, b, w) * finish(i + width(w), b, w);
      memo.set(key, sum); return sum;
    };
    const out: string[] = []; let a = EDGE, b = EDGE;
    for (let i = 0; i < n;) {
      const o = opts[i];
      const weights = o.map((w) => p(a, b, w) * (mode === "whole" ? finish(i + width(w), b, w) : 1));
      const total = weights.reduce((x, y) => x + y, 0);
      const roll = rand() * total; let c = 0;
      for (let bound = weights[0]; roll >= bound && c < o.length - 1;) bound += weights[++c];
      const w = o[c];
      if (stats) { stats.transitions++; if (!seen(a, b, w)) stats.backoff++; if (!uni.has(w)) stats.fallback++; }
      out.push(letters(w)); if (width(w) === 2) out.push("");
      a = b; b = w; i += width(w);
    }
    if (stats) { stats.transitions++; if (!seen(a, b, EDGE)) stats.backoff++; }
    return out;
  };
}
