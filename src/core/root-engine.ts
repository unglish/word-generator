/**
 * Root engine contract (#555 S2 / X1).
 *
 * An engine builds the lexical root: shape plan, segments, structural repairs,
 * stress and post-stress nucleus repairs. Each shipped engine is built from
 * its own config plus the generator's {@link RootPhonology}, which is built
 * once and shared with the pipeline. An engine never sees the language
 * config. The pipeline owns root targets, morphology, spelling and scoring.
 */
import {
  resolveStressRules,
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

/**
 * Legality tables and stress rules, built once per generator from its one
 * config. The engine and the pipeline read the same copy.
 */
export interface RootPhonology {
  tables: PhonotacticTables;
  stress: ResolvedStressRules;
  nucleusRepair: NucleusRepairPolicy;
}

/** Build the shared phonology from a phonotactics module and stress rules. */
export function buildRootPhonology(phonotactics: RootPhonotactics, stressRules: StressRules): RootPhonology {
  const tables = buildPhonotacticTables(phonotactics);
  const stress = resolveStressRules(stressRules);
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

/** Root repair and repetition settings both shipped engines' configs name. */
export interface RootRulesConfig {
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

/** The shared phonology plus an engine's repair and repetition settings. */
export interface RootRules extends RootPhonology, RootRulesConfig {}

/** The repetition policy that applies in `mode`, if any. */
export function repetitionForMode(
  policy: RootRepetitionPolicy | undefined,
  mode: GenerationMode,
): RootRepetitionPolicy | undefined {
  return policy?.mode === undefined || policy.mode === mode ? policy : undefined;
}

/**
 * Combine the shared phonology with an engine config's repair settings. The
 * repair list is copied so that a caller who mutates its array after
 * `createGenerator` cannot reorder repairs; the other settings are shared
 * references.
 */
export function rootRules(config: RootRulesConfig, phonology: RootPhonology): RootRules {
  return {
    ...phonology,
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
 * A root engine. `createGenerator` builds the one its config selects; the
 * planning and build contract is internal and may change as new engines
 * arrive.
 */
export interface SyllableRootEngine {
  /** Algorithm id, recorded in traces. */
  readonly id: string;
  /**
   * Interior shape planner. Draws only from plan_shape and honours defined
   * edges. Shipped engines use the shared planner with their own weights.
   */
  planShape(targets: RootTargets, rand: RNG): readonly SyllableShapePlan[];
  /** Returns the root's lexical form: targets.syllables syllables, stressed and repaired. */
  buildRoot(plans: readonly SyllableShapePlan[], input: RootBuildInput): Syllable[];
}

/** Consonant counts between successive nuclei, before any consonant belongs to a syllable. */
export interface InterludePlan {
  initialOnsetLength: number;
  interludeLengths: readonly number[];
  finalCodaLength: number;
}

export interface InterludeRootEngine {
  readonly id: string;
  planInterludes(targets: RootTargets, rand: RNG): InterludePlan;
  buildFromInterludes(plan: InterludePlan, input: RootBuildInput): Syllable[];
}

export type RootEngine = SyllableRootEngine | InterludeRootEngine;
/** Build a WordGenerationContext the shared stress/repair helpers can mutate. */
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
