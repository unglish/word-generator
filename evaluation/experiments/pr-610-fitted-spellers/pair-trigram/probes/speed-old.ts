// The bigram before the refactor (HEAD's fitted-pair-bigram.ts, copied beside it) against the chain at order 2, and counts of lattice work.
import { adapters, bigramConfig, rootOf, spell, writers } from "./common.ts";
const R = process.env.REPO!;
const { createFittedPairBigramWriter: old } = await import(`${R}/src/core/writers/zz-old-bigram.ts`);
const oldWriter = old(adapters.fittedPairBigramConfigFromLanguage(bigramConfig));
const roots = Array.from({ length: 5000 }, (_, i) => rootOf(604_000 + 25 * i));
const t: Record<string, number[]> = { old: [], chain: [], trigram: [] };
const ws: Record<string, any> = { old: oldWriter, chain: writers.bigram, trigram: writers.trigram };
for (let rep = 0; rep < 7; rep++) for (const n of Object.keys(ws)) { const s = performance.now(); roots.forEach((r, i) => spell(ws[n], r, i)); t[n].push((performance.now() - s) / 5); }
console.log(Object.fromEntries(Object.entries(t).map(([k, v]) => [k, [...v].sort((a, b) => a - b)[3].toFixed(1) + " µs"])));
