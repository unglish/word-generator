/**
 * Root engine contract (#555 S2 / X1).
 *
 * An engine builds the lexical root: shape plan, segments, structural repairs,
 * stress and post-stress nucleus repairs. Each shipped engine is built from
 * its own named config; it never sees the pipeline's language config. The
 * pipeline owns root targets, morphology, spelling and scoring.
 */
import {
  resolveStressRules,
  validateRootRepairs,
  type RootRepairId,
  type RootRepetitionPolicy,
  type ResolvedStressRules,
  type StressRules,
  type UnstressedRootNuclei,
} from "../config/language.js";
import type { GenerationMode, Syllable, SyllableShapePlan, WordGenerationContext } from "../types.js";
import type { RNG } from "../utils/random.js";
import type { NonBareMorphologyPlan } from "./morphology/plan.js";
import type { NucleusRepairPolicy } from "./nucleus-repair.js";
import {
  buildPhonotacticTables,
  type PhonotacticTables,
  type RootPhonotactics,
} from "./phonotactic-tables.js";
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

/** Config fields that both shipped engines name for legality, stress and repairs. */
export interface RootRulesConfig {
  phonotactics: RootPhonotactics;
  stress: StressRules;
  /** Structural repairs to run before stress, in order. */
  repairs: readonly RootRepairId[];
  /** Weak-vowel alternation in unstressed root syllables. */
  unstressedRootNuclei?: UnstressedRootNuclei;
  /**
   * Penalties for repeated nuclei and codas while drawing a root, and the
   * coda-initial sounds they spare. A policy with a `mode` applies only there.
   */
  rootRepetition?: RootRepetitionPolicy;
}

/** Tables and policies an engine derives from its own config. */
export interface RootRules {
  tables: PhonotacticTables;
  stress: ResolvedStressRules;
  nucleusRepair: NucleusRepairPolicy;
  /** Repairs this engine runs, in order. */
  repairs: readonly RootRepairId[];
  unstressedRootNuclei?: UnstressedRootNuclei;
  rootRepetition?: RootRepetitionPolicy;
}

/** The repetition policy that applies in `mode`, if any. */
export function repetitionForMode(
  policy: RootRepetitionPolicy | undefined,
  mode: GenerationMode,
): RootRepetitionPolicy | undefined {
  return policy?.mode === undefined || policy.mode === mode ? policy : undefined;
}

/** Build the shared root tables and policies from an engine config. */
export function buildRootRules(config: RootRulesConfig): RootRules {
  validateRootRepairs(config.repairs);
  const tables = buildPhonotacticTables(config.phonotactics);
  const stress = resolveStressRules(config.stress);
  return {
    tables,
    stress,
    nucleusRepair: {
      phonemes: tables.positionPhonemes.nucleus,
      stress,
      ...tables.nucleusRepair,
    },
    repairs: [...config.repairs],
    unstressedRootNuclei: config.unstressedRootNuclei,
    rootRepetition: config.rootRepetition,
  };
}

export interface RootBuildInput {
  mode: GenerationMode;
  targets: RootTargets;
  affixes?: NonBareMorphologyPlan;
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

/**
 * A root engine. Build one with `createJointRimeOnsetEngine` or
 * `createLegacyWeightedEngine`; the planning and build contract is internal
 * and may change as new engines arrive.
 */
export interface RootEngine {
  /** Algorithm id, recorded in traces. */
  readonly id: string;
  /** Name of the config this engine was built from. Metadata only. */
  readonly name?: string;
  /**
   * Interior shape planner. Draws only from plan_shape and honours defined
   * edges. Shipped engines use the shared planner with their own weights.
   */
  planShape(targets: RootTargets, rand: RNG): readonly SyllableShapePlan[];
  /** Returns the root's lexical form: targets.syllables syllables, stressed and repaired. */
  buildRoot(plans: readonly SyllableShapePlan[], input: RootBuildInput): Syllable[];
}

/** Build a WordGenerationContext the shared stress/repair helpers can mutate. */
export function engineWordContext(
  syllables: Syllable[],
  input: RootBuildInput,
  plans: readonly SyllableShapePlan[],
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
    syllablePlans: [...plans],
    trace: input.trace,
  };
}
