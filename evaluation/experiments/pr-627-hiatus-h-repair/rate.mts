// How often does a legacy-weighted root hit the #544 case under test-friendly options?
// Usage: node --import tsx rate.mts <repoRoot> <seeds> <syllableCount|0> <planGuard|keep>
const [repo, seeds, sylls, guard] = process.argv.slice(2);
const { createGenerator } = await import(`${repo}/src/core/generate.ts`);
const { englishConfig } = await import(`${repo}/src/config/english.ts`);
const config = {
  ...englishConfig,
  rootEngine: "legacy-weighted",
  ...(guard === "keep" ? {} : { hiatusPolicy: { ...englishConfig.hiatusPolicy, planGuardProbability: Number(guard) } }),
};
const gen = createGenerator(config);
let removed = 0, kept = 0, firstRemoved = -1, firstKept = -1;
const t0 = Date.now();
for (let seed = 0; seed < Number(seeds); seed++) {
  const w = gen.generateWord({ seed, trace: true, morphology: false, ...(Number(sylls) ? { syllableCount: Number(sylls) } : {}) });
  const hr = w.trace.repairs.filter((r: any) => r.rule === "repairHAfterBackVowel");
  for (const e of w.trace.structural) {
    if (e.event === "vowelHiatusFallback" && hr.some((r: any) => r.detail?.endsWith(`syl ${e.leftSyllableIndex}→${e.rightSyllableIndex}`))) {
      removed++; if (firstRemoved < 0) firstRemoved = seed;
    }
    if (e.event === "vowelHiatusKept") { kept++; if (firstKept < 0) firstKept = seed; }
  }
}
console.log(JSON.stringify({ seeds: Number(seeds), sylls, guard, removed, firstRemoved, kept, firstKept, ms: Date.now() - t0 }));
