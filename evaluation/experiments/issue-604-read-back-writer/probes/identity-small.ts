// The digests the unchanged-writers test pins: REPO=<tree> bun identity-small.ts
// Per writer: 1,000 default-generator roots (seeds 0..999, morphology off) through writeRoot, and 100 traced words.
import { createHash } from "node:crypto";
const R = process.env.REPO!;
const { createGenerator, englishConfig } = await import(`${R}/src/index.ts`);
await import(`${R}/src/core/writers/builtin.ts`);
const { createWriterFromLanguage, writeRoot } = await import(`${R}/src/core/writers/registry.ts`);
const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
const doubling = { ...englishConfig.doubling! }; delete doubling.medialOnset;
const base = createGenerator(englishConfig);
for (const writer of ["legacy", "fitted-context-free", "fitted-pair-bigram", "fitted-pair-trigram"]) {
  const config = writer === "legacy" ? englishConfig : { ...englishConfig, writer, gapSpellings: [], doubling };
  const w = createWriterFromLanguage(config); const gen = createGenerator(config);
  const hash = createHash("sha256");
  for (let seed = 0; seed < 1000; seed++) {
    const syllables = base.generateWord({ seed, morphology: false }).lexical!.root;
    const { written, spelling } = writeRoot(w, { syllables, rand: createSeededRng(seed) });
    hash.update(`${written.clean}|${spelling.current().units.map((u: any) => u.selected).join(" ")}\n`);
  }
  for (let seed = 0; seed < 100; seed++) hash.update(`${JSON.stringify(gen.generateWord({ seed, trace: true }))}\n`);
  console.log(writer, hash.digest("hex"));
}
