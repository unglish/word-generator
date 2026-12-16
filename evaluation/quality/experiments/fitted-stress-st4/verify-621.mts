import { writeFileSync } from "node:fs";
import { generateWord } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-ff3ab781-056a10d876396b50/src/index.ts";
import { loadFittedEngineTables } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-ff3ab781-056a10d876396b50/src/core/engines/fitted-data.ts";

const tables = loadFittedEngineTables();
const OUT = "/Users/ryanbetts/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32/antigravity-acp/brain/6b91d174-2709-46a8-ad6e-f71d1390f016/scratch/pr1-st4-v3";

// Build fitted rime map for each (pos, stress) including exact fallback chain (#621 order):
// fitted (pos:stress) -> stressP (pos:P if S) -> pos (rimeByPos[pos])
function allowedCodaSet(pos: "mono" | "final", stress: "P" | "S" | "U", vowel: string): Set<string> {
  const set = new Set<string>();
  const sources = [
    tables.rimeByPosStress[`${pos}:${stress}`] ?? tables.rimeByPos[pos],
    ...(stress === "S" ? [tables.rimeByPosStress[`${pos}:P`]] : []),
    tables.rimeByPos[pos],
  ];
  for (const rows of sources) {
    for (const row of rows ?? []) {
      const [v, ...tail] = row.outcome.split(" ");
      if (v === vowel && tail.length > 0) set.add(tail.join(" "));
    }
  }
  return set;
}

let preRepairHits = 0;
let checkedFinalCodaSyllables = 0;
const hitDetails: string[] = [];

for (let k = 0; k < 20_000; k++) {
  const seed = 3_000_000 + k;
  const w = generateWord({ seed, morphology: true, trace: true });
  const t = w.trace!;
  // Raw pre-repair root is stages[0].before when stages exist, otherwise lexical.root!
  const firstWithBefore = t.stages.find((s) => Array.isArray(s.before) && s.before.length > 0);
  const rawRoot = firstWithBefore ? firstWithBefore.before : w.lexical!.root.map((s) => ({
    onset: s.onset.map((p) => p.sound),
    nucleus: s.nucleus.map((p) => p.sound),
    coda: s.coda.map((p) => p.sound),
    stress: s.stress,
  }));
  const pos = rawRoot.length === 1 ? "mono" : "final";
  const last = rawRoot[rawRoot.length - 1];
  if (last && last.coda.length > 0 && last.nucleus.length === 1) {
    checkedFinalCodaSyllables++;
    const stress: "P" | "S" | "U" = pos === "mono" ? "P" : (last.stress === "ˈ" ? "P" : last.stress === "ˌ" ? "S" : "U");
    // Also check planned stress from syllablePlans if planned before sounds (applyStress runs AFTER engine draws!)
    // Actually t.fittedStress?.pattern gives the planned stress!
    const plannedStress = pos === "mono" ? "P" : ((t.fittedStress?.pattern[rawRoot.length - 1] ?? stress) as "P" | "S" | "U");
    const codaStr = last.coda.join(" ");
    const v = last.nucleus[0]!;
    if (!allowedCodaSet(pos, plannedStress, v).has(codaStr)) {
      preRepairHits++;
      hitDetails.push(`${seed} ${w.written.clean} (${pos}:${plannedStress} v=${v} coda=${codaStr} stages=${t.stages.map((s) => s.name).join(",")})`);
    }
  }
}

const report = [
  `Checked final/mono closed syllables before repairs (20k words 3,000,000..3,019,999): ${checkedFinalCodaSyllables}`,
  `Vowel-blind fallback (#621) hits at engine draw: ${preRepairHits}`,
  ...hitDetails,
].join("\n");
writeFileSync(`${OUT}/verify-621.txt`, report + "\n");
console.log(report);
