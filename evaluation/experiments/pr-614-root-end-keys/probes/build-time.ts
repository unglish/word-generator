// Time to build the pair trigram writer from its bundled tables (letter levels included), before and after,
// interleaved, best of 20.   BEFORE=<checkout> AFTER=<checkout> bun build-time.ts
const load = async (repo: string) => {
  const { englishConfig } = await import(`${repo}/src/index.ts`);
  const { fittedPairTrigramConfigFromLanguage } = await import(`${repo}/src/core/writers/language-adapters.ts`);
  const { createFittedPairTrigramWriter } = await import(`${repo}/src/core/writers/fitted-pair-trigram.ts`);
  const config = fittedPairTrigramConfigFromLanguage(englishConfig);
  return () => createFittedPairTrigramWriter(config);
};
const sides = { before: await load(process.env.BEFORE!), after: await load(process.env.AFTER!) };
const best: Record<string, number> = { before: Infinity, after: Infinity };
for (let round = 0; round < 20; round++) for (const [name, build] of Object.entries(sides)) {
  const t0 = performance.now(); build(); best[name] = Math.min(best[name], performance.now() - t0);
}
console.log(`writer build, best of 20: before ${best.before.toFixed(1)} ms, after ${best.after.toFixed(1)} ms`);
