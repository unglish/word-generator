// Seeds where legacy English (morphology off) drops a drawn /h/ onset after /ʌ/ or /ʊ/ (not a bridge).
// Usage: node --import tsx h-drop-seeds.mts <repoRoot> <first> <count>
const [repo, first, count] = process.argv.slice(2);
const { createGenerator } = await import(`${repo}/src/core/generate.ts`);
const { englishConfig } = await import(`${repo}/src/config/english.ts`);
const { DEFAULT_ROOT_REPAIRS } = await import(`${repo}/src/config/language.ts`);
const legacy = { ...englishConfig, rootEngine: "legacy-weighted" };
const on = createGenerator(legacy);
const off = createGenerator({ ...legacy, rootRepairs: DEFAULT_ROOT_REPAIRS.filter((id: string) => id !== "repairHAfterBackVowel") });
for (let seed = Number(first); seed < Number(first) + Number(count); seed++) {
  const a = on.generateWord({ seed, morphology: false, trace: true });
  const hr = a.trace.repairs.filter((r: any) => r.rule === "repairHAfterBackVowel");
  if (!hr.length) continue;
  const b = off.generateWord({ seed, morphology: false, trace: true });
  const stage = a.trace.stages.find((s: any) => s.name === "repairHAfterBackVowel");
  const offStress = b.trace.stages.find((s: any) => s.name === "applyStress");
  console.log(JSON.stringify({
    seed, on: a.written.clean, off: b.written.clean, detail: hr.map((r: any) => r.detail),
    attemptOn: a.trace.selection.selectedAttempt, attemptOff: b.trace.selection.selectedAttempt,
    sameRoot: JSON.stringify(offStress.before) === JSON.stringify(stage.before),
  }));
}
