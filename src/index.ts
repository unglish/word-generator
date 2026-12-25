import { englishConfig } from "./config/english.js";
import { createGenerator, generatorFrom } from "./core/generate.js";
import { defaultRuntime } from "./default-runtime.js";
import * as phonemes from "./elements/phonemes.js";
import * as random from "./utils/random.js";

/** Words in American English. Other varieties: `createGenerator(config)`. */
const { generateWord, generateWords } = generatorFrom(defaultRuntime);

export { createGenerator, englishConfig, generateWord, generateWords };
export type { WordGenerator } from "./core/generate.js";
export type { FittedInflections } from "./core/morphology/inflections.js";
export type {
  AffixForm,
  AllomorphBoundaryPhoneme,
  MorphologyRealizationTrace,
  MorphologyWrittenPart,
  ResolvedAffix,
} from "./core/morphology/realization.js";
export type { LexicalForm, NucleusWordPositionWeights } from "./types.js";
export {
  DEFAULT_ROOT_REPAIRS,
  resolveAspirationRules,
  validateConfig,
} from "./config/language.js";
export type {
  AspirationRules,
  BySyllablePosition,
  FinalNucleusAlternation,
  FittedStressRules,
  GenerationWeights,
  HardLetterRespelling,
  LanguageConfig,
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
  SyllableStructureRules,
  UnstressedNucleusAlternation,
  UnstressedRootNuclei,
} from "./config/language.js";
export { validateJunction } from "./core/junction.js";
export type { SspViolation } from "./core/junction.js";
export { createDefaultRng, createSeededRng } from "./utils/random.js";
export type { RNG } from "./utils/random.js";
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
} from "./core/trace.js";
export { TraceCollector } from "./core/trace.js";
export type {
  BaseSpellingTrace,
  SpellingCell,
  SpellingCellOrigin,
  SpellingEdit,
  SpellingPhone,
  SpellingUnit,
} from "./core/base-spelling.js";
export {
  LEGACY_ENGLISH_IDENTITIES,
  observeCmuToken,
  observeWordIdentity,
  PHONEME_IDENTITY_CONTRACT,
  projectIdentityStress,
  projectLegacyArpabet,
} from "./phonology/identity.js";
export type {
  CmuTokenObservation,
  CoarseProjectionItem,
  IdentityEntry,
  IdentityObservationOptions,
  ObservedPhoneInput,
  ObservedWordInput,
  Recorded,
  SegmentObservation,
  StressObservation,
  WordIdentityObservation,
} from "./phonology/identity.js";
export {
  narrowIpaProfile,
  phonesFromWord,
  toNarrowIpa,
  toNarrowPhones,
  toNarrowPronunciation,
} from "./phonology/narrow-ipa.js";
export type {
  NarrowIpaOptions,
  NarrowIpaProfile,
  NarrowIpaProfileId,
  NarrowPhoneIn,
  NarrowPhoneOut,
  NarrowIpaRemap,
} from "./phonology/narrow-ipa.js";

export default {
  generateWord,
  random,
  phonemes,
};
