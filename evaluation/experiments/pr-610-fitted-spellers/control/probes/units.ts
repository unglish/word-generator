// Print each unit (letters=sound) of the v2 control's spelling for given packet seeds.
const R = process.env.REPO!;
const { createGenerator, englishConfig } = await import(`${R}/src/index.ts`);
await import(`${R}/src/core/writers/builtin.ts`);
const { createWriterFromLanguage, writeRoot } = await import(`${R}/src/core/writers/registry.ts`);
const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
const doubling = { ...englishConfig.doubling! }; delete doubling.medialOnset;
const w = createWriterFromLanguage({ ...englishConfig, writer: "fitted-context-free", gapSpellings: [], doubling });
const base = createGenerator(englishConfig);
for (const seed of process.argv.slice(2).map(Number)) {
  const root = base.generateWord({ seed, morphology: false }).lexical!.root;
  const out = writeRoot(w, { syllables: root.map((s: any) => ({ ...s, onset: [...s.onset], nucleus: [...s.nucleus], coda: [...s.coda] })), rand: createSeededRng(seed) });
  const { units, phones } = out.spelling.current();
  console.log(seed, out.written.clean, units.map((u: any) => `${u.selected || "∅"}=${phones[u.choiceId].soundAtSpelling}`).join(" "));
}
