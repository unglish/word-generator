// The trigram writer in several checkouts side by side: the digest of the 5,000 fixed roots with a trace (as
// identity.ts), the time to build the writer, microseconds per root (5,000 fixed roots, no trace) and per word
// (2,000 words, seeds 900000..901999). Alternating runs; median and lowest of REPS.
//   REPOS=name=<dir>,name=<dir> REPS=7 bun variant-speed.ts OUT.json
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
const reps = Number(process.env.REPS ?? 7);
const load = async (R: string) => {
  const { createGenerator, englishConfig } = await import(`${R}/src/index.ts`);
  await import(`${R}/src/core/writers/builtin.ts`);
  const { createWriterFromLanguage, writeRoot } = await import(`${R}/src/core/writers/registry.ts`);
  const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
  const { TraceCollector } = await import(`${R}/src/core/trace.ts`);
  const doubling = { ...englishConfig.doubling! }; delete (doubling as any).medialOnset;
  const config = { ...englishConfig, writer: "fitted-pair-trigram", gapSpellings: [], doubling };
  return { createGenerator, englishConfig, createWriterFromLanguage, writeRoot, createSeededRng, TraceCollector, config };
};
const sides = await Promise.all(process.env.REPOS!.split(",").map(async (e) => { const [name, dir] = e.split("="); return { name, m: await load(dir) }; }));
const m0 = sides[0].m;
const base = m0.createGenerator(m0.englishConfig);
const roots = Array.from({ length: 5000 }, (_, i) => base.generateWord({ seed: 604_000 + 25 * i, morphology: false }).lexical!.root);
const copy = (root: any[]) => root.map((s) => ({ ...s, onset: [...s.onset], nucleus: [...s.nucleus], coda: [...s.coda] }));
const out: Record<string, any> = {};
const runs = sides.map(({ name, m }) => {
  // Build time: the writer alone, cold the first time this process builds it from this checkout.
  let t = performance.now(); const writer = m.createWriterFromLanguage(m.config); const firstBuildMs = performance.now() - t;
  const builds: number[] = [];
  for (let r = 0; r < 20; r++) { t = performance.now(); m.createWriterFromLanguage(m.config); builds.push(performance.now() - t); }
  const h = createHash("sha256");
  roots.forEach((root, i) => {
    const seed = 604_000 + 25 * i; const trace = new m.TraceCollector();
    const o = m.writeRoot(writer, { syllables: copy(root), rand: m.createSeededRng(seed), trace });
    h.update(JSON.stringify([o.written, o.spelling.current().units.map((u: any) => u.selected), trace.graphemeSelections]) + "\n");
  });
  const gen = m.createGenerator(m.config); const copies = roots.map(copy);
  out[name] = { fixedRootsDigest: h.digest("hex"), firstBuildMs: Number(firstBuildMs.toFixed(2)),
    buildMsMedianOf20: Number([...builds].sort((a, b) => a - b)[10].toFixed(2)), writerPerRoot: [] as number[], generatorPerWord: [] as number[] };
  return { name, writer: () => copies.forEach((r, i) => m.writeRoot(writer, { syllables: r, rand: m.createSeededRng(i) })),
    words: () => { for (let s = 0; s < 2000; s++) gen.generateWord({ seed: 900_000 + s }); } };
});
for (const r of runs) { r.writer(); r.words(); }
for (let rep = 0; rep < reps; rep++) for (const r of runs) {
  let t = performance.now(); r.writer(); out[r.name].writerPerRoot.push(Number(((performance.now() - t) / roots.length * 1000).toFixed(1)));
  t = performance.now(); r.words(); out[r.name].generatorPerWord.push(Number(((performance.now() - t) / 2000 * 1000).toFixed(1)));
}
const med = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
for (const name of Object.keys(out)) {
  const o = out[name];
  o.summary = { writerMedian: med(o.writerPerRoot), writerLowest: Math.min(...o.writerPerRoot), generatorMedian: med(o.generatorPerWord), generatorLowest: Math.min(...o.generatorPerWord) };
}
writeFileSync(process.argv[2], JSON.stringify(out, null, 1) + "\n");
for (const [name, o] of Object.entries(out)) console.log(name, o.fixedRootsDigest.slice(0, 16), "build", o.firstBuildMs, o.buildMsMedianOf20, JSON.stringify(o.summary));
