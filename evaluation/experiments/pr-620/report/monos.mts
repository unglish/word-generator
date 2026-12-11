// #591's calibration of the short-monosyllable guard, rerun for one config:
// 100,000 unforced draws per lexicon-bare development seed, monosyllable spelling lengths.
//   REPO=<checkout> CONFIG=<export in src/config/english.ts> node --import tsx monos.mts
import { readFileSync } from "node:fs";
const R = process.env.REPO!, NAME = process.env.CONFIG ?? "englishConfig";
const english = await import(`${R}/src/config/english.ts`);
const { createGenerator, createSeededRng } = await import(`${R}/src/index.ts`);
const protocol = JSON.parse(readFileSync(`${R}/evaluation/quality/protocol.json`, "utf8"));
const seeds: number[] = protocol.profiles.find((p: any) => p.id === "lexicon-bare").seeds.development;
const g = createGenerator(english[NAME]);
const bins = { two: (n: number) => n === 2, three: (n: number) => n === 3, atMostThree: (n: number) => n <= 3 };
const pooled = { n: 0, two: 0, three: 0, atMostThree: 0 }, test = { n: 0, two: 0, three: 0, atMostThree: 0 };
const perSeed: any[] = [];
for (const seed of seeds) {
  const rand = createSeededRng(seed);
  const s = { seed, n: 0, two: 0, three: 0, atMostThree: 0 };
  for (let draw = 0; draw < 100_000; draw++) {
    const w = g.generateWord({ morphology: false, rand });
    if (w.syllables.length !== 1) continue;
    const len = w.written.clean.length;
    s.n++; pooled.n++; if (draw < protocol.wordsPerReplicate) test.n++;
    for (const [k, f] of Object.entries(bins)) if (f(len)) { (s as any)[k]++; (pooled as any)[k]++; if (draw < protocol.wordsPerReplicate) (test as any)[k]++; }
  }
  perSeed.push(s);
}
const pct = (x: number, n: number) => (100 * x / n).toFixed(3);
console.log(JSON.stringify({ config: NAME, wordsPerReplicate: protocol.wordsPerReplicate, pooled, test, perSeed }));
for (const k of Object.keys(bins)) {
  const share = (pooled as any)[k] / pooled.n;
  const rounded = Math.round(share * 10_000) / 10_000;
  const se = Math.sqrt(rounded * (1 - rounded) / 10_000);
  console.log(k, `pooled ${(pooled as any)[k]}/${pooled.n} = ${pct((pooled as any)[k], pooled.n)}%`, `rounded ${rounded}`, `floor ${(100 * (rounded - 3 * se)).toFixed(3)}%`,
    `test ${(test as any)[k]}/${test.n} = ${pct((test as any)[k], test.n)}%`, `per-seed ${perSeed.map((s) => pct(s[k], s.n)).join(", ")}`);
}
