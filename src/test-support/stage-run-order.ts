/**
 * The order in which one root attempt's stages run (#556), by kind of word.
 * The golden fixture's first-attempt counts and the stage stream wiring tests
 * rely on it, and `stage-stream-wiring.test.ts` checks it against every
 * attempt's recorded draws.
 *
 * A bare word renders its pronunciation inside each attempt, before scoring,
 * and its gap spelling draws from `spell` again after that. An affixed word
 * renders it after selection. The finishing stages run once, for the selected
 * attempt, after every attempt has run.
 *
 * Not part of the published build (excluded in tsconfig.json).
 */
import type { AttemptStage } from "../core/stage-streams.js";
import type { Word } from "../types.js";

export type WordKind = "bare" | "affixed";

/** Each attempt stage's runs in order. A stage listed twice resumes its stream. */
const AFTER_SELECTION: Readonly<Record<WordKind, readonly AttemptStage[]>> = {
  bare: [
    "assign_stress", "post_stress_repair",
    "spell", "render_pronunciation", "spell", "finalize_root_spelling",
  ],
  affixed: [
    "assign_stress", "post_stress_repair",
    "preview_morphology", "spell", "finalize_root_spelling", "render_pronunciation",
  ],
};

/**
 * A boundary can draw only after both adjacent syllables have been selected.
 * An engine that plans stress draws it before the sounds, and the stress
 * stage then draws nothing.
 */
function attemptRunOrder(kind: WordKind, syllables: number, plannedStress: boolean): AttemptStage[] {
  const order: AttemptStage[] = plannedStress ? ["plan_shape", "assign_stress", "select_segments"] : ["plan_shape", "select_segments"];
  // The default English engine can redraw the next onset after a boundary changes.
  for (let i = 1; i < syllables; i++) order.push("adjust_boundary", "select_segments");
  if (syllables > 1) order.push("repair_vowel_hiatus");
  const after = AFTER_SELECTION[kind];
  return [...order, ...(plannedStress ? after.filter(stage => stage !== "assign_stress") : after)];
}

/** Stages that run only for the selected attempt, after every attempt has run. */
export const FINISHING_STAGES: Readonly<Record<WordKind, ReadonlySet<AttemptStage>>> = {
  bare: new Set(["finalize_root_spelling"]),
  affixed: new Set(["finalize_root_spelling", "render_pronunciation"]),
};

/** A traced word's kind: bare when its affix plan is bare or morphology is off. */
export function wordKind(word: Word): WordKind {
  return (word.trace!.morphology?.template ?? "bare") === "bare" ? "bare" : "affixed";
}

/** Whether a traced word's engine drew its root stress from the shape plan, before the sounds. */
export function plannedStress(word: Word): boolean {
  return word.trace!.fittedStress?.planned === true;
}

/** Stages whose every run comes before `stage` first runs, so a change to `stage` cannot move their draws. */
export function stagesBefore(kind: WordKind, syllables: number, stage: AttemptStage, planned = false): AttemptStage[] {
  const order = attemptRunOrder(kind, syllables, planned);
  const first = order.indexOf(stage);
  return [...new Set(order)].filter(before => before !== stage && order.lastIndexOf(before) < first);
}

/**
 * Whether `runs`, one attempt's stages in the order they drew, follows `kind`'s
 * run order. A stage that does not draw leaves no run, so listed stages can be
 * missing. A stage's later listing resumes it, so it matches only after the
 * stage has run.
 */
export function followsRunOrder(
  kind: WordKind,
  syllables: number,
  runs: readonly AttemptStage[],
  planned = false,
): boolean {
  const order = attemptRunOrder(kind, syllables, planned);
  const ran = new Set<AttemptStage>();
  let at = 0;
  for (const stage of runs) {
    const matches = (index: number) => order[index] === stage && (ran.has(stage) || order.indexOf(stage) === index);
    while (at < order.length && !matches(at)) at++;
    if (at === order.length) return false;
    ran.add(stage);
    at++;
  }
  return ran.has("select_segments");
}
