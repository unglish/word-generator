// Digests of the existing writers' output: REPO=<tree> bun identity.ts OUT.json
// For legacy, the context-free control, the pair bigram and the pair trigram: 20,000 default-generator roots
// (seeds 0..19999, morphology off) spelled through writeRoot (letters and units), and 5,000 whole traced words
// (seeds 0..4999, morphology on) from that writer's config, every field of the word and its trace.
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
const R = process.env.REPO!;
const { createGenerator, englishConfig } = await import(`${R}/src/index.ts`);
await import(`${R}/src/core/writers/builtin.ts`);
const { createWriterFromLanguage, writeRoot } = await import(`${R}/src/core/writers/registry.ts`);
const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
const doubling = { ...englishConfig.doubling! }; delete doubling.medialOnset;
const configs: Record<string, any> = {
  legacy: englishConfig,
  "fitted-context-free": { ...englishConfig, writer: "fitted-context-free", gapSpellings: [], doubling },
  "fitted-pair-bigram": { ...englishConfig, writer: "fitted-pair-bigram", gapSpellings: [], doubling },
  "fitted-pair-trigram": { ...englishConfig, writer: "fitted-pair-trigram", gapSpellings: [], doubling },
};
const base = createGenerator(englishConfig);
const rootsOf = Array.from({ length: 20000 }, (_, seed) => base.generateWord({ seed, morphology: false }).lexical!.root);
const result: Record<string, any> = {};
for (const [name, config] of Object.entries(configs)) {
  const writer = createWriterFromLanguage(config);
  const roots = createHash("sha256"), words = createHash("sha256");
  for (let seed = 0; seed < 20000; seed++) {
    const out = writeRoot(writer, { syllables: structuredClone(rootsOf[seed]), rand: createSeededRng(seed) });
    roots.update(JSON.stringify([out.written, out.spelling.current().units.map((u: any) => u.selected)]) + "\n");
  }
  const gen = createGenerator(config);
  for (let seed = 0; seed < 5000; seed++) words.update(JSON.stringify(gen.generateWord({ seed, trace: true })) + "\n");
  result[name] = { roots: roots.digest("hex"), tracedWords: words.digest("hex") };
  console.error(name, result[name]);
}
writeFileSync(process.argv[2], JSON.stringify(result, null, 1) + "\n");
