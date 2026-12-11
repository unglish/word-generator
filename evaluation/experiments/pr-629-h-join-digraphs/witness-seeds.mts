// First seed of each coda+/h/ root join per engine (main behavior: bans exempted).
// Usage: node --import tsx witness-seeds.mts <repoRoot>
const repo = process.argv[2];
const { createGenerator, englishConfig } = await import(`${repo}/src/index.ts`);
const pairs = ["s", "z", "t", "p", "g", "k", "θ", "tʃ"].map((c) => [c, "h"]);
for (const rootEngine of ["joint-rime-onset", "legacy-weighted"]) {
  const { withPhonemeWeights } = await import(`${repo}/src/test-support/phoneme-weights.ts`);
  const boost = Number(process.argv[3] ?? 1);
  const config = withPhonemeWeights({ ...englishConfig, rootEngine }, (p: any) => p.sound === "h" ? { ...p, midWord: p.midWord * boost } : p);
  const exempt = {
    ...config,
    clusterConstraint: {
      ...config.clusterConstraint,
      rules: config.clusterConstraint.rules.map((r: any) => ({ ...r, except: [...(r.except ?? []), ...pairs] })),
    },
  };
  const gen = createGenerator(exempt);
  const first = new Map<string, number>();
  const t0 = Date.now();
  for (let seed = 0; seed < 60000 && first.size < pairs.length; seed++) {
    const root = gen.generateWord({ seed, morphology: false }).lexical.root;
    for (let i = 1; i < root.length; i++) {
      const c = root[i - 1].coda.at(-1)?.sound;
      if (root[i].onset[0]?.sound === "h" && c && !first.has(c) && pairs.some(([p]) => p === c)) first.set(c, seed);
    }
  }
  console.log(rootEngine, Object.fromEntries(first), `${Date.now() - t0}ms`);
}
