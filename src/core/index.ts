import { junctionSonority } from "./config-sections.js";
import { validateJunction as checkJunction } from "./junction.js";
import type { LanguageConfig } from "../config/language.js";
import type { Phoneme } from "../types.js";

export { createGenerator } from "./generate.js";
export type { WordGenerator } from "./generate.js";
export type { FittedInflections } from "./morphology/inflections.js";
export type {
  AffixForm,
  AllomorphBoundaryPhoneme,
  MorphologyRealizationTrace,
  MorphologyWrittenPart,
  ResolvedAffix,
} from "./morphology/realization.js";
export type {
  LexicalForm,
  NucleusWordPositionWeights,
  Phoneme,
  Syllable,
  Word,
  WordGenerationOptions,
  WrittenForm,
} from "../types.js";
export {
  DEFAULT_ROOT_REPAIRS,
  resolveAspirationRules,
  validateConfig,
} from "../config/language.js";
export type {
  AspirationRules,
  BySyllablePosition,
  ConsonantRules,
  VowelHarmonyRules,
  FinalNucleusAlternation,
  FittedSpellingConfig,
  FittedStressRules,
  GenerationWeights,
  HardLetterRespelling,
  LanguageConfig,
  MorphologyConfig,
  PhonologyConfig,
  RootConfig,
  TargetsConfig,
  SpellingConfig,
  LetterContextRespelling,
  MedialCodaDrop,
  MedialOnsetAlternation,
  OpenFinalNucleusReplacement,
  PhonemeLengthWeights,
  PhonemeToSyllableWeights,
  PronunciationConfig,
  RootRepairId,
  RootRepetitionPolicy,
  SonorityHierarchy,
  StressedRootOpening,
  StressNucleusRules,
  StressRule,
  StressRules,
  SyllableStructureRules,
  UnstressedNucleusAlternation,
  UnstressedRootNuclei,
} from "../config/language.js";
export function validateJunction(coda: Phoneme[], onset: Phoneme[], config: LanguageConfig): boolean {
  return checkJunction(coda, onset, junctionSonority(config));
}
export type { SspViolation } from "./junction.js";
export { createDefaultRng, createSeededRng } from "../utils/random.js";
export type { RNG } from "../utils/random.js";
export type {
  AttemptLengths,
  FittedStressTrace,
  GraphemeTrace,
  HostRedrawTrace,
  InflectionTrace,
  MorphHiatusDecisionTrace,
  MorphologyTrace,
  NucleusReplacementTrace,
  PrunedAttemptLengths,
  RandomStreamTrace,
  RepairTrace,
  SelectionTrace,
  StageSnapshot,
  StructuralTrace,
  SyllableSnapshot,
  WordTrace,
} from "./trace.js";
export { TraceCollector } from "./trace.js";
export type {
  BaseSpellingTrace,
  SpellingCell,
  SpellingCellOrigin,
  SpellingEdit,
  SpellingPhone,
  SpellingUnit,
} from "./base-spelling.js";
