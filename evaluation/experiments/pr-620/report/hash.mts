// Hash output and full traces (with grapheme weights) over 4,000 seeds for one exported English config.
//   REPO=<checkout> CONFIG=<export name in src/config/english.ts> node --import tsx hash.ts
import { createHash } from "node:crypto";
const R = process.env.REPO!, NAME = process.env.CONFIG ?? "englishConfig";
const english = await import(`${R}/src/config/english.ts`);
const { createGenerator } = await import(`${R}/src/index.ts`);
const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
const config = english[NAME];
if (!config) throw new Error(`no ${NAME}`);
const g = createGenerator(config);
const out = createHash("sha256"), traced = createHash("sha256"), weights = createHash("sha256"), morph = createHash("sha256"), batch = createHash("sha256");
let n = 0;
for (let seed = 0; seed < 4000; seed++) {
  const w = g.generateWord({ seed });
  out.update(`${seed}\t${w.written.clean}\t${w.written.hyphenated}\t${w.pronunciation}\n`);
  const t = g.generateWord({ seed, trace: true });
  traced.update(JSON.stringify(t) + "\n");
  weights.update(JSON.stringify(t.trace?.graphemeSelections ?? null) + "\n");
  const m = g.generateWord({ seed, morphology: false, trace: true });
  morph.update(JSON.stringify(m) + "\n");
  n++;
}
const rand = createSeededRng(604);
for (let i = 0; i < 2000; i++) batch.update(JSON.stringify(g.generateWord({ rand, trace: true })) + "\n");
console.log(JSON.stringify({ config: NAME, seeds: n, output: out.digest("hex"), traced: traced.digest("hex"), weights: weights.digest("hex"), morphology: morph.digest("hex"), batch: batch.digest("hex") }, null, 1));
