/**
 * Root engine contract. Built from its own config plus the shared
 * {@link RootPhonology}; engines never see the LanguageConfig.
 */
import {
  resolveStressNucleusRules,
  type RootRepairId,
  type RootRepetitionPolicy,
  type UnstressedRootNuclei,
} from "../config/language.js";
import type { PhonologySection } from "./config-sections.js";
import { prepareFittedStress, type ResolvedFittedStress } from "./fitted-stress.js";
import type { Syllable, SyllableShapePlan, WordGenerationContext } from "../types.js";
import type { RNG } from "../utils/random.js";
import type { NonBareMorphologyPlan } from "./morphology/plan.js";
import type { NucleusRepairPolicy } from "./nucleus-repair.js";
import {
  buildPhonotacticTables,
  type PhonotacticTables,
} from "./phonotactic-tables.js";
import type { RootEdgeLengths } from "./shape-planner.js";
import type { TraceCollector } from "./trace.js";

export interface RootLengths {
  syllables: number;
  phonemes: number;
}

export interface RootTargets extends RootLengths {
  edges: RootEdgeLengths;
}

export type EngineStage =
  | "select_segments"
  | "adjust_boundary"
  | "repair_vowel_hiatus"
  | "assign_stress"
  | "post_stress_repair";

export interface RootPhonology {
  tables: PhonotacticTables;
  stress: ResolvedFittedStress;
  nucleusRepair: NucleusRepairPolicy;
}

export function buildRootPhonology(phonology: PhonologySection): RootPhonology {
  const tables = buildPhonotacticTables(phonology);
  const stress: ResolvedFittedStress = {
    fitted: prepareFittedStress(phonology.stress.fitted),
    nucleus: resolveStressNucleusRules(phonology.stress.nucleus),
  };
  return {
    tables,
    stress,
    nucleusRepair: {
      phonemes: tables.positionPhonemes.nucleus,
      stress,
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

export function engineWordContext(
  syllables: Syllable[],
  input: RootBuildInput,
  plans: readonly SyllableShapePlan[] | undefined,
  rand: RNG,
  rootRepetition: RootRepetitionPolicy | undefined,
): WordGenerationContext {
  return {
    rand,
    word: {
      syllables,
      pronunciation: "",
      written: { clean: "", hyphenated: "" },
    },
    syllableCount: syllables.length,
    currSyllableIndex: syllables.length,
    rootRepetition,
    targetPhonemeCount: input.targets.phonemes,
    syllablePlans: plans && [...plans],
    trace: input.trace,
  };
}
