export { planMorphology, resolvePlanForRoot } from "./plan.js";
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
  writeMorphology,
} from "./attach.js";
export type { PreparedMorphology } from "./attach.js";
