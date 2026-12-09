// Digests of every writer the change must leave alone. REPO=<checkout> bun identity.ts OUT.json
// For each writer: the 5,000 fixed roots (seeds 604000 + 25i) and 20,000 roots (seeds 0..19999) from the default
// generator, morphology off, spelled through writeRoot with a trace (written forms, units, every traced weight and
// roll); and 5,000 traced words from that writer's config. Also 5,000 traced words from the default generator.
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
const R = process.env.REPO!;
const { createGenerator, englishConfig } = await import(`${R}/src/index.ts`);
await import(`${R}/src/core/writers/builtin.ts`);
const { createWriterFromLanguage, writeRoot } = await import(`${R}/src/core/writers/registry.ts`);
const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
const { TraceCollector } = await import(`${R}/src/core/trace.ts`);
const doubling = { ...englishConfig.doubling! }; delete (doubling as any).medialOnset;
const configFor = (writer: string) => ({ ...englishConfig, writer, gapSpellings: [], doubling });
const base = createGenerator(englishConfig);
const rootOf = (seed: number) => base.generateWord({ seed, morphology: false }).lexical!.root;
const fixed = Array.from({ length: 5000 }, (_, i) => 604_000 + 25 * i);
const wide = Array.from({ length: 20000 }, (_, i) => i);
const digestRoots = (writer: any, seeds: number[]) => {
  const h = createHash("sha256");
  for (const seed of seeds) {
    const trace = new TraceCollector();
    const out = writeRoot(writer, { syllables: rootOf(seed), rand: createSeededRng(seed), trace });
    h.update(JSON.stringify([out.written, out.spelling.current().units.map((u: any) => u.selected), trace.graphemeSelections]) + "\n");
  }
  return h.digest("hex");
};
const digestWords = (config: any) => {
  const gen = createGenerator(config); const h = createHash("sha256");
  for (let seed = 0; seed < 5000; seed++) {
    const w = gen.generateWord({ seed, trace: true });
    h.update(JSON.stringify([w.written, w.pronunciation, w.trace?.graphemeSelections]) + "\n");
  }
  return h.digest("hex");
};
const result: Record<string, any> = {};
for (const id of ["fitted-pair-bigram", "fitted-context-free", "legacy", "fitted-pair-trigram"]) {
  const config = id === "legacy" ? englishConfig : configFor(id);
  const writer = createWriterFromLanguage(config);
  result[id] = { fixedRoots: digestRoots(writer, fixed), roots20000: digestRoots(writer, wide), tracedWords: digestWords(config) };
}
result.defaultGenerator = { tracedWords: digestWords(englishConfig) };
writeFileSync(process.argv[2], JSON.stringify(result, null, 1) + "\n");
console.log(JSON.stringify(result));
