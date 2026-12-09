// Words that change among the first N suffixed words from a seed, through the public API, before vs after.
//   bun changed.ts <beforeRepo> <afterRepo> <default|fitted-pair-trigram> <firstSeed> <N> > out.tsv
const [B, A, WRITER, FIRST, N] = process.argv.slice(2);
async function gen(repo: string) {
  const m = await import(`${repo}/src/index.ts`);
  let config = m.englishConfig;
  if (WRITER !== "default") {
    const doubling = { ...config.doubling }; delete doubling.medialOnset;
    config = { ...config, writer: WRITER, gapSpellings: [], doubling };
  }
  return m.createGenerator(config);
}
const before = await gen(B), after = await gen(A);
const parts = (w: any) => (w.trace.morphology?.realization?.emittedParts ?? []).map((p: any) => p.text).join("·");
let seen = 0, changed = 0;
console.log(["seed", "sounds", "parts before", "parts after", "before", "after"].join("\t"));
for (let seed = Number(FIRST); seen < Number(N); seed++) {
  const wb = before.generateWord({ seed, trace: true });
  if (!wb.trace.morphology?.suffix) continue;
  seen++;
  const wa = after.generateWord({ seed, trace: true });
  if (wa.written.clean === wb.written.clean && wa.pronunciation === wb.pronunciation) continue;
  changed++;
  const sounds = wa.pronunciation === wb.pronunciation ? `/${wa.pronunciation}/` : `/${wb.pronunciation}/ → /${wa.pronunciation}/`;
  console.log([seed, sounds, parts(wb), parts(wa), wb.written.clean, wa.written.clean].join("\t"));
}
console.error(`${WRITER}: ${changed} of ${seen} suffixed words changed`);
