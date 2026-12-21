const tree = process.argv[2];
const { createSeededRng, generateWord } = await import(`${tree}/src/index.ts`);
const protocol = (await import(`${tree}/evaluation/quality/protocol.json`, { with: { type: "json" } })).default;
const profile = protocol.profiles.find((p: any) => p.id === "lexicon-bare");
const tally = (lens: number[]) => ({ n: lens.length, l2: lens.filter(n => n === 2).length, l3: lens.filter(n => n === 3).length, le3: lens.filter(n => n <= 3).length, l4: lens.filter(n => n === 4).length });
const dev: number[] = [];
for (const seed of profile.seeds.development) {
  const rand = createSeededRng(seed);
  for (let d = 0; d < protocol.wordsPerReplicate; d++) { const w = generateWord({ ...profile.options, rand }); if (w.syllables.length === 1) dev.push(w.written.clean.length); }
}
const fit: number[] = [];
const rand = createSeededRng(42);
for (let d = 0; d < 200_000; d++) { const w = generateWord({ morphology: false, rand }); if (w.syllables.length === 1) fit.push(w.written.clean.length); }
console.log(JSON.stringify({ tree: tree.slice(-12), dev: tally(dev), seed42: tally(fit) }));
