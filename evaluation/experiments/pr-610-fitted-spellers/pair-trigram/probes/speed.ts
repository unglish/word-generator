// Microseconds per root (the 5,000 fixed roots, seeds 604000 + 25i) and per word (2,000 words), alternating runs, median of 5.
//   REPO=$PWD bun speed.ts
import { configFor, createGenerator, englishConfig, rootOf, spell, writers } from "./common.ts";
const roots = Array.from({ length: 5000 }, (_, i) => rootOf(604_000 + 25 * i));
const names = ["legacy", "control", "bigram", "trigram"];
const gens: Record<string, any> = { legacy: createGenerator(englishConfig), control: createGenerator(configFor("fitted-context-free")), bigram: createGenerator(configFor("fitted-pair-bigram")), trigram: createGenerator(configFor("fitted-pair-trigram")) };
const w: Record<string, number[]> = {}, g: Record<string, number[]> = {};
for (const n of names) { w[n] = []; g[n] = []; roots.forEach((r, i) => spell(writers[n], r, i)); }
for (let rep = 0; rep < 5; rep++) for (const n of names) {
  let t = performance.now(); roots.forEach((r, i) => spell(writers[n], r, i)); w[n].push((performance.now() - t) / roots.length * 1000);
  t = performance.now(); for (let s = 0; s < 2000; s++) gens[n].generateWord({ seed: 900_000 + s }); g[n].push((performance.now() - t) / 2000 * 1000);
}
const med = (xs: number[]) => Number([...xs].sort((a, b) => a - b)[2].toFixed(1));
console.log(JSON.stringify({ unit: "microseconds, median of 5 alternating runs", writerPerRoot: Object.fromEntries(names.map((n) => [n, med(w[n])])), generatorPerWord: Object.fromEntries(names.map((n) => [n, med(g[n])])) }));
