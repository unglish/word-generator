import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ExperimentalStress } from "../../src/core/experimental-root-stress.js";
import { BASE, type Arm } from "./config.js";
import { loadSampler } from "./stress-fit.js";
import { rhythmStrategy } from "./rhythm.js";

export type Trial = "preset" | "length-only" | "support32" | "secondary-min3" | "closed-only";
export async function strategies(fitDir: string, fold: number, trial: Trial = "preset", trialArm?: Arm): Promise<Record<Arm, ExperimentalStress>> {
  const fit = JSON.parse(await readFile(join(fitDir, `fold-${fold}.json`), "utf8"));
  assert.equal(fit.base, BASE);
  assert.equal(fit.excludesDevelopmentFold, fold === 5 ? null : fold);
  assert.equal(fit.trainingWords, fold === 5 ? 100000 : 80000);
  const sample = loadSampler(fit);
  const presets: Record<Arm, ExperimentalStress> = {
    A: { kind: "legacy", mode: "lexicon" },
    B: { kind: "late", mode: "lexicon", sample },
    P: { kind: "early", mode: "lexicon", sample, secondary: false },
    C: { kind: "early", mode: "lexicon", sample, secondary: false, rhythm: await rhythmStrategy(fold) },
    D: { kind: "early", mode: "lexicon", sample, secondary: true },
  };
  if (trial !== "preset") {
    assert(trialArm && trialArm !== "A");
    const current = presets[trialArm];
    assert(current.kind !== "legacy");
    if (trial === "length-only") presets[trialArm] = { ...current, sample: loadSampler({ ...fit, exact: [] }) };
    if (trial === "support32") presets[trialArm] = {
      ...current,
      sample: loadSampler({ ...fit, exact: fit.exact.filter(([, options]: [string, [unknown, number][]]) =>
        options.reduce((sum, [, count]) => sum + count, 0) >= 32) }),
    };
    if (trial === "secondary-min3") {
      assert(current.kind === "early" && current.secondary);
      presets[trialArm] = { ...current, minimumSecondaryLength: 3 };
    }
    if (trial === "closed-only") {
      assert(current.kind === "early");
      presets[trialArm] = { ...current, closedOnly: true };
    }
  }
  return presets;
}
