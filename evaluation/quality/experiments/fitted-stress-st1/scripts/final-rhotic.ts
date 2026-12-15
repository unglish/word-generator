// Share of multi-syllable words whose final /ɚ/ carries primary stress, on the 12,000-word
// stream of seed 476 that src/core/stress-repair.test.ts samples.  bun final-rhotic.ts <checkout>
const api = await import(`${process.argv[2]}/src/index.ts`);
for (const rootEngine of ["legacy-weighted", "joint-rime-onset"]) {
  const generator = api.createGenerator({ ...api.englishConfig, rootEngine });
  const rand = api.createSeededRng(476);
  const finals = Array.from({ length: 12_000 }, () => generator.generateWord({ rand }))
    .filter((w: any) => w.syllables.length > 1).map((w: any) => w.syllables.at(-1))
    .filter((s: any) => s.nucleus[0]?.sound === "ɚ");
  const primary = finals.filter((s: any) => s.stress === "ˈ").length;
  console.log(`${rootEngine}: ${primary}/${finals.length} = ${(100 * primary / finals.length).toFixed(1)}%`);
}
