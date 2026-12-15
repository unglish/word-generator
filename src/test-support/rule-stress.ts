/**
 * Rule-based stress for test fixtures that exercise a primary, secondary or
 * rhythmic rule. The secondary, rhythmic and weight defaults are English's
 * hand-set rule values.
 *
 * Not part of the published build (excluded in tsconfig.json).
 */
import { englishConfig } from "../config/english.js";
import type {
  PrimaryStressRules, RhythmicStressRules, SecondaryStressRules, StressRules,
} from "../config/language.js";
import type { SyllableWeightPolicy } from "../core/syllable-weight.js";
import { ENGLISH_PARTIAL_QUANTITY_ANALYSIS } from "../elements/phonemes.js";

export const englishPartialQuantityWeight: SyllableWeightPolicy = {
  type: "moraic",
  analysis: ENGLISH_PARTIAL_QUANTITY_ANALYSIS,
  coda: "weight-by-position",
  unknown: "legacy-segment-count",
};

export const handSetSecondary: SecondaryStressRules = {
  enabled: true,
  probability: 32,
  heavyWeight: 70,
  lightWeight: 30,
  candidateWindow: "first-three",
  finalNucleusProbabilities: { "ɛ": 65, "æ": 65, "ʌ": 65, "ɑ": 65, "ɔ": 65 },
};

export const handSetRhythmic: RhythmicStressRules = {
  enabled: true,
  probability: 40,
  requireUnstressedNeighbors: true,
};

/** Stress rules with the given primary rule; `rest` replaces any other part. */
export function ruleStress(
  primary: PrimaryStressRules,
  rest: Partial<Omit<StressRules, "primary" | "fitted">> = {},
): StressRules {
  return {
    syllableWeight: { ...englishPartialQuantityWeight },
    primary,
    secondary: { ...handSetSecondary },
    rhythmic: { ...handSetRhythmic },
    nucleus: { ...englishConfig.pronunciation.stress.nucleus },
    ...rest,
  };
}
