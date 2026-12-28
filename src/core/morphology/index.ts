export { chooseSecondSuffix, drawsSuffixes, planMorphology, resolvePlanForRoot } from "./plan.js";
export type {
  MorphologyPlan,
  PlannedMorphologySelection,
  ResolvedMorphologyPlan,
} from "./plan.js";
export {
  applyMorphology,
  attachRootWritten,
  changeRepairedVowel,
  matchesAffixHost,
  prepareMorphology,
  prepareSecondSuffix,
  settleOnSuffix,
  writeMorphology,
} from "./attach.js";
export type { PreparedMorphology } from "./attach.js";
