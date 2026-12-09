// Runs the two rewritten trigram unit tests' checks outside vitest. REPO=<checkout> bun toytests.ts
const R = process.env.REPO!;
const { englishConfig } = await import(`${R}/src/index.ts`);
await import(`${R}/src/core/writers/builtin.ts`);
const { createFittedPairBigramWriter } = await import(`${R}/src/core/writers/fitted-pair-bigram.ts`);
const { createFittedPairTrigramWriter } = await import(`${R}/src/core/writers/fitted-pair-trigram.ts`);
const { loadFittedPairBigramTable, FITTED_PAIR_BIGRAM_TABLE_VERSION } = await import(`${R}/src/core/writers/fitted-pair-bigram-data.ts`);
const { FITTED_PAIR_TRIGRAM_TABLE_VERSION } = await import(`${R}/src/core/writers/fitted-pair-trigram-data.ts`);
const { writeRoot } = await import(`${R}/src/core/writers/registry.ts`);
const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
const { TraceCollector } = await import(`${R}/src/core/trace.ts`);
const phonemes = new Map(englishConfig.phonemes.map((p: any) => [p.sound, p]));
const root = (...sounds: string[]) => [{ onset: sounds.map((s) => phonemes.get(s)), nucleus: [], coda: [], stress: "ˈ" }];
const source = loadFittedPairBigramTable().source;
const spelled = (w: any, syl: any, seed: number) => writeRoot(w, { syllables: syl, rand: createSeededRng(seed) }).spelling.current().units.map((u: any) => u.selected).join("|");
const smoothed = (u: number, ...ls: number[][]) => ls.reduce((p, [c, t, ty]) => (c + ty * p) / (t + ty), u);
{
  const table = { version: FITTED_PAIR_BIGRAM_TABLE_VERSION, source, pairs: ["", "s s", "t t", "c k", "x k s", "k k"],
    follows: [[3, 2, 4, 2, 5, 1], [0, 2, 2, 1], [0, 3], [1, 2], [2, 2], [1, 1]] };
  const trigrams = { version: FITTED_PAIR_TRIGRAM_TABLE_VERSION, source, pairCount: 6,
    histories: [0, 3, 0, 4, 0, 5, 1, 2, 3, 1, 4, 2, 5, 1], follows: [[1, 2], [2, 2], [1, 1], [0, 1], [0, 1, 2, 1], [0, 2], [0, 1]] };
  const first = (n: number) => smoothed(n / 16, [n, 5, 3], [n, 5, 3], [n, 5, 3]);
  const cst = first(2) * smoothed(3/16,[2,2,1],[2,2,1],[2,2,1],[2,2,1],[2,2,1]) * smoothed(3/16,[1,3,2],[1,2,2],[1,3,2],[1,2,2],[1,2,2]) * smoothed(5/16,[3,3,1],[1,1,1],[3,3,1],[1,1,1],[1,1,1]);
  const kst = first(1) * smoothed(3/16,[1,1,1],[1,1,1],[1,1,1],[1,1,1],[1,1,1]) * smoothed(3/16,[1,3,2],[0,1,1],[1,3,2],[0,1,1],[0,1,1]) * smoothed(5/16,[3,3,1],[1,1,1],[3,3,1],[1,1,1],[1,1,1]);
  const xt = first(2) * smoothed(3/16,[2,2,1],[2,2,1],[2,2,1],[2,2,1],[2,2,1]) * smoothed(5/16,[3,3,1],[2,2,1],[3,3,1],[2,2,1],[2,2,1]);
  const total = cst + kst + xt;
  // The writer's exact draw weights for the first sound, from its trace, against the hand numbers.
  const w = createFittedPairTrigramWriter({ table, trigrams, fallback: {} });
  const trace = new TraceCollector();
  writeRoot(w, { syllables: root("k", "s", "t"), rand: createSeededRng(0), trace });
  console.log("first draw (writer)", JSON.stringify(trace.graphemeSelections[0].weights));
  console.log("first draw (hand)  ", JSON.stringify({ c: cst / total, x: xt / total, k: kst / total }));
  const draws = 20000, counts = new Map<string, number>();
  for (let s = 0; s < draws; s++) { const k = spelled(w, root("k", "s", "t"), s); counts.set(k, (counts.get(k) ?? 0) + 1); }
  for (const [k, e] of [["x||t", xt / total], ["c|s|t", cst / total], ["k|s|t", kst / total]] as const) {
    const o = (counts.get(k) ?? 0) / draws, tol = 5 * Math.sqrt(e * (1 - e) / draws);
    console.log(k, o, e.toFixed(4), Math.abs(o - e) <= tol ? "ok" : "FAIL");
  }
}
{
  const table = { version: FITTED_PAIR_BIGRAM_TABLE_VERSION, source, pairs: ["", "a æ", "k k", "b b", "ck k", "d d", "h h", "sh ʃ"],
    follows: [[1, 1, 3, 1, 5, 1, 6, 1], [2, 2, 4, 1, 7, 1], [0, 2], [1, 1], [0, 1], [1, 1], [1, 1], [0, 1]] };
  const trigrams = { version: FITTED_PAIR_TRIGRAM_TABLE_VERSION, source, pairCount: 8,
    histories: [0, 1, 0, 3, 0, 5, 0, 6, 1, 2, 1, 4, 1, 7, 3, 1, 5, 1, 6, 1], follows: [[7, 1], [1, 1], [1, 1], [1, 1], [0, 2], [0, 1], [0, 1], [2, 1], [2, 1], [4, 1]] };
  const shack = root("ʃ", "æ", "k");
  const big = createFittedPairBigramWriter({ table, fallback: {} });
  const tri = createFittedPairTrigramWriter({ table, trigrams, fallback: {} });
  const kDraw = (w: any) => { const t = new TraceCollector(); writeRoot(w, { syllables: shack, rand: createSeededRng(0), trace: t }); return Object.fromEntries(t.graphemeSelections.find((s: any) => s.phoneme === "k")!.weights); };
  console.log("bigram k draw", JSON.stringify(kDraw(big)), "trigram k draw", JSON.stringify(kDraw(tri)));
  let seed = -1; for (let s = 0; s < 100; s++) if (spelled(tri, shack, s) !== spelled(big, shack, s)) { seed = s; break; }
  console.log("first differing seed", seed, spelled(tri, shack, seed), spelled(big, shack, seed));
}
