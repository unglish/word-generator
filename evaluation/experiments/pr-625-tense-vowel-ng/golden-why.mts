// Why does a golden word without a banned rime change? Replays a golden case
// with and without the #463 ban and prints the root stages of changed words.
// Usage: node --import tsx golden-why.mts <repoRoot> <seed> <morphology on|off> <engine>
const [repo, seedArg, morph, engine] = process.argv.slice(2);
const { createGenerator } = await import(`${repo}/src/core/generate.ts`);
const { englishConfig } = await import(`${repo}/src/config/english.ts`);
const { createSeededRng } = await import(`${repo}/src/utils/random.ts`);

const withBan = { ...englishConfig, rootEngine: engine };
const rules = englishConfig.codaConstraints.bannedNucleusCodaCombinations.filter(
  (r: any) => !(r.coda.includes("ŋ") && r.nucleus.includes("i:")),
);
const withoutBan = { ...withBan, codaConstraints: { ...englishConfig.codaConstraints, bannedNucleusCodaCombinations: rules } };

function run(config: any) {
  const gen = createGenerator(config);
  const rand = createSeededRng(Number(seedArg));
  return Array.from({ length: 40 }, () => gen.generateWord({ rand, morphology: morph === "on", trace: true }));
}
const syl = (s: any) => `${s.onset.join("")}.${s.nucleus.join("")}.${s.coda.join("")}`;
const show = (w: any) => {
  const sel = w.trace.selection;
  const gen = w.trace.stages.find((s: any) => s.name === "generateSyllables");
  return `attempts executed ${sel?.attemptsExecuted}, selected ${sel?.selectedAttempt} (${sel?.status}/${sel?.acceptedBy}); generateSyllables ${gen?.after.map(syl).join(" ")}`;
};
const before = run(withoutBan), after = run(withBan);
for (let i = 0; i < 40; i++) {
  if (before[i].written.clean === after[i].written.clean) continue;
  console.log(`#${i} ${before[i].written.clean} /${before[i].pronunciation}/ -> ${after[i].written.clean} /${after[i].pronunciation}/`);
  console.log(`  before:\n    ${show(before[i])}`);
  console.log(`  after:\n    ${show(after[i])}`);
}
