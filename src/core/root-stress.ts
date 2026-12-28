import {
  resolveStressNucleusRules, type StressNucleusRules, type StressRule, type StressRules,
} from "../config/language.js";
import type { WordGenerationContext } from "../types.js";
import {
  drawFittedStress, markStress, prepareFittedStress, type PlannedStress, type ResolvedFittedStress,
} from "./fitted-stress.js";

export type RootStress =
  | (ResolvedFittedStress & { readonly rule?: never })
  | { readonly rule: StressRule; readonly fitted?: never; readonly nucleus: StressNucleusRules };

export function prepareRootStress(stress: StressRules): RootStress {
  const nucleus = resolveStressNucleusRules(stress.nucleus);
  return stress.rule === undefined
    ? { fitted: prepareFittedStress(stress.fitted), nucleus }
    : { rule: stress.rule, nucleus };
}

/** The sound search and the later stress mark must agree, including on a one-syllable root. */
function primaryIndex(rule: StressRule, count: number): number | undefined {
  switch (rule) {
  case "first": return 0;
  case "last": return count - 1;
  case "penultimate": return Math.max(0, count - 2);
  case "none": return undefined;
  }
}

/** Positions where a primary may fall. An empty set means the root needs no primary. */
export function primaryPositionsFor(stress: RootStress): (count: number) => ReadonlySet<number> {
  if (stress.rule !== undefined) {
    return count => {
      const index = primaryIndex(stress.rule, count);
      return new Set(index === undefined ? [] : [index]);
    };
  }
  const positions = new Map<number, Set<number>>([[1, new Set([0])]]);
  for (const [length, patterns] of stress.fitted.patterns) {
    positions.set(length, new Set(patterns.map(p => p.primaryIndex)));
  }
  return count => {
    const allowed = positions.get(count);
    if (!allowed) throw new Error(`The fitted stress table has no pattern for a ${count}-syllable root`);
    return allowed;
  };
}

/** Fixed rules take no random draw. Fitted stress can be planned before sounds or drawn after them. */
export function applyStress(context: WordGenerationContext, stress: RootStress, planned?: PlannedStress): void {
  const syllables = context.word.syllables;
  if (stress.rule !== undefined) {
    const index = primaryIndex(stress.rule, syllables.length);
    if (index !== undefined) syllables[index].stress = "ˈ";
    if (context.trace) context.trace.stressRule = stress.rule;
    return;
  }
  if (planned && planned.levels.length !== syllables.length) {
    throw new Error(`A ${planned.levels.length}-syllable stress plan cannot stress a ${syllables.length}-syllable root`);
  }
  if (syllables.length <= 1) {
    if (syllables.length === 1) syllables[0].stress = "ˈ";
    return;
  }
  const { pattern, levels, probability } = planned ?? drawFittedStress(stress, syllables, context.rand);
  markStress(syllables, levels);
  if (context.trace) {
    context.trace.fittedStress = planned ? { pattern, probability, planned: true } : { pattern, probability };
  }
}
