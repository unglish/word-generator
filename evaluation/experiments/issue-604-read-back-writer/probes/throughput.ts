// µs per root: chain alone, read-back writer, and the time split between drawing and reading back.
const R = process.env.REPO!;
const { createGenerator, englishConfig } = await import(`${R}/src/index.ts`);
const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
await import(`${R}/src/core/writers/builtin.ts`);
const { createWriterFromLanguage, writeRoot } = await import(`${R}/src/core/writers/registry.ts`);
const adapters = await import(`${R}/src/core/writers/language-adapters.ts`);
const { createReadBackReader, stressKeyedSounds } = await import(`${R}/src/core/writers/read-back.ts`);
const doubling = { ...englishConfig.doubling! }; delete doubling.medialOnset;
const configFor = (writer: string) => ({ ...englishConfig, writer, gapSpellings: [], doubling });
const base = createGenerator(englishConfig);
const N = 3000;
const roots = Array.from({ length: N }, (_, i) => base.generateWord({ seed: 604000 + i, morphology: false }).lexical!.root);
const time = (f: () => void) => { const t = performance.now(); f(); return (performance.now() - t) * 1000 / N; };
const out: Record<string, number> = {};
for (const id of ["legacy", "fitted-pair-bigram", "fitted-pair-trigram", "fitted-pair-bigram-read-back", "fitted-pair-trigram-read-back"]) {
  const w = createWriterFromLanguage(configFor(id));
  time(() => { for (let i = 0; i < 300; i++) writeRoot(w, { syllables: roots[i], rand: createSeededRng(i) }); });
  out[`${id} µs/root`] = time(() => { for (let i = 0; i < N; i++) writeRoot(w, { syllables: roots[i], rand: createSeededRng(i) }); });
}
const cfg = adapters.fittedPairTrigramReadBackConfigFromLanguage(englishConfig);
const reader = createReadBackReader(cfg.readBack.pairs, cfg.readBack.histories, cfg.readBackFallback);
const chain = createWriterFromLanguage(configFor("fitted-pair-trigram"));
const words = roots.map((r, i) => writeRoot(chain, { syllables: r, rand: createSeededRng(i) }).written.clean);
const keyed = roots.map(stressKeyedSounds);
out["one read-back µs"] = time(() => { for (let i = 0; i < N; i++) reader.read(words[i], keyed[i]); });
const t0 = performance.now(); createReadBackReader(cfg.readBack.pairs, cfg.readBack.histories, cfg.readBackFallback); out["reader build ms"] = performance.now() - t0;
const t1 = performance.now(); createWriterFromLanguage(configFor("fitted-pair-trigram-read-back")); out["writer build ms"] = performance.now() - t1;
console.log(JSON.stringify(out, null, 1));
