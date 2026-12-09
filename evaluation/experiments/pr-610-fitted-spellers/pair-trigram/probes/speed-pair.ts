// Two writers only, alternating: REPO=$PWD bun speed-pair.ts A B, where each is old | bigram | trigram.
const R = process.env.REPO!;
const { createGenerator, englishConfig } = await import(`${R}/src/index.ts`);
const { writeRoot } = await import(`${R}/src/core/writers/registry.ts`);
const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
const adapters = await import(`${R}/src/core/writers/language-adapters.ts`);
const make: Record<string, () => Promise<any>> = {
  old: async () => (await import(`${R}/src/core/writers/${process.env.OLD ?? "zz-old-bigram.ts"}`)).createFittedPairBigramWriter(adapters.fittedPairBigramConfigFromLanguage(englishConfig)),
  bigram: async () => (await import(`${R}/src/core/writers/fitted-pair-bigram.ts`)).createFittedPairBigramWriter(adapters.fittedPairBigramConfigFromLanguage(englishConfig)),
  trigram: async () => (await import(`${R}/src/core/writers/fitted-pair-trigram.ts`)).createFittedPairTrigramWriter(adapters.fittedPairTrigramConfigFromLanguage(englishConfig)),
};
const names = process.argv.slice(2);
const ws = await Promise.all(names.map((n) => make[n]()));
const base = createGenerator(englishConfig);
const roots = Array.from({ length: 5000 }, (_, i) => base.generateWord({ seed: 604_000 + 25 * i, morphology: false }).lexical!.root);
const t = names.map(() => [] as number[]);
for (let rep = 0; rep < 7; rep++) ws.forEach((w, j) => { const s = performance.now(); roots.forEach((r, i) => writeRoot(w, { syllables: r, rand: createSeededRng(i) })); t[j].push((performance.now() - s) / 5); });
console.log(names.map((n, j) => `${n} ${[...t[j]].sort((a, b) => a - b)[3].toFixed(1)} µs`).join(", "));
