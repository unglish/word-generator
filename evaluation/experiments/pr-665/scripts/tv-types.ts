import { readFileSync } from "node:fs";
import { createGenerator, englishConfig, createSeededRng } from "../../../../src/index.ts";
const off = { ...englishConfig, syllableStructure: { ...englishConfig.syllableStructure, letterLengthTargets: undefined, letterLengthRelaxedAfter: undefined } };
const add = (m: Map<string, Map<string, number>>, k: string, s: string) => { const h = m.get(k) ?? m.set(k, new Map()).get(k)!; h.set(s, (h.get(s) ?? 0) + 1); };
const ref = new Map<string, Map<string, number>>(); let unmapped = 0;
for (const line of readFileSync("ref/mapped-roots.jsonl", "utf8").split("\n")) { if (!line) continue; const r = JSON.parse(line);
  const k = String(Math.min(r.phones.filter((p: any) => p.kind === "vowel").length, 4));
  for (const p of r.phones) if (!p.fit?.sound && p.fit?.status === "ambiguous") p.fit.sound = p.stress > 0 ? "ɜ" : "ɚ";
  if (r.phones.some((p: any) => !p.fit?.sound)) { unmapped++; continue; }
  for (const p of r.phones) add(ref, k, p.fit.sound); }
const gen: Record<string, Map<string, Map<string, number>>> = {}; const mix: Record<string, number> = {};
for (const [arm, cfg] of [["on", englishConfig], ["off", off]] as const) { const g = createGenerator(cfg as any); gen[arm] = new Map();
  for (const seed of [42, 11, 22]) { const rand = createSeededRng(seed); for (let i = 0; i < 100000; i++) { const w: any = g.generateWord({ rand, morphology: false }); const s = w.lexical?.syllables ?? w.syllables;
    const k = String(Math.min(s.length, 4)); if (arm === "on") mix[k] = (mix[k] ?? 0) + 1;
    for (const x of s) for (const p of [...x.onset, ...x.nucleus, ...x.coda]) add(gen[arm], k, p.sound); } } }
const norm = (h: Map<string, number>) => { const t = [...h.values()].reduce((a, b) => a + b, 0); return new Map([...h].map(([k, v]) => [k, v / t])); };
const tv = (a: Map<string, number>, b: Map<string, number>) => 50 * [...new Set([...a.keys(), ...b.keys()])].reduce((s, k) => s + Math.abs((a.get(k) ?? 0) - (b.get(k) ?? 0)), 0);
console.log("unmapped roots skipped", unmapped);
for (const k of ["1", "2", "3", "4"]) console.log(`syl ${k}: sound-mix distance to one-vote audited roots: on ${tv(norm(gen.on.get(k)!), norm(ref.get(k)!)).toFixed(2)}%  off ${tv(norm(gen.off.get(k)!), norm(ref.get(k)!)).toFixed(2)}%`);
// Pooled with the generator's syllable mix applied to the reference.
const pool = (m: Map<string, Map<string, number>>) => { const out = new Map<string, number>(); const tot = Object.values(mix).reduce((a, b) => a + b, 0); for (const [k, h] of m) { const n = norm(h); for (const [s, v] of n) out.set(s, (out.get(s) ?? 0) + v * mix[k] / tot); } return out; };
console.log(`pooled (generator syllable mix): on ${tv(pool(gen.on), pool(ref)).toFixed(2)}%  off ${tv(pool(gen.off), pool(ref)).toFixed(2)}%`);
