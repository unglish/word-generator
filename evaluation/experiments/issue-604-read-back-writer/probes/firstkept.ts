const R = process.env.REPO!;
const { createGenerator, englishConfig } = await import(`${R}/src/index.ts`);
const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
const { TraceCollector } = await import(`${R}/src/core/trace.ts`);
await import(`${R}/src/core/writers/builtin.ts`);
const { createWriterFromLanguage, writeRoot } = await import(`${R}/src/core/writers/registry.ts`);
const doubling = { ...englishConfig.doubling! }; delete doubling.medialOnset;
const configFor = (writer: string) => ({ ...englishConfig, writer, gapSpellings: [], doubling });
const base = createGenerator(englishConfig);
const rootOf = (seed: number) => base.generateWord({ seed, morphology: false }).lexical!.root;
for (const id of ["fitted-pair-bigram-read-back", "fitted-pair-trigram-read-back"]) {
  const writer = createWriterFromLanguage(configFor(id)); const chain = createWriterFromLanguage(configFor(id.replace("-read-back", "")));
  let firstKept = 0, bad = 0;
  for (let seed = 0; seed < 300; seed++) {
    const trace = new TraceCollector();
    const { written } = writeRoot(writer, { syllables: rootOf(seed), rand: createSeededRng(seed), trace });
    const rb = trace.readBack!; const draw = rb.candidates[rb.kept];
    if (written.clean !== draw.written) { bad++; console.log("A", seed, written.clean, draw.written); }
    if (rb.kept !== 0) continue;
    firstKept++;
    if (draw.flagged) { bad++; console.log("B", seed); }
    if (writeRoot(chain, { syllables: rootOf(seed), rand: createSeededRng(seed) }).written.clean !== written.clean) { bad++; console.log("C", seed, written.clean, writeRoot(chain, { syllables: rootOf(seed), rand: createSeededRng(seed) }).written.clean, rb.candidates); }
  }
  console.log(id, { firstKept, bad });
}
