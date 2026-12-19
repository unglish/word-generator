import { readFileSync } from "node:fs";
import { createGenerator, englishConfig, createSeededRng } from "../../../../src/index.ts";
const off = { ...englishConfig, syllableStructure: { ...englishConfig.syllableStructure, letterLengthTargets: undefined, letterLengthRelaxedAfter: undefined } };
const E = "i:";
const ref: Record<string, number[]> = {};
for (const line of readFileSync("ref/mapped-roots.jsonl", "utf8").split("\n")) { if (!line) continue; const r = JSON.parse(line);
  const v = r.phones.filter((p: any) => p.kind === "vowel"); const k = String(Math.min(v.length, 4));
  const last = r.phones.at(-1); const fin = last.kind === "vowel" && last.fit?.sound === E ? 1 : 0;
  const any = v.filter((p: any) => p.fit?.sound === E).length;
  (ref[k] ??= [0, 0, 0]); ref[k][0]++; ref[k][1] += fin; ref[k][2] += any; }
console.log("syl | words | final ee % (dict/on/off) | ee per word (dict/on/off)");
const g: any = {};
for (const [arm, cfg] of [["on", englishConfig], ["off", off]] as const) { const gen = createGenerator(cfg as any); const rand = createSeededRng(42);
  for (let i = 0; i < 100000; i++) { const w: any = gen.generateWord({ rand, morphology: false }); const s = w.lexical?.syllables ?? w.syllables; const k = String(Math.min(s.length, 4));
    const last = s.at(-1); const fin = last.coda.length === 0 && last.nucleus.some((p: any) => p.sound === E) ? 1 : 0;
    const any = s.reduce((a: number, x: any) => a + x.nucleus.filter((p: any) => p.sound === E).length, 0);
    ((g[arm] ??= {})[k] ??= [0, 0, 0]); g[arm][k][0]++; g[arm][k][1] += fin; g[arm][k][2] += any; } }
for (const k of ["1", "2", "3", "4"]) { const p = (a: number[], i: number) => (i === 1 ? (100 * a[1] / a[0]).toFixed(1) : (a[2] / a[0]).toFixed(3));
  console.log(k, "|", g.on[k][0], "|", p(ref[k], 1), p(g.on[k], 1), p(g.off[k], 1), "|", p(ref[k], 2), p(g.on[k], 2), p(g.off[k], 2)); }
