// How many of the 5,000 fixed roots (seeds 604000 + 25*i) the v1 and v2 tables spell differently.
import { readFileSync } from "node:fs";
const R = process.env.REPO!;
const { createGenerator, englishConfig } = await import(`${R}/src/index.ts`);
await import(`${R}/src/core/writers/builtin.ts`);
const { createWriterFromLanguage, writeRoot } = await import(`${R}/src/core/writers/registry.ts`);
const { createFittedContextFreeWriter } = await import(`${R}/src/core/writers/fitted-context-free.ts`);
const { fittedContextFreeConfigFromLanguage } = await import(`${R}/src/core/writers/language-adapters.ts`);
const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
const doubling = { ...englishConfig.doubling! }; delete doubling.medialOnset;
const cfg = { ...englishConfig, writer: "fitted-context-free", gapSpellings: [], doubling };
const v2 = createWriterFromLanguage(cfg);
const v1 = createFittedContextFreeWriter({ table: JSON.parse(readFileSync(process.argv[2], "utf8")), fallback: fittedContextFreeConfigFromLanguage(cfg).fallback });
const base = createGenerator(englishConfig);
let changed = 0; let lenDiff = 0;
for (let i = 0; i < 5000; i++) {
  const seed = 604_000 + 25 * i; const root = base.generateWord({ seed, morphology: false }).lexical!.root;
  const s = (w: any) => writeRoot(w, { syllables: root.map((x: any) => ({ ...x, onset: [...x.onset], nucleus: [...x.nucleus], coda: [...x.coda] })), rand: createSeededRng(seed) }).written.clean;
  const a = s(v1), b = s(v2); if (a !== b) changed++; lenDiff += b.length - a.length;
}
console.log({ roots: 5000, changed, meanLengthChange: lenDiff / 5000 });
