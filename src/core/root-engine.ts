/**
 * Root engine contract (#555 S2 / X1).
 *
 * An engine builds the lexical root: segments, structural repairs, stress and
 * post-stress nucleus repairs. The pipeline owns planning targets, morphology
 * preview, spelling and scoring.
 */
import type { RootRepetitionPolicy, ResolvedStressRules } from "../config/language.js";
import type { GenerationMode, Syllable, SyllableShapePlan, WordGenerationContext } from "../types.js";
import type { RNG } from "../utils/random.js";
import type { NonBareMorphologyPlan } from "./morphology/plan.js";
import type { NucleusRepairPolicy } from "./nucleus-repair.js";
import type { PhonotacticTables } from "./phonotactic-tables.js";
import type { RootEdgeLengths } from "./shape-planner.js";
import type { TraceCollector } from "./trace.js";

/** Word-level targets, drawn once per word in set_constraints and fixed across retries. */
export interface RootTargets {
  syllables: number;
  phonemes: number;
  /** Root-initial onset and root-final coda lengths; undefined when the variety has no profile. */
  edges: RootEdgeLengths;
}

/** Stages an engine may draw from on one attempt. */
export type EngineStage =
  | "select_segments"
  | "adjust_boundary"
  | "repair_vowel_hiatus"
  | "assign_stress"
  | "post_stress_repair";

/** Structural repairs a variety asks its engine to run, in order. */
export type RepairId =
  | "repairClusters"
  | "repairFinalCoda"
  | "repairClusterShape"
  | "repairHAfterBackVowel";

export const ENGLISH_REPAIRS: readonly RepairId[] = [
  "repairClusters",
  "repairFinalCoda",
  "repairClusterShape",
  "repairHAfterBackVowel",
] as const;

/** What a variety hands an engine factory. */
export interface VarietyRules {
  tables: PhonotacticTables;
  stress: ResolvedStressRules;
  nucleusRepair: NucleusRepairPolicy;
  /** Repairs this variety runs, in order. An engine's duty covers only these. */
  repairs: readonly RepairId[];
}

export interface RootBuildInput {
  mode: GenerationMode;
  targets: RootTargets;
  affixes?: NonBareMorphologyPlan;
  rootRepetition?: RootRepetitionPolicy;
  /** Only this attempt's engine streams. */
  streams(stage: EngineStage): RNG;
  /**
   * Per-word engine stream (`engine_word`). Fixed across retries so templates
   * drawn here cannot be reweighted through length selection. Legacy does not
   * draw from it.
   */
  wordStream(): RNG;
  trace?: TraceCollector;
}

export interface RootEngine {
  readonly id: string;
  /**
   * Optional interior planner. Default: the shared planner (today's
   * distributePhonemes). Draws only from plan_shape and honours defined edges.
   */
  planShape?(targets: RootTargets, rand: RNG): readonly SyllableShapePlan[];
  /** Returns the root's lexical form: targets.syllables syllables, stressed and repaired. */
  buildRoot(plans: readonly SyllableShapePlan[], input: RootBuildInput): Syllable[];
}

export type RootEngineFactory = (rules: VarietyRules) => RootEngine;

/** Build a WordGenerationContext the shared stress/repair helpers can mutate. */
export function engineWordContext(
  syllables: Syllable[],
  input: RootBuildInput,
  plans: readonly SyllableShapePlan[],
  rand: RNG,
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
    rootRepetition: input.rootRepetition,
    targetPhonemeCount: input.targets.phonemes,
    syllablePlans: [...plans],
    trace: input.trace,
  };
}
