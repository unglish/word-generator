import { generateWord } from "./core/generate.js";
import * as phonemes from "./elements/phonemes.js";
import * as graphemes from "./elements/graphemes/index.js";
import * as random from "./utils/random.js";

export { createGenerator, generateWord, generateWords } from "./core/generate.js";
export type { WordGenerator, GeneratorOptions } from "./core/generate.js";
export { createJointRimeOnsetEngine } from "./core/engines/joint-rime-onset.js";
export type { JointRimeOnsetConfig } from "./core/engines/joint-rime-onset.js";
export { createLegacyWeightedEngine } from "./core/engines/legacy-weighted-factory.js";
export type { LegacyWeightedConfig } from "./core/engines/legacy-weighted-factory.js";
export type { LegacyGenerationWeights } from "./core/legacy-weighted.js";
export type { FittedEngineTables, FittedPos, FittedWeightedOutcome } from "./core/engines/fitted-data.js";
export type { RootEngine, RootTargets, RootBuildInput, RootRulesConfig, EngineStage } from "./core/root-engine.js";
export { buildClusterHardBans } from "./core/phonotactic-tables.js";
export type { RootPhonotactics, ClusterHardBans, ClusterKey } from "./core/phonotactic-tables.js";
export type { RootShapeWeights, RootEdgeLengths } from "./core/shape-planner.js";
export type { BoundaryDropPolicy } from "./core/segment-boundaries.js";
export { englishJointRimeOnset, englishLegacyWeighted } from "./config/english-root-engines.js";
export * as englishRoots from "./config/english-roots.js";
export type { AffixForm, AllomorphBoundaryPhoneme, ResolvedAffix, MorphologyWrittenPart, MorphologyRealizationTrace } from "./core/morphology/realization.js";
export type { GenerationMode, NucleusWordPositionWeights } from "./types.js";
export type { LexicalForm } from "./types.js";
export {
  DEFAULT_ROOT_REPAIRS,
  resolveStressRules,
  resolveAspirationRules,
  validateConfig,
} from "./config/language.js";
export type {
  LanguageConfig,
  RootRepairId,
  DoublingConfig,
  DoublingRealization,
  MedialClosureSpelling,
  MedialOnsetDoubling,
  BySyllablePosition,
  ClusterConstraint,
  ClusterLimits,
  ClusterWeights,
  CodaConstraints,
  HiatusPolicy,
  SonorityConstraints,
  SonorityHierarchy,
  SyllableStructureRules,
  StressRules,
  AspirationRules,
  PronunciationConfig,
  GenerationWeights,
  RootRepetitionPolicy,
  UnstressedRootNuclei,
  UnstressedNucleusAlternation,
  PhonemeLengthWeights,
  PhonemeToSyllableWeights,
  HardLetterRespelling,
  LetterContextRespelling,
} from "./config/language.js";
export { validateJunction } from "./core/junction.js";
export type { SspViolation } from "./core/junction.js";
export type { OTStressConfig, OTConstraint, ConstraintWeight } from "./core/ot-stress.js";
export type { NuclearQuantity, SyllableWeightPolicy, SyllableWeightAnalysis, NuclearQuantityObservation, StressWeightTrace } from "./core/syllable-weight.js";
export { analyzeSyllableWeight, analyzeWordWeight } from "./core/syllable-weight.js";
export { englishConfig } from "./config/english.js";
export { createSeededRng, createDefaultRng } from "./utils/random.js";
export type { RNG } from "./utils/random.js";
export type {
  WordTrace,
  SelectionTrace,
  AttemptLengths,
  PrunedAttemptLengths,
  StageSnapshot,
  SyllableSnapshot,
  GraphemeTrace,
  GraphemeRespelling,
  GraphemeLetterRespelling,
  DoublingTrace,
  RepairTrace,
  NucleusReplacementTrace,
  MorphologyTrace,
  MorphHiatusDecisionTrace,
  StructuralTrace,
  TraceLink,
  OrthographyCharOwner,
  OrthographyUnitTrace,
  OrthographyTrace,
  OrthographySource,
  RandomStreamTrace,
} from "./core/trace.js";
export { TraceCollector } from "./core/trace.js";

/**
 * The word-generator public API.
 *
 * For custom language configs, use the named export {@link createGenerator}:
 * ```ts
 * import { createGenerator, englishConfig } from "word-generator";
 * const gen = createGenerator(englishConfig);
 * const word = gen.generateWord();
 * ```
 *
 * @example
 * ```ts
 * import wordGenerator from "word-generator";
 *
 * // Generate a random word
 * const word = wordGenerator.generateWord();
 * console.log(word.written.clean); // e.g. "brintle"
 *
 * // Generate a deterministic word with a seed
 * const seeded = wordGenerator.generateWord({ seed: 42 });
 *
 * // Inspect available phonemes
 * console.log(wordGenerator.phonemes.phonemes.length);
 * ```
 */
export default {
  /**
   * Generate a single random word using the default English config.
   *
   * @example
   * ```ts
   * const word = wordGenerator.generateWord();
   * console.log(word.written.clean);
   * ```
   */
  generateWord,

  /**
   * Random-number utilities used internally by the generator.
   */
  random,

  /**
   * The phoneme inventory and related lookup tables (onset/coda/nucleus maps,
   * sonority levels, invalid cluster patterns, etc.).
   */
  phonemes,

  /**
   * The grapheme inventory — spelling representations for each phoneme,
   * with positional frequency data.
   */
  graphemes,
};

export type { BaseSpellingTrace, SpellingPhone, SpellingUnit, SpellingCell, SpellingCellOrigin, SpellingEdit } from "./core/base-spelling.js";

export {
  PHONEME_IDENTITY_CONTRACT, LEGACY_ENGLISH_IDENTITIES, observeWordIdentity,
  projectLegacyArpabet, projectIdentityStress, observeCmuToken,
} from "./phonology/identity.js";
export type {
  IdentityEntry, ObservedPhoneInput, ObservedWordInput, IdentityObservationOptions,
  Recorded, StressObservation, SegmentObservation, WordIdentityObservation,
  CoarseProjectionItem, CmuTokenObservation,
} from "./phonology/identity.js";
export {
  narrowIpaProfile, phonesFromWord, toNarrowIpa, toNarrowPhones, toNarrowPronunciation,
} from "./phonology/narrow-ipa.js";
export type {
  NarrowIpaProfileId, NarrowIpaOptions, NarrowPhoneIn, NarrowPhoneOut,
  NarrowIpaRemap, NarrowIpaProfile,
} from "./phonology/narrow-ipa.js";
export type { GraphemeReading } from "./types.js";
export type { SpellingBudgetOutcome, SpellingBudgetMeasurement, SpellingBudgetValues, SpellingBudgetRefusal, SpellingCoverageCertificate, SpellingChoiceLicense, SpellingUnitReplacement } from "./core/spelling-coverage-types.js";
