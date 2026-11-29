import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createGenerator, createSeededRng, englishConfig } from "../../src/index.js";
import { withExperimentalRootStress } from "../../src/core/experimental-root-stress.js";
import { createEmpiricalStressTemplates } from "./stress-fit.js";
import { BASE, profiles, protocol } from "./config.js";

const out = process.argv[2];
assert(out, "Usage: fit.ts OUT");
await mkdir(out, { recursive: true });
const fits = Array.from({ length: 6 }, createEmpiricalStressTemplates);
const training = fits.map(() => 0);
let fold = -1;
const trainer = createGenerator(withExperimentalRootStress(englishConfig, {
  stress: { kind: "legacy" },
  observeAttempt({ attempt, plans, trace }) {
    if (attempt !== 0) return;
    const stage = trace.stages.find(({ name }) => name === "applyStress");
    assert(stage);
    const marks = stage.after.map(slot => slot.stress);
    for (const [index, fit] of fits.entries()) {
      if (index === fold) continue;
      fit.observe("lexicon", plans, marks);
      training[index]++;
    }
  },
}));
for (const profile of profiles) {
  for (const [index, seed] of profile.seeds.development.entries()) {
    fold = index;
    const rand = createSeededRng(seed);
    for (let draw = 0; draw < protocol.wordsPerReplicate; draw++) {
      trainer.generateWord({ ...profile.options, rand, trace: true });
    }
    console.log("trained", profile.id, index, seed);
  }
}
for (const [index, fit] of fits.entries()) {
  await writeFile(join(out, `fold-${index}.json`), JSON.stringify({
    base: BASE, excludesDevelopmentFold: index === 5 ? null : index,
    trainingWords: training[index], ...fit.distribution(),
  }) + "\n");
}
