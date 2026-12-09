// Digest of the pair bigram writer's output: REPO=$PWD bun bigram-identity.ts OUT.json
// 20,000 default-generator roots (seeds 0..19999, morphology off) spelled through writeRoot with a trace
// (letters, units, every traced weight and roll), and 5,000 traced words from the bigram config.
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
const R = process.env.REPO!;
const { createGenerator, englishConfig } = await import(`${R}/src/index.ts`);
await import(`${R}/src/core/writers/builtin.ts`);
const { createWriterFromLanguage, writeRoot } = await import(`${R}/src/core/writers/registry.ts`);
const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
const { createTraceCollector } = await import(`${R}/src/core/trace.ts`).catch(() => ({} as any));
const doubling = { ...englishConfig.doubling! }; delete doubling.medialOnset;
const config = { ...englishConfig, writer: "fitted-pair-bigram", gapSpellings: [], doubling };
const writer = createWriterFromLanguage(config);
const base = createGenerator(englishConfig);
const roots = createHash("sha256"), words = createHash("sha256");
for (let seed = 0; seed < 20000; seed++) {
  const root = base.generateWord({ seed, morphology: false }).lexical!.root;
  const out = writeRoot(writer, { syllables: root, rand: createSeededRng(seed) });
  roots.update(JSON.stringify([out.written, out.spelling.current().units.map((u: any) => u.selected)]) + "\n");
}
const gen = createGenerator(config);
for (let seed = 0; seed < 5000; seed++) {
  const w = gen.generateWord({ seed, trace: true });
  words.update(JSON.stringify([w.written, w.pronunciation, w.trace?.graphemeSelections]) + "\n");
}
const result = { roots: roots.digest("hex"), tracedWords: words.digest("hex") };
writeFileSync(process.argv[2], JSON.stringify(result) + "\n");
console.log(result);
