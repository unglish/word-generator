// Microseconds per root (the 5,000 fixed roots, seeds 604000 + 25i, spelled through writeRoot without a trace) and
// per word (2,000 words, seeds 900000..901999), base against branch, alternating runs, median of 5.
//   BASE=<base checkout> REPO=<branch checkout> bun speed.ts
const load = async (R: string) => {
  const { createGenerator, englishConfig } = await import(`${R}/src/index.ts`);
  await import(`${R}/src/core/writers/builtin.ts`);
  const { createWriterFromLanguage, writeRoot } = await import(`${R}/src/core/writers/registry.ts`);
  const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
  const doubling = { ...englishConfig.doubling! }; delete (doubling as any).medialOnset;
  const configFor = (writer: string) => ({ ...englishConfig, writer, gapSpellings: [], doubling });
  return { createGenerator, englishConfig, createWriterFromLanguage, writeRoot, createSeededRng, configFor };
};
const sides = { before: await load(process.env.BASE!), after: await load(process.env.REPO!) };
const base = sides.before.createGenerator(sides.before.englishConfig);
const roots = Array.from({ length: 5000 }, (_, i) => base.generateWord({ seed: 604_000 + 25 * i, morphology: false }).lexical!.root);
const copy = (root: any[]) => root.map((s) => ({ ...s, onset: [...s.onset], nucleus: [...s.nucleus], coda: [...s.coda] }));
const runs: { name: string; writer: () => void; words: () => void }[] = [];
for (const [side, m] of Object.entries(sides)) for (const id of ["fitted-pair-bigram", "fitted-pair-trigram"]) {
  const config = m.configFor(id); const writer = m.createWriterFromLanguage(config); const gen = m.createGenerator(config);
  const copies = roots.map(copy);
  runs.push({
    name: `${side} ${id}`,
    writer: () => copies.forEach((r, i) => m.writeRoot(writer, { syllables: r, rand: m.createSeededRng(i) })),
    words: () => { for (let s = 0; s < 2000; s++) gen.generateWord({ seed: 900_000 + s }); },
  });
}
const w: Record<string, number[]> = {}, g: Record<string, number[]> = {};
for (const r of runs) { w[r.name] = []; g[r.name] = []; r.writer(); r.words(); }
for (let rep = 0; rep < 5; rep++) for (const r of runs) {
  let t = performance.now(); r.writer(); w[r.name].push((performance.now() - t) / roots.length * 1000);
  t = performance.now(); r.words(); g[r.name].push((performance.now() - t) / 2000 * 1000);
}
const med = (xs: number[]) => Number([...xs].sort((a, b) => a - b)[2].toFixed(1));
console.log(JSON.stringify({
  unit: "microseconds, median of 5 alternating runs",
  writerPerRoot: Object.fromEntries(runs.map((r) => [r.name, med(w[r.name])])),
  generatorPerWord: Object.fromEntries(runs.map((r) => [r.name, med(g[r.name])])),
  runs: { writerPerRoot: w, generatorPerWord: g },
}));
