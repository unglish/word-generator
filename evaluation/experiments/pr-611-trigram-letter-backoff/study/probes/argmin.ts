// The spelling minOdd finds for a few roots (D1), to see what "avoidable" means.
import { aligned, fallback, fitted, readSpellings, rootOf, shipped, spellTraced, pairsFromTrace } from "./common.ts";
import { Counts, EDGE } from "./model.ts";
import { d1 } from "./attribute.ts";
const det = d1(await readSpellings()); const c = new Counts(fitted(aligned));
const starting = new Map<string, string[]>(); for (const k of c.uni.keys()) { if (k === EDGE) continue; const s = k.split(" ").slice(1).join(" "); (starting.get(s) ?? starting.set(s, []).get(s)!).push(k); }
for (const seed of process.argv.slice(2).map(Number)) {
  const pairs = pairsFromTrace(spellTraced(shipped.trigram, rootOf(seed), seed).selections); const sounds = pairs.flatMap((p) => p.sounds); const n = sounds.length;
  const at: Map<string, [number, string]>[] = Array.from({ length: n + 1 }, () => new Map()); at[0].set("^", [0, ""]);
  for (let i = 0; i < n; i++) {
    const opts = [...(starting.get(sounds[i]) ?? [`${fallback[sounds[i]]} ${sounds[i]}`]).map((k) => [k, 1] as const), ...(i + 1 < n ? (starting.get(sounds[i] + " " + sounds[i + 1]) ?? []).map((k) => [k, 2] as const) : [])];
    for (const [state, [cost, sp]] of at[i]) for (const [key, w] of opts) {
      let s = state, co = cost; const l = key.split(" ")[0];
      for (const ch of l) { s += ch; if (s.length >= 3 && det.odd(s.slice(-3))) co++; s = s.slice(-2); }
      const prev = at[i + w].get(s); if (!prev || prev[0] > co || (prev[0] === co && (c.uni.get(key) ?? 0) > 0 && sp.length + l.length < prev[1].length)) at[i + w].set(s, [co, sp + "·" + l]);
    }
  }
  const best = [...at[n]].map(([s, [co, sp]]) => [co + (det.odd((s + "$").slice(-3)) ? 1 : 0), sp] as const).sort((a, b) => a[0] - b[0]).slice(0, 3);
  console.log(seed, pairs.map((p) => p.letters).join(""), sounds.join(" "), "→", best.map(([co, sp]) => `${sp} (${co})`).join("  "));
}
