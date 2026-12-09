// #604 W5 hard c: time per root for the pair trigram, before and after, interleaved.
//   BEFORE=<checkout> AFTER=<checkout> bun timing.ts [--roots 20000] [--rounds 3]
// "word" times `generateWord({ seed, morphology: false })` with the trigram config. "writer" times the trigram
// writer alone on the same roots (`writeRoot`, internal), so the root engine does not dilute the change.
const BEFORE = process.env.BEFORE, AFTER = process.env.AFTER;
if (!BEFORE || !AFTER) throw new Error("Set BEFORE and AFTER.");
const arg = (name: string, fallback: string) => { const i = process.argv.indexOf(`--${name}`); return i >= 0 ? process.argv[i + 1] : fallback; };
const ROOTS = Number(arg("roots", "20000")), ROUNDS = Number(arg("rounds", "3")), FIRST = 3604000;
async function setup(repo: string) {
  const { createGenerator, englishConfig } = await import(`${repo}/src/index.ts`);
  await import(`${repo}/src/core/writers/builtin.ts`);
  const { createWriterFromLanguage, writeRoot } = await import(`${repo}/src/core/writers/registry.ts`);
  const { createSeededRng } = await import(`${repo}/src/utils/random.ts`);
  const doubling = { ...englishConfig.doubling };
  delete doubling.medialOnset;
  const config = { ...englishConfig, writer: "fitted-pair-trigram", gapSpellings: [], doubling };
  return { generator: createGenerator(config), writer: createWriterFromLanguage(config), writeRoot, createSeededRng };
}
const sides = { before: await setup(BEFORE), after: await setup(AFTER) };
const roots = Array.from({ length: ROOTS }, (_, k) => sides.before.generator.generateWord({ seed: FIRST + k, morphology: false }).lexical.root);
const times: Record<string, { word: number[]; writer: number[] }> = { before: { word: [], writer: [] }, after: { word: [], writer: [] } };
for (let round = 0; round < ROUNDS; round++) {
  for (const name of ["before", "after"] as const) {
    const s = sides[name];
    let t = performance.now();
    for (let k = 0; k < ROOTS; k++) s.generator.generateWord({ seed: FIRST + k, morphology: false });
    times[name].word.push((performance.now() - t) / ROOTS);
    t = performance.now();
    for (let k = 0; k < ROOTS; k++) s.writeRoot(s.writer, { syllables: roots[k], rand: s.createSeededRng(k) });
    times[name].writer.push((performance.now() - t) / ROOTS);
  }
}
const best = (xs: number[]) => Math.min(...xs).toFixed(4);
for (const name of ["before", "after"]) console.log(`${name}: word ${best(times[name].word)} ms per root, writer ${best(times[name].writer)} ms per root (best of ${ROUNDS}; all: word ${times[name].word.map((x) => x.toFixed(4)).join(", ")}; writer ${times[name].writer.map((x) => x.toFixed(4)).join(", ")})`);
