import assert from "node:assert/strict";
import type { AttemptObservation } from "../../src/core/experimental-root-stress.js";
import type { SyllableSnapshot } from "../../src/core/trace.js";
import type { LanguageConfig } from "../../src/config/language.js";
import { add, createRootPolicyAudit } from "./rime-audit.js";

const equal = (a: string[], b: string[]) => a.length === b.length && a.every((value, i) => value === b[i]);
export const wholeRimeEqual = (a: SyllableSnapshot, b: SyllableSnapshot) =>
  equal(a.nucleus, b.nucleus) && equal(a.coda, b.coda);
export const phonologicalStress = (s: SyllableSnapshot[]) => s.map(slot => slot.stress ?? ".").join("");

export function inspect(proposal: AttemptObservation) {
  const stages = new Map(proposal.trace.stages.map(stage => [stage.name, stage]));
  const raw = stages.get("rawRootSelection")?.after;
  const stressed = stages.get("applyStress")?.after;
  assert(raw && stressed);
  return { stages, raw, stressed, template: phonologicalStress(stressed), ...proposal };
}

export function createAttemptAudit(config: LanguageConfig) {
  const violations = createRootPolicyAudit(config);
  return (proposal: ReturnType<typeof inspect>, counts: Record<string, number>, scope: string) => {
    const { stages, raw, trace } = proposal;
    add(counts, `${scope}/attempts`);
    const retained = new Set(raw.map((_, i) => i));
    for (const [name, stage] of stages) {
      if (name === "assembleMorphology" || name === "repairFinalStressedNuclei") continue;
      if (name === "generatePronunciation" && stages.has("assembleMorphology")) continue;
      const root = name === "generatePronunciation" ? stage.after : name === "generateWrittenForm" ? stage.before : stage.after;
      if (root.length !== raw.length) continue; // Affixed surface belongs to the selected retained projection.
      add(counts, `${scope}/${name}/slots`, raw.length);
      for (const [i, slot] of root.entries()) {
        if (wholeRimeEqual(raw[i], slot)) add(counts, `${scope}/${name}/survived`);
        else if (retained.delete(i)) add(counts, `${scope}/first-change/${name}`);
        for (const violation of violations(root, i)) add(counts, `${scope}/${name}/${violation}`);
      }
    }
    for (const { rule } of trace.repairs) add(counts, `${scope}/repair/${rule}`);
    for (const { event } of trace.structural) add(counts, `${scope}/structural/${event}`);
  };
}
