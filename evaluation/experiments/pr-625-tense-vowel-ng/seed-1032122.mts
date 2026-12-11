// Replay root-repairs.test.ts seed 1,032,122 on legacy-weighted with and without the #463 ban.
// Usage: node --import tsx seed-1032122.mts <repoRoot>
const [repo] = process.argv.slice(2);
const { createGenerator } = await import(`${repo}/src/core/generate.ts`);
const { englishConfig } = await import(`${repo}/src/config/english.ts`);
const { DEFAULT_ROOT_REPAIRS } = await import(`${repo}/src/config/language.ts`);

const rules = englishConfig.codaConstraints.bannedNucleusCodaCombinations.filter(
  (r: any) => !(r.coda.includes("ŋ") && r.nucleus.includes("i:")),
);
const base = { ...englishConfig, rootEngine: "legacy-weighted" };
const noBan = { ...base, codaConstraints: { ...englishConfig.codaConstraints, bannedNucleusCodaCombinations: rules } };
const syl = (s: any) => `${s.onset.join("")}.${s.nucleus.join("")}.${s.coda.join("")}`;
for (const [label, config] of [["no ban", noBan], ["ban", base]] as const) {
  for (const hRepair of [true, false]) {
    const cfg = hRepair ? config : { ...config, rootRepairs: DEFAULT_ROOT_REPAIRS.filter((id: string) => id !== "repairHAfterBackVowel") };
    const w = createGenerator(cfg).generateWord({ seed: 1_032_122, morphology: false, trace: true });
    const t = w.trace;
    const gen = t.stages.find((s: any) => s.name === "generateSyllables");
    console.log(`${label} hRepair=${hRepair}: ${w.written.clean} /${w.pronunciation}/ attempt ${t.selection.selectedAttempt}/${t.selection.attemptsExecuted} gen ${gen.after.map(syl).join(" ")} graphemes ${t.graphemeSelections.map((g: any) => `${g.phoneme}>${g.emitted}`).join(" ")}`);
  }
}
