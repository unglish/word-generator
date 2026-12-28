/**
 * Root engine contract. Built from its own config plus the shared
 * {@link RootPhonology}; engines never see the LanguageConfig.
 */
import type { RootRepairId, RootRepetitionPolicy, UnstressedRootNuclei } from "../config/language.js";
import type { PhonologySection } from "./config-sections.js";
import type { PlannedStress } from "./fitted-stress.js";
import type { Syllable, SyllableShapePlan, Word, WordGenerationContext } from "../types.js";
import type { RNG } from "../utils/random.js";
import type { NonBareMorphologyPlan } from "./morphology/plan.js";
import { alternateUnstressedRootNuclei, repairRootNuclei, repairStressedNuclei, type NucleusRepairPolicy } from "./nucleus-repair.js";
import {
  buildPhonotacticTables,
  type PhonotacticTables,
} from "./phonotactic-tables.js";
import type { RootEdgeLengths } from "./shape-planner.js";
import { applyStress, prepareRootStress, type RootStress } from "./root-stress.js";
import { runRootRepairs } from "./repair.js";
import { clearBannedSecondaryStress } from "./stress-repair.js";
import { traceStage, type TraceCollector } from "./trace.js";
import type { HarmonyGroup } from "./vowel-harmony.js";

export interface RootLengths {
  syllables: number;
  phonemes: number;
}

export interface RootTargets extends RootLengths {
  edges: RootEdgeLengths;
  /** Root syllables that must also be able to bear stress after affixation. */
  stressable?: ReadonlySet<number>;
  /** Vowel groups the root cannot take. Undefined stands for a root with only neutral vowels. */
  excludedGroups?: ReadonlySet<HarmonyGroup>;
}

export type EngineStage =
  | "select_segments"
  | "adjust_boundary"
  | "repair_vowel_hiatus"
  | "assign_stress"
  | "post_stress_repair";

export interface RootPhonology {
  tables: PhonotacticTables;
  stress: RootStress;
  nucleusRepair: NucleusRepairPolicy;
}

export function buildRootPhonology(phonology: PhonologySection): RootPhonology {
  const tables = buildPhonotacticTables(phonology);
  const stress = prepareRootStress(phonology.stress);
  return {
    tables,
    stress,
    nucleusRepair: {
      phonemes: tables.positionPhonemes.nucleus,
      requireNucleusWeights: phonology.requireNucleusWeights,
      stress,
      vowelHarmony: tables.vowelHarmony,
      ...tables.rimePolicy,
    },
  };
}

export interface RootRulesConfig {
  repairs: readonly RootRepairId[];
  unstressedRootNuclei?: UnstressedRootNuclei;
  rootRepetition?: RootRepetitionPolicy;
}

export interface RootRules extends RootPhonology, RootRulesConfig {}

export function rootRules(config: RootRulesConfig, phonology: RootPhonology): RootRules {
  return {
    ...phonology,
    repairs: [...config.repairs],
    unstressedRootNuclei: config.unstressedRootNuclei,
    rootRepetition: config.rootRepetition,
  };
}

export interface RootBuildInput {
  targets: RootTargets;
  affixes?: NonBareMorphologyPlan;
  streams(stage: EngineStage): RNG;
  wordStream(): RNG;
  trace?: TraceCollector;
}

export interface SyllableRootEngine {
  readonly id: string;
  sampleEdges(lengths: RootLengths, rand: RNG): RootEdgeLengths;
  planShape(targets: RootTargets, rand: RNG): readonly SyllableShapePlan[];
  buildRoot(plans: readonly SyllableShapePlan[], input: RootBuildInput): Syllable[];
}

export type RootEngine = SyllableRootEngine;

/** Apply the shared repairs and stress rules after either engine draws the sounds. */
export function finishLexicalRoot(
  word: Word,
  plans: readonly SyllableShapePlan[],
  input: RootBuildInput,
  rules: RootRules,
  planned?: PlannedStress,
): Syllable[] {
  const t = input.trace;
  runRootRepairs(word, rules.repairs, rules.tables, t);
  const context: WordGenerationContext = {
    rand: input.streams("assign_stress"),
    word,
    syllableCount: word.syllables.length,
    currSyllableIndex: word.syllables.length,
    targetPhonemeCount: input.targets.phonemes,
    syllablePlans: [...plans],
    trace: t,
  };
  traceStage(t, "applyStress", word, () => applyStress(context, rules.stress, planned));
  context.rand = input.streams("post_stress_repair");
  traceStage(t, "repairStressedNuclei", word, () =>
    repairStressedNuclei(context, rules.nucleusRepair),
  );
  traceStage(t, "repairNucleusWordPositions", word, () => {
    repairRootNuclei(context, rules.nucleusRepair);
    clearBannedSecondaryStress(context, rules.stress.nucleus);
  });
  const alternations = rules.unstressedRootNuclei;
  if (alternations && word.syllables.length > 1) {
    traceStage(t, "alternateUnstressedRootNuclei", word, () =>
      alternateUnstressedRootNuclei(context, rules.nucleusRepair, alternations, input.affixes),
    );
  }
  return word.syllables;
}
