// Sanity check of the hand-worked reader and writer cases in fitted-read-back.test.ts, with bun.
const R = process.env.REPO!;
const { createReadBackReader } = await import(`${R}/src/core/writers/read-back.ts`);
const { createFittedReadBackWriter } = await import(`${R}/src/core/writers/fitted-read-back.ts`);
const { createFittedPairChainWriter } = await import(`${R}/src/core/writers/fitted-pair-chain.ts`);
const { writeRoot } = await import(`${R}/src/core/writers/registry.ts`);
const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
const { TraceCollector } = await import(`${R}/src/core/trace.ts`);
const { englishConfig } = await import(`${R}/src/config/english.ts`);
const NO = { histories: [], follows: [] };
const reader = createReadBackReader({ pairs: ["", "b b", "a æ~p", "a eɪ~p"], follows: [[1, 3], [2, 2, 3, 1], [0, 2], [0, 1]] }, NO, {});
console.log(reader.read("ba", { sounds: ["b", "æ~p"], tags: ["p"] }), reader.read("ba", { sounds: ["b", "eɪ~p"], tags: ["p"] }).score,
  reader.read("ba", { sounds: ["b", "æ~u"], tags: ["u"] }), reader.read("bab", { sounds: ["b", "æ~p", "b"], tags: ["p"] }).score);
const chain = { version: "fitted-pair-bigram-v1", source: {}, pairs: ["", "c k", "k k"], follows: [[1, 1, 2, 1], [0, 1], [0, 1]] };
const rb = (t: number) => ({ version: "fitted-read-back-v1", source: {}, pairs: { pairs: ["", "c k", "c s", "k k"], follows: [[1, 1, 2, 3, 3, 2], [0, 1], [0, 3], [0, 2]] }, histories: NO, thresholds: { "1": t, "2": t, "3": t, "4+": t } });
const k = englishConfig.phonemes.find((p: any) => p.sound === "k");
const root = () => [{ onset: [k], nucleus: [], coda: [], stress: "ˈ" }];
const plain = createFittedPairChainWriter("c", { table: chain, fallback: {} });
const w = createFittedReadBackWriter("r", { table: chain, fallback: {}, readBack: rb(0.5), readBackFallback: {} });
let rejected = 0, bad = 0;
for (let seed = 0; seed < 200; seed++) {
  const first = writeRoot(plain, { syllables: root(), rand: createSeededRng(seed) }).written.clean;
  if (writeRoot(w, { syllables: root(), rand: createSeededRng(seed) }).written.clean !== "k") bad++;
  if (first === "c") rejected++;
}
const seed = [...Array(200).keys()].find((s) => writeRoot(plain, { syllables: root(), rand: createSeededRng(s) }).written.clean === "c")!;
const trace = new TraceCollector();
writeRoot(w, { syllables: root(), rand: createSeededRng(seed), trace });
console.log({ rejected, bad }, JSON.stringify(trace.readBack), trace.graphemeSelections.map((g: any) => g.selected));
