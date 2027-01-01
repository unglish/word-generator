import { inventorySonorityLevels, type SonorityHierarchy } from "../utils/sonority.js";
import { matchesPhoneme, type PhonemeSelector } from "../utils/phonemes.js";
import {
  DEFAULT_ROOT_ENGINE_ID,
  DEFAULT_WRITER_ID,
  DIRECT_WRITER_ID,
  NO_WRITER_ID,
  FITTED_PAIR_TRIGRAM_WRITER_ID,
  JOINT_RIME_ONSET_ENGINE_ID,
  PHONOTACTICS_ENGINE_ID,
} from "./builtin-ids.js";
import { assertOptionalObjectSetting, optionalSetting } from "./optional-setting.js";
import { MAX_FORCED_SYLLABLE_COUNT } from "../core/length-semantics.js";
import type { MorphologyTemplate, Phoneme } from "../types.js";
import { validateFittedRoots, type FittedEngineTables } from "../core/engines/fitted-data.js";
import { validateFittedStressTable } from "../core/fitted-stress.js";
import { validateInflections, type FittedInflections } from "../core/morphology/inflections.js";
import { validateFittedSuffixes, type FittedSuffixes } from "../core/morphology/suffix-choice.js";
import type { FittedStressTable } from "../core/fitted-stress-data.js";
import { fallbackForUnseenSounds, validateFittedSpellings, type FittedSpellings } from "../core/writers/fitted-tables.js";
import type { InitialSpelling } from "../core/writers/initial-spelling.js";

export type { SonorityHierarchy } from "../utils/sonority.js";

export const DEFAULT_ROOT_REPAIRS = Object.freeze([
  "repairClusters",
  "repairFinalCoda",
  "repairClusterShape",
  "repairHAfterBackVowel",
] as const);

export type RootRepairId = (typeof DEFAULT_ROOT_REPAIRS)[number];
export type BySyllablePosition<T> = { onset: T; nucleus: T; coda: T };
export type MannerOfArticulation = Phoneme["mannerOfArticulation"];
export type PlaceOfArticulation = Phoneme["placeOfArticulation"];
export type PhonemeLengthWeights = [number, number][];
export type PhonemeToSyllableWeights = Record<number, [number, number][]>;
export type SyllableIndexClass = "initial" | "medial" | "final";
export type SyllableStressLevel = "primary" | "secondary" | "unstressed";
export type FinalERole = "silent" | "softening" | "vowel" | "rhotic";

export interface BoundaryPhonemeSelector {
  sounds?: string[];
  manner?: MannerOfArticulation[];
  place?: PlaceOfArticulation[];
  voiced?: boolean;
}

export interface BoundaryPairRelation {
  place?: "same" | "different";
  voiced?: "same" | "different";
}

export interface BoundaryClusterConstraintRule {
  mode: "ban" | "allow-only";
  coda: BoundaryPhonemeSelector;
  onset: BoundaryPhonemeSelector;
  relation?: BoundaryPairRelation;
  except?: [string, string][];
}

export interface ClusterConstraint {
  banned?: [string, string][];
  rules?: BoundaryClusterConstraintRule[];
  repair: "drop-coda" | "drop-onset";
}

export interface CodaConstraints {
  allowedFinal?: string[];
  bannedCodas?: string[];
  voicingAgreement?: boolean;
  homorganicNasalStop?: boolean;
  /**
   * Sounds that a nucleus never has in its coda. With `followingOnset`, it only never has them right
   * after it: first in its coda or, if it has none, first in the next root syllable.
   */
  bannedNucleusCodaCombinations?: Array<{ nucleus: string[]; coda: string[]; followingOnset?: boolean }>;
  bannedOnsetRimeCombinations?: Array<{ onsetFinal: string[]; nucleus?: string[]; coda?: string[] }>;
  /**
   * For each of these whole onsets in a root, the only nuclei allowed and the coda sounds banned.
   * With `after`, the onset can only follow a syllable with one of these nuclei and last coda sounds.
   */
  wholeOnsetRimes?: Array<{
    onsets: string[][];
    nuclei: string[];
    bannedCoda?: string[];
    after?: { nuclei: string[]; codaFinal: string[] };
  }>;
}

export interface ClusterLimits {
  maxOnset: number;
  maxCoda: number;
  codaAppendants?: string[];
  /** Allowed onset clusters of two or more sounds. Single sounds bypass this list. */
  attestedOnsets?: string[][];
  attestedCodas?: string[][];
}

/** Additional filters for consonants. A language opts into each check independently. */
export interface ConsonantRules {
  avoidClusterRepetition?: boolean;
  onsetSonority?: boolean;
  codaSonority?: boolean;
  junctionSonority?: boolean;
  junctionArticulation?: boolean;
}

const CONSONANT_RULE_KEYS = [
  "avoidClusterRepetition", "onsetSonority", "codaSonority", "junctionSonority", "junctionArticulation",
] as const;

/** Materialize even non-enumerable settings before copying or sending them to a worker. */
export function resolveConsonantRules(phonology: PhonologyConfig): ConsonantRules | undefined {
  const rules = optionalSetting(phonology, "consonantRules");
  if (!rules) return;
  return Object.fromEntries(CONSONANT_RULE_KEYS.map(key => [key, optionalSetting(rules, key)]));
}

/**
 * Vowel groups that a root never mixes. A suffix changes its vowels to the root's group.
 * Prefixes and vowels outside every group stay as they are.
 */
export interface VowelHarmonyRules {
  /** Counterparts share a position: `[["a", "o"], ["æ", "ø"]]` pairs /a/ with /æ/ and /o/ with /ø/. */
  groups: readonly (readonly string[])[];
}

/** Read the groups through a getter before copying them. */
export function resolveVowelHarmony(phonology: PhonologyConfig): VowelHarmonyRules | undefined {
  const rules = optionalSetting(phonology, "vowelHarmony");
  return rules && { groups: rules.groups };
}

export interface SonorityConstraints {
  /**
   * Sounds that may break the sonority order: at a syllable join, as in *mon.ster*,
   * and before a voiceless stop when `clusterLimits` lists no onsets.
   */
  exempt?: string[];
}

export interface SyllableStructureRules {
  maxOnsetLength: number;
  maxCodaLength: number;
  maxNucleusLength: number;
}

export interface RootFinalCodaProfile {
  counts: Readonly<Record<string, number>>;
  lengths: Readonly<Record<number, Readonly<Record<number, readonly (readonly [number, number])[]>>>>;
}

type OnsetLengthWeights = readonly (readonly [length: number, weight: number])[];
export type RootInitialOnsetLengths = Readonly<Record<number, Readonly<Record<number, Readonly<Record<number, OnsetLengthWeights>>>>>>;

export interface GenerationWeights {
  onsetLength: {
    rootInitial?: RootInitialOnsetLengths;
    monosyllabic: [number, number][];
    followingNucleus: [number, number][];
    default: [number, number][];
    long?: [number, number][];
  };
  codaLength: {
    rootFinal?: RootFinalCodaProfile;
    monosyllabic: Record<number, [number, number][]>;
    monosyllabicDefault: [number, number][];
    polysyllabicNonzero: [number, number][];
    zeroWeightEndOfWord: number;
    zeroWeightMidWord: number;
  };
  boundaryPolicy: { equalSonorityDrop: number; risingCodaDrop: number };
}

/**
 * Root counts by syllable count, then by the consonants between the first and
 * last vowels, then by which vowels directly follow another. A pair is named by
 * its second vowel's syllable index: `"1,3"` in a four-syllable root, `""` for none.
 */
export type RootVowelPairs = Readonly<Record<number, Readonly<Record<number, Readonly<Record<string, number>>>>>>;

export interface HiatusPolicy {
  /**
   * How often the shape planner refuses to leave a boundary without a consonant.
   * With `vowelPairs`, this covers only the boundaries that table did not choose.
   */
  planGuardProbability: number;
  postVowelGlideMultiplier: number;
  /** Onsets inserted between two vowels that no `vowelPairs` draw put together. */
  fallbackBridgeOnsets: [string, number][];
  /** Plan two vowels in a row at these rates. Without it, only the guard and the bridge apply. */
  vowelPairs?: RootVowelPairs;
}

export interface RootRepetitionPolicy {
  minimumNucleusSyllables?: number;
  tripleNucleusMultiplier?: number;
  matchingCodaMultiplier?: number;
  matchingCodaOverrides?: Readonly<Record<string, number>>;
  preserveCodaInitials?: readonly string[];
}

export interface MedialCodaDrop {
  readonly coda: readonly string[];
  readonly onsetInitial: string;
  readonly keepBefore: readonly (readonly string[])[];
  readonly probability: number;
}

/** A single onset sound that a root loses after an open syllable with one of these vowels. */
export interface MedialOnsetDrop {
  readonly onset: string;
  readonly afterOpen: readonly string[];
}

export interface MedialOnsetAlternation {
  readonly coda: readonly string[];
  readonly source: string;
  readonly target: string;
  readonly rimes: readonly (readonly [string, ...string[]])[];
}

export interface UnstressedNucleusAlternation {
  readonly source: string;
  readonly target: string;
  readonly probability: number;
}

export interface FinalNucleusAlternation extends UnstressedNucleusAlternation {
  readonly coda: readonly string[];
  readonly preserveAfter?: readonly string[];
  readonly beforeNeutralSuffix?: boolean;
}

export interface UnstressedRootNuclei {
  readonly initial: readonly UnstressedNucleusAlternation[];
  readonly final: readonly UnstressedNucleusAlternation[];
  readonly finalByCoda?: readonly FinalNucleusAlternation[];
  readonly preserveCodaInitials?: readonly string[];
}

export interface StressNucleusRules {
  stressedNucleusBan?: string[];
  secondaryStressBan?: string[];
}

export interface FittedStressRules {
  rule?: never;
  fitted: FittedStressTable;
  nucleus: StressNucleusRules;
}

const STRESS_RULES = ["first", "last", "penultimate", "none"] as const;
export type StressRule = typeof STRESS_RULES[number];

/** Choose one root stress rule or supply the counts for a fitted draw. */
export type StressRules = FittedStressRules | {
  rule: StressRule;
  fitted?: never;
  nucleus?: StressNucleusRules;
};

export interface AspirationTargetSelector {
  segment: "onset" | "nucleus" | "coda";
  index?: number;
  sounds?: string[];
  manner?: MannerOfArticulation[];
  place?: PlaceOfArticulation[];
  voiced?: boolean;
}

export interface AspirationPredicate {
  wordInitial?: boolean;
  stressed?: boolean;
  postStressed?: boolean;
  syllableIndexClass?: SyllableIndexClass;
  previousCodaSounds?: string[];
}

export interface AspirationRule {
  id: string;
  when: AspirationPredicate;
  probability: number;
}

export interface AspirationRules {
  enabled: boolean;
  targets: AspirationTargetSelector[];
  rules: AspirationRule[];
  fallbackProbability: number;
}

export type ResolvedAspirationRules = AspirationRules;

export interface VowelReductionCodaModifier {
  sounds?: string[];
  manner?: MannerOfArticulation[];
  place?: PlaceOfArticulation[];
  voiced?: boolean;
  multiplier: number;
}

export interface VowelReductionRule {
  source: string;
  target: string;
  probability: number;
  finalProbability?: number;
  codaModifiers?: VowelReductionCodaModifier[];
}

export interface VowelReductionConfig {
  enabled: boolean;
  rules: VowelReductionRule[];
  reduceSecondaryStress: boolean;
  secondaryStressProbability?: number;
  positionalModifiers?: { wordInitial?: number; wordMedial?: number; wordFinal?: number };
}

export interface StressedRootOpening {
  readonly letter: string;
  readonly following: string;
  readonly source: string;
  readonly target: string;
}

export interface PronunciationConfig {
  stressedRootOpening?: StressedRootOpening;
  rootRepetition?: { minimumNucleusSyllables?: number; tripleReductionMultiplier?: number };
  /** Omit or disable to leave consonants as the language specified them. */
  aspiration?: AspirationRules | { enabled: false; targets?: never; rules?: never; fallbackProbability?: never };
  vowelReduction?: VowelReductionConfig;
  /**
   * Sounds at the end of a syllable that are spoken only before a vowel. A
   * British config lists "r": *car* is KAH, but *starry* keeps it.
   * `Word.lexical`, which the spelling reads, keeps them everywhere.
   */
  prevocalicOnly?: readonly string[];
}

export interface HardLetterRespelling {
  name: string;
  phoneme: string;
  letter: string;
  softBefore: string[];
}

export interface LetterContextRespelling {
  name: string;
  phoneme: string;
  forms: string[];
  hardBefore: string[];
  /**
   * Sounds the forms also misread before, however those are spelled, unless
   * that sound and one more end the root: English spells "KYOO" with qu only
   * in *queue*.
   */
  hardBeforeSounds?: string[];
  /** Letters the forms misread before only where that letter alone ends the root: *cute*, not *cut*. */
  hardBeforeLast?: string[];
  /** Sounds the forms misread before, however those are spelled, only where a consonant sound comes before the forms: *accurate*, not *ackyourate*. */
  hardAfterConsonantBefore?: string[];
  /** The only sounds the forms read right before. They misread before every other sound and at the root's end: *exceed*, not *extudes* for "ek-TOODZ". */
  hardExceptBeforeSounds?: string[];
  atRootEnd?: boolean;
}

export interface WrittenFormConstraints {
  oneLetterWords?: { phoneme: string; letter: string; share: number }[];
  /** Spellings a root may start with only where the word starts too: an x for "z", as in *xylophone*. */
  wordStartOnly?: readonly { readonly letters: string; readonly sound: string }[];
  /** Rare ways to spell a root's first sound, such as the gn of *gnome*, and how far to hold them back. */
  initialSpellings?: readonly InitialSpelling[];
  /** Skip the consonant-letter cap after affix attachment. */
  policy?: "preserve-phones";
  /** Max consecutive raw consonant letters allowed on affixed words. */
  maxConsonantLetters?: number;
  hardLetters?: HardLetterRespelling[];
  letterContexts?: LetterContextRespelling[];
}

export interface AffixSyllable {
  onset: string[];
  nucleus: string[];
  coda: string[];
  stress?: "secondary";
}

export interface BoundarySyllableCondition {
  stress?: readonly SyllableStressLevel[];
  nucleus?: PhonemeSelector;
  coda?: PhonemeSelector;
}

export interface BoundaryTransform {
  name: string;
  match: RegExp;
  replace: string;
  blockedBy?: string[];
  boundarySyllable?: readonly BoundarySyllableCondition[];
  finalE?: readonly FinalERole[];
  affixMatch?: RegExp;
  affixWritten?: string;
}

export interface PhonologicalCondition {
  position: "preceding" | "following";
  sounds?: string[];
  voiced?: boolean;
  manner?: string[];
  place?: string[];
}

interface AllomorphVariantBase {
  phonemes: string[];
  syllables?: AffixSyllable[];
  syllableCount: number;
  written?: string;
}

export type AllomorphVariant = AllomorphVariantBase & (
  | { phonologicalCondition: PhonologicalCondition; boundarySyllable?: BoundarySyllableCondition }
  | { phonologicalCondition?: undefined; boundarySyllable: BoundarySyllableCondition }
);

export interface MorphophonemicRule {
  name: string;
  priority?: number;
  target?: "edge" | "nucleus";
  phonologicalCondition?: PhonologicalCondition;
  /** The rule applies only where the root syllable at the join matches one of these. */
  boundarySyllable?: readonly BoundarySyllableCondition[];
  replaceSound?: string;
  writtenMatch?: RegExp;
  writtenReplace?: string;
}

export interface OpenFinalNucleusReplacement {
  readonly sources: readonly string[];
  readonly stress?: readonly SyllableStressLevel[];
  /** Vowels to choose from, each with its weight and any consonants that follow it, as an "r" does in a British "er". */
  readonly replacements: readonly (readonly [sound: string, weight: number, coda?: readonly string[]])[];
  readonly probability?: number;
}

/** Which syllables are heavy: a long vowel, or two consonants before the next vowel. */
export interface SyllableWeight {
  readonly longVowels: readonly string[];
  /** Vowels that count as a vowel plus one consonant, such as "er". */
  readonly rhoticVowels?: readonly string[];
}

export interface DistantStress {
  readonly beyond: number;
  readonly weight: SyllableWeight;
}

export interface Affix {
  type: "prefix" | "suffix";
  written: string;
  phonemes: string[];
  syllables?: AffixSyllable[];
  syllableCount: number;
  stressEffect: "none" | "attract-preceding" | "primary" | "primary-no-clash" | "secondary";
  /**
   * With `attract-preceding`, pass over a light syllable before the suffix and
   * stress the one before it (*personal*, but *parental*).
   */
  skipLightSyllable?: SyllableWeight;
  /**
   * With `none`, move the main stress only when it is more than `beyond`
   * syllables before the suffix. It then lands as with `skipLightSyllable`
   * (*document*, *documentary*, but *moment*, *momentary*).
   */
  pullDistantStress?: DistantStress;
  frequency: number;
  boundaryTransforms?: BoundaryTransform[];
  allomorphs?: AllomorphVariant[];
  morphophonemicRules?: MorphophonemicRule[];
  openFinalNucleusReplacements?: readonly OpenFinalNucleusReplacement[];
  hostCondition?: readonly BoundarySyllableCondition[];
  hostGroup?: string;
  /** The vowel this suffix has once a second suffix stresses it: *nation-al*, *nation-AL-ity*. */
  stressedNucleus?: string;
}

export type TemplateWeights = Record<MorphologyTemplate, number>;

export interface MorphologyConfig {
  enabled: boolean;
  prefixes: Affix[];
  suffixes: Affix[];
  /** Choose only between -ed or -ing and -s by the root's ending. */
  fittedInflections?: FittedInflections;
  /** Choose among all suffixes by the root's length and ending. Replaces `fittedInflections`. */
  fittedSuffixes?: FittedSuffixes;
  /**
   * How often each suffix takes a second one, as in *paint-er-s*: the first
   * suffix's spelling, then the second's, then the chance from 0 to 1. A suffix
   * that `suffixes` does not have is never added.
   */
  secondSuffixes?: Readonly<Record<string, Readonly<Record<string, number>>>>;
  boundaryPolicy?: {
    enablePrefixRootFallback?: boolean;
    enableRootSuffixFallback?: boolean;
    fallbackBridgeOnsets?: [string, number][];
  };
  morphophonemicPolicy?: { preserveClusterLegality?: boolean };
  templateWeights: TemplateWeights & { byRootSyllables?: Record<number, TemplateWeights> };
}

export interface LanguageConfig {
  id: string;
  name: string;
  phonology: PhonologyConfig;
  root: RootConfig;
  targets: TargetsConfig;
  morphology?: MorphologyConfig;
  pronunciation: PronunciationConfig;
  /** Omit to generate pronunciations without a written form. */
  spelling?: SpellingConfig;
}

export interface PhonologyConfig {
  phonemes: Phoneme[];
  phonemeMaps: BySyllablePosition<Map<string, Phoneme[]>>;
  invalidClusters: { onset: string[]; coda: string[]; boundary: string[] };
  sonorityHierarchy: SonorityHierarchy;
  syllableStructure: SyllableStructureRules;
  clusterConstraint?: ClusterConstraint;
  codaConstraints?: CodaConstraints;
  /** Short vowels that need a consonant after them at the end of a word, as in *book*. */
  checkedVowels?: readonly string[];
  clusterLimits?: ClusterLimits;
  consonantRules?: ConsonantRules;
  /** Requires the phonotactics engine. */
  vowelHarmony?: VowelHarmonyRules;
  sonorityConstraints?: SonorityConstraints;
  /** Hard bans on root-final codas. A longer cluster cannot override a matching ban. */
  bannedWordFinalCodas?: readonly (readonly string[])[];
  /** What the repair `repairHAfterBackVowel` drops. */
  medialOnsetDrops?: readonly MedialOnsetDrop[];
  stress: StressRules;
}

/** Only the phonotactics engine can draw sounds without a fitted root model. */
export type RootConfig = RootSettings & (
  | { engine: typeof PHONOTACTICS_ENGINE_ID; fittedRoots?: FittedEngineTables }
  | { engine?: string; fittedRoots: FittedEngineTables }
);

interface RootSettings {
  generationWeights: GenerationWeights;
  hiatusPolicy?: HiatusPolicy;
  rootRepetition?: RootRepetitionPolicy;
  medialCodaDrops?: readonly MedialCodaDrop[];
  medialOnsetAlternations?: readonly MedialOnsetAlternation[];
  unstressedRootNuclei?: UnstressedRootNuclei;
  rootRepairs?: readonly RootRepairId[];
}

export interface TargetsConfig {
  phonemeLengthWeights: PhonemeLengthWeights;
  phonemeToSyllableWeights: PhonemeToSyllableWeights;
}

export type SpellingConfig =
  | (FittedSpellingConfig & { mapping?: never })
  | (Partial<FittedSpellingConfig> & (
    | { writer: "direct"; mapping: Readonly<Record<string, string>> }
    | { writer: "none"; mapping?: never }
  ));

export interface FittedSpellingConfig {
  writer?: string;
  /** Counts of how dictionary roots spell their sounds, which the writer draws from. */
  fittedSpellings: FittedSpellings;
  writtenFormConstraints?: WrittenFormConstraints;
  fallbackSpellings?: Readonly<Record<string, string>>;
}

function copyAspirationList<T>(values: T[] | undefined, path: string): T[] | undefined {
  if (values === undefined) return;
  assertNonEmptyStrings(values, `pronunciation.aspiration.${path}`);
  return [...values];
}

/** Only the short disabled form can omit all three rule settings. */
function hasAspirationSettings(value: NonNullable<PronunciationConfig["aspiration"]>): value is AspirationRules {
  return value.enabled || optionalSetting(value, "targets") !== undefined
    || optionalSetting(value, "rules") !== undefined || optionalSetting(value, "fallbackProbability") !== undefined;
}

export function resolveAspirationRules(rules?: PronunciationConfig["aspiration"]): ResolvedAspirationRules {
  if (!rules || !hasAspirationSettings(rules)) return { enabled: false, targets: [], rules: [], fallbackProbability: 0 };
  return {
    enabled: rules.enabled,
    targets: rules.targets.map((t, i) => ({
      ...t,
      sounds: copyAspirationList(t.sounds, `targets[${i}].sounds`),
      manner: copyAspirationList(t.manner, `targets[${i}].manner`),
      place: copyAspirationList(t.place, `targets[${i}].place`),
    })),
    rules: rules.rules.map((r, i) => ({
      id: r.id,
      probability: r.probability,
      when: {
        ...r.when,
        previousCodaSounds: copyAspirationList(r.when.previousCodaSounds, `rules[${i}].when.previousCodaSounds`),
      },
    })),
    fallbackProbability: rules.fallbackProbability,
  };
}

export function writerId(spelling: SpellingConfig | undefined): string {
  return spelling === undefined ? NO_WRITER_ID : optionalSetting(spelling, "writer") ?? DEFAULT_WRITER_ID;
}

/** Resolve every inventory sound, including entries supplied by inherited getters. */
export function directMapping(spelling: SpellingConfig, sounds: Iterable<string>): Map<string, string> {
  const forms = optionalSetting(spelling, "mapping");
  assertRecord(forms, "spelling.mapping");
  const mapping = new Map<string, string>();
  for (const sound of sounds) {
    const letters = optionalSetting(forms, sound);
    if (typeof letters !== "string" || !letters.trim()) {
      throw new Error(`spelling.mapping["${sound}"] must be a non-empty spelling`);
    }
    mapping.set(sound, letters);
  }
  return mapping;
}

export function resolveRootReadings(config: LanguageConfig): Pick<PronunciationConfig, "stressedRootOpening"> {
  const engine = optionalSetting(config.root, "engine") ?? DEFAULT_ROOT_ENGINE_ID;
  const writer = writerId(optionalSetting(config, "spelling"));
  if (engine !== JOINT_RIME_ONSET_ENGINE_ID || writer !== FITTED_PAIR_TRIGRAM_WRITER_ID) return {};
  return { stressedRootOpening: optionalSetting(config.pronunciation, "stressedRootOpening") };
}

function boundaryRelationMatcher(relation: BoundaryPairRelation = {}) {
  const place = optionalSetting(relation, "place");
  const voiced = optionalSetting(relation, "voiced");
  return (coda: Phoneme, onset: Phoneme) =>
    (place === undefined || (coda.placeOfArticulation === onset.placeOfArticulation) === (place === "same")) &&
    (voiced === undefined || (coda.voiced === onset.voiced) === (voiced === "same"));
}

function uniquePositionPhonemes(positionMap: Map<string, Phoneme[]>): Phoneme[] {
  return Array.from(positionMap.values()).flat().filter(
    (phoneme, idx, list) =>
      idx === list.findIndex((p) =>
        p.sound === phoneme.sound && p.mannerOfArticulation === phoneme.mannerOfArticulation
        && p.placeOfArticulation === phoneme.placeOfArticulation && p.voiced === phoneme.voiced),
  );
}

export function expandClusterConstraintBans(
  config: Pick<PhonologyConfig, "clusterConstraint" | "phonemeMaps">,
): [string, string][] {
  const constraint = config.clusterConstraint;
  if (!constraint) return [];
  const expanded = new Set<string>((constraint.banned ?? []).map(([c, o]) => `${c}|${o}`));
  if (constraint.rules?.length) {
    const codas = uniquePositionPhonemes(config.phonemeMaps.coda);
    const onsets = uniquePositionPhonemes(config.phonemeMaps.onset);
    for (const rule of constraint.rules) {
      const matchesRelation = boundaryRelationMatcher(optionalSetting(rule, "relation"));
      const matchedCodas = codas.filter((p) => matchesPhoneme(p, rule.coda));
      const matchedOnsets = onsets.filter((p) => matchesPhoneme(p, rule.onset));
      const matched = new Set<string>();
      for (const coda of matchedCodas) {
        for (const onset of matchedOnsets) {
          if (matchesRelation(coda, onset)) matched.add(`${coda.sound}|${onset.sound}`);
        }
      }
      const ruleBans = new Set<string>();
      if (rule.mode === "ban") {
        for (const key of matched) ruleBans.add(key);
      } else {
        for (const coda of matchedCodas) {
          for (const onset of onsets) {
            const key = `${coda.sound}|${onset.sound}`;
            if (!matched.has(key)) ruleBans.add(key);
          }
        }
      }
      for (const [coda, onset] of optionalSetting(rule, "except") ?? []) ruleBans.delete(`${coda}|${onset}`);
      for (const key of ruleBans) expanded.add(key);
    }
  }
  return Array.from(expanded)
    .map((key) => key.split("|") as [string, string])
    .sort(([ca, oa], [cb, ob]) => (ca < cb ? -1 : ca > cb ? 1 : oa < ob ? -1 : oa > ob ? 1 : 0));
}

function assertRecord(value: unknown, label: string): asserts value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`${label} must be an object`);
}
function assertProbability(value: unknown, label: string): void {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 100) {
    throw new Error(`${label} is ${String(value)}, must be in [0, 100]`);
  }
}
function assertPositiveFinite(value: unknown, label: string): void {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) throw new Error(`${label} must be a finite number > 0`);
}
function assertNonNegativeFinite(value: unknown, label: string): void {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) throw new Error(`${label} must be a finite number >= 0`);
}
function assertAllowedKeys(obj: object, allowed: readonly string[], label: string): void {
  for (const key of Object.keys(obj)) {
    if (!allowed.includes(key)) throw new Error(`${label} has unsupported field "${key}"`);
  }
}
// Generation reads every slot, including holes that Array.forEach would skip.
function validateList<T>(items: readonly T[], path: string, check: (item: T, label: string) => void): void {
  if (!Array.isArray(items)) throw new Error(`${path} must be an array`);
  for (const [index, item] of items.entries()) {
    const label = `${path}[${index}]`;
    if (item == null) throw new Error(`${label} is missing`);
    check(item, label);
  }
}
function assertNonEmptyStrings(values: unknown, label: string): void {
  if (!Array.isArray(values) || [...values].some((s) => typeof s !== "string" || !s.trim())) {
    throw new Error(`${label} must be an array of non-empty strings`);
  }
}
function assertSingleLetters(letters: string[], label: string, allowEmpty = true): void {
  const isLetter = (letter: unknown) => typeof letter === "string" && letter.length === 1;
  if (!Array.isArray(letters) || (!allowEmpty && !letters.length) || ![...letters].every(isLetter)) {
    throw new Error(`${label} must list single letters`);
  }
}
function assertSpellingForms(forms: readonly string[], label: string): void {
  const inOrder = (form: unknown, i: number) =>
    typeof form === "string" && form.length > 0 && (i === 0 || form.length <= forms[i - 1].length);
  if (!Array.isArray(forms) || !forms.length || ![...forms].every(inOrder)) {
    throw new Error(`${label} must list nonempty spellings, longest first`);
  }
}

export function readFallbackSpelling(forms: SpellingConfig["fallbackSpellings"], sound: string): string | undefined {
  if (forms === undefined) return;
  const form = optionalSetting(forms, sound);
  if (form === undefined && !(sound in forms)) return;
  if (!sound || typeof form !== "string" || !form) {
    throw new Error(`fallbackSpellings["${sound}"] must map a sound to a non-empty spelling`);
  }
  return form;
}

function assertKnownSounds(sounds: readonly string[], known: ReadonlySet<string>, label: string): void {
  if (!Array.isArray(sounds)) throw new Error(`${label} must be an array`);
  for (const sound of sounds) {
    if (!sound) throw new Error(`${label} must not contain empty values`);
    if (!known.has(sound)) throw new Error(`${label} contains unknown phoneme "${sound}"`);
  }
}
function assertSelectorSounds(sounds: readonly string[] | undefined, known: ReadonlySet<string>, label: string): void {
  if (sounds === undefined) return;
  assertKnownSounds(sounds, known, label);
  if (!sounds.length) throw new Error(`${label} must not be empty`);
}
function validateBoundaryRelation(relation: BoundaryPairRelation | undefined, label: string): void {
  if (relation === undefined) return;
  assertRecord(relation, label);
  const keys = ["place", "voiced"] as const;
  assertAllowedKeys(relation, keys, label);
  for (const key of keys) {
    const value = optionalSetting(relation, key);
    if (value !== undefined && value !== "same" && value !== "different") {
      throw new Error(`${label}.${key} must be "same", "different" or omitted`);
    }
  }
}
function validateMultiplier(label: string, weight: number | undefined): void {
  if (weight !== undefined && (!Number.isFinite(weight) || weight <= 0 || weight > 1)) {
    throw new Error(`${label} must be a finite number in (0, 1]`);
  }
}
function validateLengthEntries(entries: readonly (readonly [number, number])[], maxLen: number, loc: string, kind: string): void {
  const seen = new Set<number>();
  for (const [length, count] of entries) {
    if (!Number.isInteger(length) || length < 0 || length > maxLen || seen.has(length) || !Number.isFinite(count) || count <= 0) {
      throw new Error(`${loc} has an invalid ${kind} length or count`);
    }
    seen.add(length);
  }
}
function validateAffixSyllables(syllables: readonly AffixSyllable[] | undefined, label: string): void {
  validateList(syllables ?? [], `${label}.syllables`, (syl, path) => {
    if (syl.stress !== undefined && syl.stress !== "secondary") {
      throw new Error(`${path}.stress must be "secondary" or omitted`);
    }
  });
}
function validateWeightedPairs(pairs: [number, number][], label: string, keyType: "phoneme" | "syllable" = "phoneme"): void {
  let total = 0;
  for (const [value, weight] of pairs) {
    if (!Number.isInteger(value) || value < 1) throw new Error(`${label} has invalid ${keyType} key "${value}" (must be integer >= 1)`);
    assertPositiveFinite(weight, `${label} weight for ${value}`);
    total += weight;
  }
  assertPositiveFinite(total, `${label} total weight`);
}
function validateTemplateWeights(weights: TemplateWeights, label: string, hasPrefix: boolean, hasSuffix: boolean): void {
  let total = 0;
  for (const template of ["bare", "suffixed", "prefixed", "both"] as const) {
    assertNonNegativeFinite(weights[template], `${label}.${template}`);
    total += weights[template];
  }
  assertPositiveFinite(total, `${label} total weight`);
  for (const t of ["prefixed", "both"] as const) {
    if (weights[t] > 0 && !hasPrefix) throw new Error(`${label}.${t} requires a positive-weight prefix`);
  }
  for (const t of ["suffixed", "both"] as const) {
    if (weights[t] > 0 && !hasSuffix) throw new Error(`${label}.${t} requires a positive-weight suffix`);
  }
}

function validateRootRepetition(config: LanguageConfig): void {
  const policy = optionalSetting(config.root, "rootRepetition");
  if (!policy) return;
  const minimum = policy.minimumNucleusSyllables ?? 3;
  if (!Number.isInteger(minimum) || minimum < 3) throw new Error("rootRepetition.minimumNucleusSyllables must be an integer >= 3");
  validateMultiplier("rootRepetition.tripleNucleusMultiplier", policy.tripleNucleusMultiplier);
  assertAllowedKeys(policy, [
    "minimumNucleusSyllables", "tripleNucleusMultiplier", "matchingCodaMultiplier", "matchingCodaOverrides", "preserveCodaInitials",
  ], "root.rootRepetition");
  validateMultiplier("rootRepetition.matchingCodaMultiplier", policy.matchingCodaMultiplier);
  const codaSounds = new Set(config.phonology.phonemes.filter((p) => (p.coda ?? 0) > 0).map((p) => p.sound));
  const onsetSounds = new Set(config.phonology.phonemes.filter((p) => (p.onset ?? 0) > 0).map((p) => p.sound));
  for (const [sound, weight] of Object.entries(policy.matchingCodaOverrides ?? {})) {
    if (!onsetSounds.has(sound) || !codaSounds.has(sound)) {
      throw new Error(`rootRepetition.matchingCodaOverrides has no onset/coda phoneme "${sound}"`);
    }
    validateMultiplier(`rootRepetition.matchingCodaOverrides.${sound}`, weight);
  }
  const consonants = new Set(config.phonology.phonemes.filter((p) => !((p.nucleus ?? 0) > 0)).map((p) => p.sound));
  for (const sound of policy.preserveCodaInitials ?? []) {
    if (!consonants.has(sound)) throw new Error(`rootRepetition.preserveCodaInitials has no consonant phoneme "${sound}"`);
  }
}

const isSound = (s: unknown) => typeof s === "string" && s.length > 0;
const isSounds = (v: unknown) => Array.isArray(v) && [...v].every(isSound);

function validateMedialJoins(config: LanguageConfig): void {
  const isSeq = (s: readonly string[]) => isSounds(s) && s.length > 0;
  const drops = optionalSetting(config.root, "medialCodaDrops");
  if (drops !== undefined) {
    validateList(drops, "medialCodaDrops", (drop, path) => {
      if (!isSeq(drop.coda) || drop.coda.length < 2 || !isSound(drop.onsetInitial)) {
        throw new Error(`${path} requires a coda cluster and an onsetInitial`);
      }
      if (!Array.isArray(drop.keepBefore) || ![...drop.keepBefore].every(isSeq)) {
        throw new Error(`${path}.keepBefore must list sound sequences`);
      }
      assertProbability(drop.probability, `${path}.probability`);
    });
  }
  const rules = optionalSetting(config.root, "medialOnsetAlternations");
  if (rules === undefined) return;
  validateList(rules, "medialOnsetAlternations", (rule, path) => {
    if (!isSeq(rule.coda)) throw new Error(`${path}.coda must be a nonempty sound sequence`);
    if (!isSound(rule.source) || !isSound(rule.target) || rule.source === rule.target) {
      throw new Error(`${path} must name distinct source and target sounds`);
    }
    if (!Array.isArray(rule.rimes) || !rule.rimes.length || ![...rule.rimes].every(isSeq)) {
      throw new Error(`${path}.rimes must contain nonempty sound sequences`);
    }
  });
}

function validateUnstressedRootNuclei(config: LanguageConfig): void {
  const policy = optionalSetting(config.root, "unstressedRootNuclei");
  if (!policy) return;
  if (policy.finalByCoda !== undefined) {
    const seen = new Set<string>();
    validateList(policy.finalByCoda, "unstressedRootNuclei.finalByCoda", (rule, path) => {
      if (!isSounds(rule.coda) || !isSound(rule.source) || !isSound(rule.target) || rule.source === rule.target) {
        throw new Error(`${path} needs a coda and two distinct vowel sounds`);
      }
      if (rule.preserveAfter !== undefined && !isSounds(rule.preserveAfter)) {
        throw new Error(`${path}.preserveAfter must be an array of sounds`);
      }
      if (rule.beforeNeutralSuffix !== undefined && typeof rule.beforeNeutralSuffix !== "boolean") {
        throw new Error(`${path}.beforeNeutralSuffix must be boolean`);
      }
      assertProbability(rule.probability, `${path}.probability`);
      const key = JSON.stringify([rule.source, ...rule.coda]);
      if (seen.has(key)) throw new Error(`${path} repeats a source and coda`);
      seen.add(key);
    });
  }
  for (const edge of ["initial", "final"] as const) {
    const seen = new Set<string>();
    validateList(policy[edge], `unstressedRootNuclei.${edge}`, ({ source, target, probability }, path) => {
      assertProbability(probability, `${path}.probability`);
      if (!isSound(source) || !isSound(target) || source === target) throw new Error(`${path} must name two different non-empty sounds`);
      if (seen.has(source)) throw new Error(`${path} repeats source "${source}"`);
      seen.add(source);
    });
  }
}

// A proxy can supply a setting by value without listing the key. Use the same
// read as live settings, including for configs that throw on unknown keys.
function hasRetiredValue(settings: object, key: string): boolean {
  return optionalSetting(settings as Record<string, unknown>, key) !== undefined;
}

// Mode keys were disallowed even when explicitly set to undefined.
function hasModeKey<K extends string>(settings: object, key: K): settings is Record<K, unknown> {
  return key in settings || hasRetiredValue(settings, key);
}

function rejectModeProfiles(weights: unknown, path: string): void {
  if (weights === null || typeof weights !== "object") return;
  if (hasModeKey(weights, "lexicon")) {
    throw new Error(`${path}.lexicon was removed. Move its value to ${path}.`);
  }
  if (hasModeKey(weights, "text")) {
    throw new Error(`${path}.text was removed. Remove it and use flat lexicon weights in ${path}.`);
  }
}

function rejectRemovedModeKeys(config: LanguageConfig): void {
  const onsetLength = config.root.generationWeights.onsetLength;
  if (hasModeKey(onsetLength, "rootInitialByMode")) {
    throw new Error(
      "generationWeights.onsetLength.rootInitialByMode was removed. Move rootInitialByMode.lexicon to rootInitial, or omit rootInitial if there was no lexicon entry.",
    );
  }
  const codaLength = config.root.generationWeights.codaLength;
  if (hasModeKey(codaLength, "rootFinalByMode")) {
    throw new Error(
      "generationWeights.codaLength.rootFinalByMode was removed. Move rootFinalByMode.lexicon to rootFinal, or omit rootFinal if there was no lexicon entry.",
    );
  }
  for (const key of ["rootRepetition", "unstressedRootNuclei"] as const) {
    const policy = optionalSetting(config.root, key);
    if (!policy || typeof policy !== "object" || !hasModeKey(policy, "mode")) continue;
    const migration = policy.mode === "text"
      ? `Remove the text-only ${key} policy.`
      : `Remove the mode field from ${key}.`;
    throw new Error(`${key}.mode was removed. ${migration}`);
  }
  const { morphology } = config;
  if (!morphology) return;
  rejectModeProfiles(morphology.templateWeights, "morphology.templateWeights");
  for (const affixes of ["prefixes", "suffixes"] as const) {
    validateList(morphology[affixes], `morphology.${affixes}`, (affix, label) => {
      if (hasModeKey(affix, "frequencyByMode")) {
        throw new Error(
          `${label}.frequencyByMode was removed. Set frequency to frequencyByMode?.lexicon ?? frequency, then remove frequencyByMode.`,
        );
      }
    });
  }
}

function rejectRemovedConfigKeys(config: LanguageConfig): void {
  for (const key of ["graphemes", "graphemeMaps"]) {
    if (hasRetiredValue(config, key)) {
      throw new Error(`${key} was removed. Delete graphemes and graphemeMaps. Use fallbackSpellings for sounds missing from the fitted writer table.`);
    }
  }
  if (hasRetiredValue(config, "gapSpellings")) {
    throw new Error("gapSpellings was removed. Delete the field. It no longer disables one-letter words, initial spellings or stressedRootOpening.");
  }
  if (hasRetiredValue(config, "clusterWeights")) {
    throw new Error(
      "clusterWeights was removed. Filter clusterLimits.attestedOnsets for onsets with two or more sounds. " +
      "Use bannedWordFinalCodas for final codas and clusterConstraint for syllable joins. " +
      "Weights can no longer exempt longer clusters from a final coda ban. " +
      "Single-sound onset bans, non-final coda bans and frequency multipliers have no direct replacement.",
    );
  }
  if (hasRetiredValue(config, "forbidOpenCheckedFinal")) {
    throw new Error("forbidOpenCheckedFinal was removed. List the vowels that cannot end a word in checkedVowels, or omit both.");
  }
  for (const key of ["letterLengthTargets", "letterLengthRelaxedAfter"] as const) {
    if (hasRetiredValue(config.phonology.syllableStructure, key)) {
      throw new Error(
        `syllableStructure.${key} was removed. Roots are now selected by phoneme and syllable counts alone.`,
      );
    }
  }
}

function validateVowelPairs(table: RootVowelPairs | undefined, label: string): void {
  for (const [syllables, byMedial] of Object.entries(table ?? {})) {
    for (const [medial, patterns] of Object.entries(byMedial)) {
      const loc = `${label}.${syllables}.${medial}`;
      if (!/^[1-9]\d*$/.test(syllables) || Number(syllables) < 2 || !/^(0|[1-9]\d*)$/.test(medial)) {
        throw new Error(`${loc} must describe a polysyllabic root and its medial consonants`);
      }
      for (const [pattern, count] of Object.entries(patterns)) {
        const pairs = pattern ? pattern.split(",").map(Number) : [];
        const ordered = pairs.every((pair, i) => Number.isInteger(pair) && pair > (pairs[i - 1] ?? 0) && pair < Number(syllables));
        const separated = Number(syllables) - 1 - pairs.length;
        if (!ordered || separated > Number(medial) || (separated === 0 && Number(medial) > 0)) {
          throw new Error(`${loc} has impossible pairs "${pattern}"`);
        }
        assertPositiveFinite(count, `${loc} count for "${pattern}"`);
      }
    }
  }
}

/** The phonotactics engine samples these weights directly, including in custom inventories. */
function validatePhonotactics(phonology: PhonologyConfig, { onsetLength, codaLength }: GenerationWeights): void {
  const { syllableStructure, clusterLimits, phonemes, phonemeMaps } = phonology;
  for (const limit of [clusterLimits?.maxOnset ?? syllableStructure.maxOnsetLength,
    clusterLimits?.maxCoda ?? syllableStructure.maxCodaLength]) {
    if (!Number.isSafeInteger(limit) || limit < 0) throw new Error("phonotactics requires non-negative integer cluster limits.");
  }
  if (!Number.isSafeInteger(syllableStructure.maxNucleusLength) || syllableStructure.maxNucleusLength < 1) {
    throw new Error("phonotactics requires space for one nucleus per syllable.");
  }
  for (const p of phonemes) {
    for (const key of ["onset", "nucleus", "coda"] as const) {
      if (p[key] !== undefined) assertNonNegativeFinite(p[key], `phoneme "${p.sound}" ${key}`);
    }
    for (const key of ["startWord", "midWord", "endWord"] as const) {
      assertNonNegativeFinite(p[key], `phoneme "${p.sound}" ${key}`);
    }
  }
  if (![...phonemeMaps.nucleus.values()].some(group => group.some(p => (p.nucleus ?? 0) > 0))) {
    throw new Error("phonotactics needs at least one sound with a positive nucleus weight.");
  }
  const checkLengths = (pairs: [number, number][], label: string) => {
    for (const [length, weight] of pairs) {
      if (!Number.isSafeInteger(length) || length < 0) throw new Error(`${label} has invalid length ${length}`);
      assertNonNegativeFinite(weight, `${label} weight for ${length}`);
    }
  };
  for (const key of ["monosyllabic", "followingNucleus", "default", "long"] as const) {
    const row = onsetLength[key];
    if (row) checkLengths(row, `onsetLength.${key}`);
  }
  for (const [key, row] of Object.entries(codaLength.monosyllabic)) checkLengths(row, `codaLength.monosyllabic.${key}`);
  checkLengths(codaLength.monosyllabicDefault, "codaLength.monosyllabicDefault");
  checkLengths(codaLength.polysyllabicNonzero, "codaLength.polysyllabicNonzero");
  assertNonNegativeFinite(codaLength.zeroWeightEndOfWord, "codaLength.zeroWeightEndOfWord");
  assertNonNegativeFinite(codaLength.zeroWeightMidWord, "codaLength.zeroWeightMidWord");
}

function validateVowelHarmony({ phonology, root }: LanguageConfig, vowels: ReadonlySet<string>): void {
  const label = "phonology.vowelHarmony";
  const rules = optionalSetting(phonology, "vowelHarmony");
  if (rules === undefined) return;
  assertRecord(rules, label);
  assertAllowedKeys(rules, ["groups"], label);
  if (optionalSetting(root, "engine") !== PHONOTACTICS_ENGINE_ID) throw new Error(`${label} requires the phonotactics engine`);
  const groups = optionalSetting(rules, "groups")!;
  const seen = new Set<string>();
  validateList(groups, `${label}.groups`, (sounds, path) => {
    assertKnownSounds(sounds, vowels, path);
    if (!sounds.length || sounds.length !== groups[0].length) throw new Error(`${label}.groups must each list the same number of vowels`);
    for (const sound of sounds) {
      if (seen.has(sound)) throw new Error(`${label}.groups repeats "${sound}"`);
      seen.add(sound);
    }
  });
  if (groups.length < 2) throw new Error(`${label} needs at least two groups`);
}

function validateStressRules(stress: StressRules): void {
  assertRecord(stress, "phonology.stress");
  const rule = optionalSetting(stress, "rule");
  const fitted = optionalSetting(stress, "fitted");
  if (rule !== undefined && !STRESS_RULES.includes(rule)) {
    throw new Error(`phonology.stress.rule must be one of ${STRESS_RULES.join(", ")}.`);
  }
  if ((rule === undefined) === (fitted === undefined)) {
    throw new Error("Set exactly one of phonology.stress.rule and phonology.stress.fitted.");
  }
  const stressKeys = new Set([...Object.keys(stress), "strategy", "primary", "secondary", "rhythmic", "syllableWeight"]);
  for (const key of stressKeys) {
    if (key !== "rule" && key !== "fitted" && key !== "nucleus" && hasRetiredValue(stress, key)) {
      if (rule !== undefined) throw new Error(`phonology.stress has unsupported field "${key}"`);
      throw new Error(
        `phonology.stress.fitted replaces the stress rules, so phonology.stress.${key} cannot be set with it`,
      );
    }
  }
  const nucleus = optionalSetting(stress, "nucleus");
  if (rule !== undefined && nucleus === undefined) return;
  assertRecord(nucleus, "phonology.stress.nucleus");
  if (hasRetiredValue(nucleus, "unstressedNucleusBoost")) {
    throw new Error("phonology.stress.nucleus.unstressedNucleusBoost was removed. Keep only stressedNucleusBan and secondaryStressBan.");
  }
  assertAllowedKeys(nucleus, ["stressedNucleusBan", "secondaryStressBan"], "phonology.stress.nucleus");
  for (const key of ["stressedNucleusBan", "secondaryStressBan"] as const) {
    const values = optionalSetting(nucleus, key);
    if (values !== undefined) assertNonEmptyStrings(values, `phonology.stress.nucleus.${key}`);
  }
}

function validateSpelling(settings: SpellingConfig | undefined, phonemes: Phoneme[], phonemeSounds: ReadonlySet<string>): void {
  if (settings === undefined) return;
  assertRecord(settings, "spelling");
  assertAllowedKeys(settings, ["writer", "mapping", "fittedSpellings", "writtenFormConstraints", "fallbackSpellings"], "spelling");
  const writer = writerId(settings);
  if (writer === DIRECT_WRITER_ID) {
    directMapping(settings, phonemeSounds);
    return;
  }
  if (optionalSetting(settings, "mapping") !== undefined) throw new Error("spelling.mapping requires the direct writer");
  if (writer === NO_WRITER_ID) return;

  validateFittedSpellings(settings.fittedSpellings);
  const singleVowels = new Set<string>();
  const spelling = optionalSetting(settings, "writtenFormConstraints");
  validateList(spelling?.oneLetterWords ?? [], "writtenFormConstraints.oneLetterWords", ({ phoneme, letter, share }, label) => {
    if (!phonemes.some((p) => p.sound === phoneme && p.nucleus !== undefined) || singleVowels.has(phoneme)) {
      throw new Error(`${label} needs a unique inventory vowel`);
    }
    if (typeof letter !== "string" || !/^[a-z]$/.test(letter) || !Number.isFinite(share) || share <= 0 || share >= 1) {
      throw new Error(`${label} needs one lowercase letter and a share between 0 and 1`);
    }
    singleVowels.add(phoneme);
  });
  validateList(spelling?.wordStartOnly ?? [], "writtenFormConstraints.wordStartOnly", ({ letters, sound }, label) => {
    assertSpellingForms([letters], `${label}.letters`);
    assertKnownSounds([sound], phonemeSounds, `${label}.sound`);
  });
  validateList(spelling?.initialSpellings ?? [], "writtenFormConstraints.initialSpellings", ({ letters, sound, avoid, mostShare }, label) => {
    assertSpellingForms([letters], `${label}.letters`);
    assertKnownSounds([sound], phonemeSounds, `${label}.sound`);
    if (avoid !== undefined) assertNonEmptyStrings(avoid, `${label}.avoid`);
    if (mostShare === undefined) return;
    assertRecord(mostShare, `${label}.mostShare`);
    assertAllowedKeys(mostShare, ["oneSyllable", "longer"], `${label}.mostShare`);
    for (const [length, share] of Object.entries(mostShare)) {
      if (share !== undefined && !(typeof share === "number" && share >= 0 && share <= 1)) {
        throw new Error(`${label}.mostShare.${length} must be a share between 0 and 1`);
      }
    }
  });
  validateList(spelling?.hardLetters ?? [], "writtenFormConstraints.hardLetters", (rule, path) => {
    const label = `${path} (${rule.name})`;
    if (!phonemeSounds.has(rule.phoneme)) throw new Error(`${label}.phoneme contains unknown phoneme "${rule.phoneme}"`);
    assertSingleLetters([rule.letter], `${label}.letter`);
    assertSingleLetters(rule.softBefore, `${label}.softBefore`);
  });
  validateList(spelling?.letterContexts ?? [], "writtenFormConstraints.letterContexts", (rule, path) => {
    const label = `${path} (${rule.name})`;
    if (hasRetiredValue(rule, "onsetBefore")) {
      throw new Error(`${label}.onsetBefore was removed. Remove this entire rule to preserve the fitted writer's previous behavior.`);
    }
    if (!rule.phoneme) throw new Error(`${label} phoneme must be nonempty`);
    assertSpellingForms(rule.forms, `${label}.forms`);
    if (rule.atRootEnd !== undefined && typeof rule.atRootEnd !== "boolean") throw new Error(`${label}.atRootEnd must be a boolean`);
    if (rule.hardBeforeSounds !== undefined) assertKnownSounds(rule.hardBeforeSounds, phonemeSounds, `${label}.hardBeforeSounds`);
    if (rule.hardBeforeLast !== undefined) assertSingleLetters(rule.hardBeforeLast, `${label}.hardBeforeLast`);
    if (rule.hardAfterConsonantBefore !== undefined) {
      assertKnownSounds(rule.hardAfterConsonantBefore, phonemeSounds, `${label}.hardAfterConsonantBefore`);
    }
    if (rule.hardExceptBeforeSounds !== undefined) {
      assertKnownSounds(rule.hardExceptBeforeSounds, phonemeSounds, `${label}.hardExceptBeforeSounds`);
      if (!rule.hardExceptBeforeSounds.length) throw new Error(`${label}.hardExceptBeforeSounds must be nonempty`);
    }
    const hasOtherCondition = rule.atRootEnd === true
      || [rule.hardBeforeSounds, rule.hardBeforeLast, rule.hardAfterConsonantBefore, rule.hardExceptBeforeSounds].some((list) => !!list?.length);
    assertSingleLetters(rule.hardBefore, `${label}.hardBefore`, hasOtherCondition);
  });
  const fallbacks = optionalSetting(settings, "fallbackSpellings");
  if (fallbacks !== undefined) {
    assertRecord(fallbacks, "fallbackSpellings");
    // The writer can read inherited and proxy-provided entries absent from Object.keys.
    for (const sound of new Set([...Object.keys(fallbacks), ...phonemeSounds])) readFallbackSpelling(fallbacks, sound);
  }

  if (writer === FITTED_PAIR_TRIGRAM_WRITER_ID) {
    fallbackForUnseenSounds(settings.fittedSpellings!.bigrams, phonemeSounds, sound => readFallbackSpelling(fallbacks, sound));
  }
}

export function validateConfig(config: LanguageConfig): void {
  assertRecord(config, "LanguageConfig");
  for (const key of ["phonology", "root", "targets", "pronunciation"] as const) {
    if (!config[key]) throw new Error(`${key} config is required. Use a sectioned LanguageConfig.`);
    assertRecord(config[key], key);
  }
  rejectRemovedModeKeys(config);
  rejectRemovedConfigKeys(config);
  assertAllowedKeys(config, ["id", "name", "phonology", "root", "targets", "morphology", "pronunciation", "spelling"], "LanguageConfig");
  assertAllowedKeys(config.phonology, [
    "phonemes", "phonemeMaps", "invalidClusters", "sonorityHierarchy", "syllableStructure", "clusterConstraint",
    "codaConstraints", "checkedVowels", "clusterLimits", "consonantRules", "vowelHarmony", "sonorityConstraints", "bannedWordFinalCodas", "medialOnsetDrops", "stress",
  ], "phonology");
  assertAllowedKeys(config.root, [
    "engine", "fittedRoots", "generationWeights", "hiatusPolicy", "rootRepetition", "medialCodaDrops",
    "medialOnsetAlternations", "unstressedRootNuclei", "rootRepairs",
  ], "root");
  assertAllowedKeys(config.targets, ["phonemeLengthWeights", "phonemeToSyllableWeights"], "targets");
  assertAllowedKeys(config.pronunciation, [
    "stressedRootOpening", "aspiration", "vowelReduction", "prevocalicOnly", "rootRepetition",
  ], "pronunciation");
  assertOptionalObjectSetting(config.pronunciation, "rootRepetition", "pronunciation.rootRepetition");
  const reduction = optionalSetting(config.pronunciation, "rootRepetition");
  if (reduction) {
    assertAllowedKeys(reduction, ["minimumNucleusSyllables", "tripleReductionMultiplier"], "pronunciation.rootRepetition");
    const minimum = reduction.minimumNucleusSyllables ?? 3;
    if (!Number.isInteger(minimum) || minimum < 3) throw new Error("pronunciation.rootRepetition.minimumNucleusSyllables must be an integer >= 3");
    validateMultiplier("pronunciation.rootRepetition.tripleReductionMultiplier", reduction.tripleReductionMultiplier);
  }
  if (optionalSetting(config.root, "engine") === PHONOTACTICS_ENGINE_ID) {
    validatePhonotactics(config.phonology, config.root.generationWeights);
  } else {
    validateFittedRoots(config.root.fittedRoots);
  }
  const { onsetLength, codaLength } = config.root.generationWeights;
  assertOptionalObjectSetting(onsetLength, "rootInitial", "generationWeights.onsetLength.rootInitial");
  assertOptionalObjectSetting(codaLength, "rootFinal", "generationWeights.codaLength.rootFinal");
  assertOptionalObjectSetting(config.root, "rootRepetition", "rootRepetition");
  assertOptionalObjectSetting(config.root, "unstressedRootNuclei", "unstressedRootNuclei");

  if (config.root.rootRepairs !== undefined) {
    validateList(config.root.rootRepairs, "rootRepairs", (id, path) => {
      if (!DEFAULT_ROOT_REPAIRS.includes(id)) {
        throw new Error(`${path} has unknown repair "${String(id)}". Expected one of ${DEFAULT_ROOT_REPAIRS.join(", ")}.`);
      }
    });
  }
  for (const phoneme of config.phonology.phonemes) {
    if (phoneme.medialCodaMultiplier !== undefined) assertPositiveFinite(phoneme.medialCodaMultiplier, `phoneme "${phoneme.sound}" medialCodaMultiplier`);
    if (phoneme.nucleusWordPosition) {
      for (const edge of ["initial", "medial", "final"] as const) {
        assertNonNegativeFinite(phoneme.nucleusWordPosition[edge], `phoneme "${phoneme.sound}" nucleusWordPosition.${edge}`);
      }
    }
  }
  const phonemeSet = new Set(config.phonology.phonemes);
  for (const position of ["onset", "nucleus", "coda"] as const) {
    for (const [sound, list] of config.phonology.phonemeMaps[position]) {
      for (const p of list) {
        if (!phonemeSet.has(p)) throw new Error(`phonemeMaps.${position} contains phoneme "${p.sound}" (key "${sound}") not found in phonemes[]`);
      }
    }
  }
  for (const [key, value] of Object.entries(config.root.generationWeights.boundaryPolicy)) {
    assertProbability(value, `generationWeights.boundaryPolicy.${key}`);
  }
  if (!config.phonology.stress) throw new Error("phonology.stress is required");

  const phonemeSounds = new Set(config.phonology.phonemes.map((p) => p.sound));
  validateSpelling(optionalSetting(config, "spelling"), config.phonology.phonemes, phonemeSounds);

  const openingPath = "pronunciation.stressedRootOpening";
  assertOptionalObjectSetting(config.pronunciation, "stressedRootOpening", openingPath);
  const { stressedRootOpening: opening } = resolveRootReadings(config);
  if (opening) {
    assertAllowedKeys(opening, ["letter", "following", "source", "target"], openingPath);
    if (typeof opening.letter !== "string" || !/^[a-z]$/.test(opening.letter)) throw new Error(`${openingPath}.letter must be one lowercase letter`);
    for (const key of ["source", "target"] as const) {
      if (!config.phonology.phonemes.some((p) => p.sound === opening[key] && p.nucleus !== undefined)) throw new Error(`${openingPath}.${key} must name a nucleus phoneme`);
    }
    if (opening.source === opening.target || !config.phonology.phonemes.some((p) => p.sound === opening.following && (p.onset !== undefined || p.coda !== undefined))) {
      throw new Error(`${openingPath} requires distinct vowels and a following consonant`);
    }
  }

  validateStressRules(config.phonology.stress);
  validateList(optionalSetting(config.pronunciation, "vowelReduction")?.rules ?? [], "pronunciation.vowelReduction.rules", (rule, label) => {
    const finalProbability = optionalSetting(rule, "finalProbability");
    if (finalProbability !== undefined) assertProbability(finalProbability, `${label}.finalProbability`);
    validateList(optionalSetting(rule, "codaModifiers") ?? [], `${label}.codaModifiers`, (modifier, path) => {
      assertNonNegativeFinite(modifier.multiplier, `${path}.multiplier`);
    });
  });

  const positionSounds = {
    onset: new Set(config.phonology.phonemeMaps.onset.keys()),
    nucleus: new Set(config.phonology.phonemeMaps.nucleus.keys()),
    coda: new Set(config.phonology.phonemeMaps.coda.keys()),
  };
  assertOptionalObjectSetting(config.pronunciation, "aspiration", "pronunciation.aspiration");
  const aspiration = optionalSetting(config.pronunciation, "aspiration");
  assertKnownSounds(optionalSetting(config.pronunciation, "prevocalicOnly") ?? [], positionSounds.coda, "pronunciation.prevocalicOnly");
  if (aspiration) {
    assertAllowedKeys(aspiration, ["enabled", "targets", "rules", "fallbackProbability"], "pronunciation.aspiration");
    if (typeof aspiration.enabled !== "boolean") throw new Error("pronunciation.aspiration.enabled must be boolean");
  }
  if (aspiration && hasAspirationSettings(aspiration)) {
    if (aspiration.fallbackProbability === undefined) throw new Error("pronunciation.aspiration.fallbackProbability is required");
    assertProbability(aspiration.fallbackProbability, "pronunciation.aspiration.fallbackProbability");
    if (!Array.isArray(aspiration.targets) || !aspiration.targets.length) throw new Error("pronunciation.aspiration.targets must contain at least one selector");
    validateList(aspiration.targets, "pronunciation.aspiration.targets", (t, label) => {
      assertAllowedKeys(t, ["segment", "index", "sounds", "manner", "place", "voiced"], label);
      if (!["onset", "nucleus", "coda"].includes(t.segment)) throw new Error(`${label}.segment has invalid value "${String(t.segment)}"`);
      if (t.index != null && (!Number.isInteger(t.index) || t.index < 0)) throw new Error(`${label}.index must be an integer >= 0`);
      assertSelectorSounds(t.sounds, positionSounds[t.segment], `${label}.sounds`);
      if (t.manner !== undefined) assertNonEmptyStrings(t.manner, `${label}.manner`);
      if (t.place !== undefined) assertNonEmptyStrings(t.place, `${label}.place`);
    });
    if (!Array.isArray(aspiration.rules) || !aspiration.rules.length) throw new Error("pronunciation.aspiration.rules must contain at least one rule");
    const seenIds = new Set<string>();
    validateList(aspiration.rules, "pronunciation.aspiration.rules", (r, label) => {
      assertAllowedKeys(r, ["id", "when", "probability"], label);
      if (!r.id || typeof r.id !== "string") throw new Error(`${label}.id must be a non-empty string`);
      if (seenIds.has(r.id)) throw new Error(`pronunciation.aspiration.rules has duplicate id "${r.id}"`);
      seenIds.add(r.id);
      assertProbability(r.probability, `${label}.probability`);
      assertAllowedKeys(r.when, ["wordInitial", "stressed", "postStressed", "syllableIndexClass", "previousCodaSounds"], `${label}.when`);
      if (r.when.syllableIndexClass != null && !["initial", "medial", "final"].includes(r.when.syllableIndexClass)) {
        throw new Error(`${label}.when.syllableIndexClass has invalid value "${String(r.when.syllableIndexClass)}"`);
      }
      assertSelectorSounds(r.when.previousCodaSounds, positionSounds.coda, `${label}.when.previousCodaSounds`);
    });
  }

  const finalCodaProfile = optionalSetting(codaLength, "rootFinal");
  if (finalCodaProfile) {
    const label = "generationWeights.codaLength.rootFinal";
    for (const [cluster, count] of Object.entries(finalCodaProfile.counts)) {
      const sounds = cluster.split(",");
      if (new Set(sounds).size !== sounds.length || !Number.isFinite(count) || count <= 0) {
        throw new Error(`${label}.counts has an invalid count or repeated phoneme for "${cluster}"`);
      }
      assertKnownSounds(sounds, phonemeSounds, `${label}.counts`);
    }
    for (const [syls, byPhones] of Object.entries(finalCodaProfile.lengths)) {
      for (const [phones, lengths] of Object.entries(byPhones)) {
        const loc = `${label}.lengths.${syls}.${phones}`;
        if (!/^[1-9]\d*$/.test(syls) || !/^[1-9]\d*$/.test(phones) || Number(phones) < Number(syls) || !lengths.length) {
          throw new Error(`${loc} must describe a positive root phone and syllable count`);
        }
        validateLengthEntries(lengths, Number(phones) - Number(syls), loc, "coda");
      }
    }
  }
  const initialOnsetProfile = optionalSetting(onsetLength, "rootInitial");
  if (initialOnsetProfile) {
    const label = "generationWeights.onsetLength.rootInitial";
    for (const [syls, byPhones] of Object.entries(initialOnsetProfile)) {
      for (const [phones, byCoda] of Object.entries(byPhones)) {
        for (const [coda, weights] of Object.entries(byCoda)) {
          const loc = `${label}.${syls}.${phones}.${coda}`;
          const remaining = Number(phones) - Number(syls) - Number(coda);
          if (!/^[1-9]\d*$/.test(syls) || Number(syls) < 2 || !/^[1-9]\d*$/.test(phones) || !/^(0|[1-9]\d*)$/.test(coda) || remaining < 0 || !weights.length) {
            throw new Error(`${loc} must describe a valid polysyllabic root budget`);
          }
          validateLengthEntries(weights, remaining, loc, "onset");
        }
      }
    }
  }

  const validateBridgeOnsets = (pairs: [string, number][], label: string): void => {
    for (const [sound, weight] of pairs) {
      if (!sound) throw new Error(`${label} contains an empty sound`);
      if (!phonemeSounds.has(sound)) throw new Error(`${label} contains unknown phoneme "${sound}"`);
      assertPositiveFinite(weight, `${label} weight for "${sound}"`);
    }
  };
  if (config.root.hiatusPolicy) {
    assertProbability(config.root.hiatusPolicy.planGuardProbability, "hiatusPolicy.planGuardProbability");
    assertNonNegativeFinite(config.root.hiatusPolicy.postVowelGlideMultiplier, "hiatusPolicy.postVowelGlideMultiplier");
    validateBridgeOnsets(config.root.hiatusPolicy.fallbackBridgeOnsets, "hiatusPolicy.fallbackBridgeOnsets");
    validateVowelPairs(config.root.hiatusPolicy.vowelPairs, "hiatusPolicy.vowelPairs");
  }
  validateRootRepetition(config);
  validateMedialJoins(config);
  validateUnstressedRootNuclei(config);
  if (config.morphology?.boundaryPolicy?.fallbackBridgeOnsets) {
    validateBridgeOnsets(config.morphology.boundaryPolicy.fallbackBridgeOnsets, "morphology.boundaryPolicy.fallbackBridgeOnsets");
  }
  if (config.morphology) validateMorphology(config.morphology, phonemeSounds, positionSounds.coda);
  assertOptionalObjectSetting(config.phonology, "consonantRules", "phonology.consonantRules");
  const consonants = optionalSetting(config.phonology, "consonantRules");
  if (consonants) {
    assertAllowedKeys(consonants, CONSONANT_RULE_KEYS, "phonology.consonantRules");
    for (const key of CONSONANT_RULE_KEYS) {
      const value = optionalSetting(consonants, key);
      if (value !== undefined && typeof value !== "boolean") throw new Error(`phonology.consonantRules.${key} must be boolean`);
    }
  }
  validateVowelHarmony(config, positionSounds.nucleus);
  assertKnownSounds(config.phonology.sonorityConstraints?.exempt ?? [], phonemeSounds, "sonorityConstraints.exempt");
  assertKnownSounds(optionalSetting(config.phonology, "checkedVowels") ?? [], positionSounds.nucleus, "checkedVowels");
  validateList(optionalSetting(config.phonology, "medialOnsetDrops") ?? [], "medialOnsetDrops", ({ onset, afterOpen }, label) => {
    assertKnownSounds([onset], positionSounds.onset, `${label}.onset`);
    assertKnownSounds(afterOpen, positionSounds.nucleus, `${label}.afterOpen`);
  });
  for (const [coda, onset] of config.phonology.clusterConstraint?.banned ?? []) {
    assertKnownSounds([coda], positionSounds.coda, "clusterConstraint.banned");
    assertKnownSounds([onset], positionSounds.onset, "clusterConstraint.banned");
  }
  validateList(config.phonology.clusterConstraint?.rules ?? [], "clusterConstraint.rules", (rule, label) => {
    validateBoundaryRelation(optionalSetting(rule, "relation"), `${label}.relation`);
    for (const side of ["coda", "onset"] as const) {
      const { sounds } = rule[side];
      if (sounds !== undefined) assertKnownSounds(sounds, positionSounds[side], `${label}.${side}.sounds`);
    }
    for (const [coda, onset] of optionalSetting(rule, "except") ?? []) {
      assertKnownSounds([coda], positionSounds.coda, `${label}.except`);
      assertKnownSounds([onset], positionSounds.onset, `${label}.except`);
    }
  });
  if (!config.targets.phonemeLengthWeights?.length) throw new Error("phonemeLengthWeights is required and must be non-empty");
  if (!config.targets.phonemeToSyllableWeights || !Object.keys(config.targets.phonemeToSyllableWeights).length) {
    throw new Error("phonemeToSyllableWeights is required and must be non-empty");
  }
  validateWeightedPairs(config.targets.phonemeLengthWeights, "phonemeLengthWeights");
  for (const [countStr, weights] of Object.entries(config.targets.phonemeToSyllableWeights)) {
    const count = Number(countStr);
    if (!Number.isInteger(count) || count < 1) throw new Error(`phonemeToSyllableWeights has invalid phoneme length key "${countStr}"`);
    if (!Array.isArray(weights) || !weights.length) throw new Error(`phonemeToSyllableWeights.${count} must be a non-empty array`);
    validateWeightedPairs(weights, `phonemeToSyllableWeights.${count}`, "syllable");
  }
  const fittedStress = optionalSetting(config.phonology.stress, "fitted");
  if (fittedStress !== undefined) {
    const stressCounts = new Set<number>();
    for (let c = 2; c <= MAX_FORCED_SYLLABLE_COUNT; c++) stressCounts.add(c);
    for (const pairs of Object.values(config.targets.phonemeToSyllableWeights)) {
      for (const [c, w] of pairs) if (c >= 2 && w > 0) stressCounts.add(c);
    }
    validateFittedStressTable(fittedStress, [...stressCounts].sort((a, b) => a - b), "phonology.stress.fitted");
  }
  for (const [phonemeCount] of config.targets.phonemeLengthWeights) {
    if (!config.targets.phonemeToSyllableWeights[phonemeCount]) {
      throw new Error(`phonemeToSyllableWeights.${phonemeCount} is required because phonemeLengthWeights includes ${phonemeCount}`);
    }
  }
}

export function isRegExp(value: unknown): value is RegExp {
  if (!value || value === RegExp.prototype) return false;
  // The native source getter accepts patterns from other realms without
  // executing the pattern or changing lastIndex.
  try {
    Reflect.get(RegExp.prototype, "source", value);
    return true;
  } catch {
    return false;
  }
}

function validateMorphology(
  morphology: MorphologyConfig,
  phonemeSounds: ReadonlySet<string>,
  codaSounds: ReadonlySet<string>,
): void {
  const validStress = new Set<SyllableStressLevel>(["primary", "secondary", "unstressed"]);
  const validateChoices = (values: readonly string[], label: string, allowEmpty: boolean): void => {
    if (!Array.isArray(values) || (!allowEmpty && !values.length)) {
      throw new Error(`${label} must be ${allowEmpty ? "an array" : "a non-empty array"} when provided`);
    }
  };
  const validateStress = (levels: readonly SyllableStressLevel[], label: string, allowEmpty = false): void => {
    validateChoices(levels, label, allowEmpty);
    for (const level of levels) if (!validStress.has(level)) throw new Error(`${label} has invalid level "${String(level)}"`);
  };
  const validateSelector = (selector: PhonemeSelector, label: string, allowEmpty: boolean): void => {
    if (!selector || typeof selector !== "object" || Array.isArray(selector)) throw new Error(`${label} must be an object`);
    if (selector.voiced !== undefined && typeof selector.voiced !== "boolean") throw new Error(`${label}.voiced must be boolean`);
    for (const key of ["sounds", "manner", "place"] as const) {
      const vals = selector[key];
      if (vals !== undefined) validateChoices(vals, `${label}.${key}`, allowEmpty);
    }
    if (selector.sounds) assertKnownSounds(selector.sounds, phonemeSounds, `${label}.sounds`);
  };
  const validateBoundaryCond = (cond: BoundarySyllableCondition, label: string, allowEmpty = false): void => {
    if (!cond || typeof cond !== "object" || Array.isArray(cond)) throw new Error(`${label} must be an object`);
    if (cond.stress !== undefined) validateStress(cond.stress, `${label}.stress`, allowEmpty);
    if (cond.nucleus !== undefined) validateSelector(cond.nucleus, `${label}.nucleus`, allowEmpty);
    if (cond.coda !== undefined) validateSelector(cond.coda, `${label}.coda`, allowEmpty);
  };
  const validatePhonCond = (cond: PhonologicalCondition, expectedPos: "preceding" | "following", label: string): void => {
    if (cond.position !== expectedPos) throw new Error(`${label}.position must be "${expectedPos}"`);
    assertSelectorSounds(cond.sounds, phonemeSounds, `${label}.sounds`);
    if (cond.manner && !cond.manner.length) throw new Error(`${label}.manner must not be empty`);
    if (cond.place && !cond.place.length) throw new Error(`${label}.place must not be empty`);
  };
  const validateWeight = (weight: SyllableWeight, path: string): void => {
    assertRecord(weight, path);
    const { longVowels, rhoticVowels } = weight;
    validateSelector({ sounds: longVowels }, path, false);
    if (rhoticVowels !== undefined) validateSelector({ sounds: rhoticVowels }, path, false);
  };
  const validateAffix = (affix: Affix, label: string): void => {
    validateAffixSyllables(affix.syllables, label);
    if (affix.hostGroup !== undefined && (typeof affix.hostGroup !== "string" || !affix.hostGroup.trim())) {
      throw new Error(`${label}.hostGroup must be a non-empty string`);
    }
    if (affix.skipLightSyllable !== undefined) {
      const path = `${label}.skipLightSyllable`;
      if (affix.type !== "suffix" || affix.stressEffect !== "attract-preceding") {
        throw new Error(`${path} needs a suffix with stressEffect "attract-preceding"`);
      }
      validateWeight(affix.skipLightSyllable, path);
    }
    if (affix.pullDistantStress !== undefined) {
      const path = `${label}.pullDistantStress`;
      if (affix.type !== "suffix" || affix.stressEffect !== "none") {
        throw new Error(`${path} needs a suffix with stressEffect "none"`);
      }
      assertRecord(affix.pullDistantStress, path);
      const { beyond, weight } = affix.pullDistantStress;
      if (!Number.isInteger(beyond) || beyond < 1) throw new Error(`${path}.beyond must be a positive integer`);
      validateWeight(weight, `${path}.weight`);
    }
    if (affix.hostCondition !== undefined) {
      if (!Array.isArray(affix.hostCondition) || !affix.hostCondition.length) throw new Error(`${label}.hostCondition must be a non-empty array when provided`);
      for (const [i, cond] of affix.hostCondition.entries()) {
        const path = `${label}.hostCondition[${i}]`;
        if (!cond || typeof cond !== "object" || Array.isArray(cond) || (!cond.stress && !cond.nucleus && !cond.coda)) {
          throw new Error(`${path} must specify at least one of stress, nucleus, or coda`);
        }
        validateBoundaryCond(cond, path);
      }
    }
    const expectedPos = affix.type === "suffix" ? "preceding" : "following";
    validateList(affix.boundaryTransforms ?? [], `${label}.boundaryTransforms`, (transform, path) => {
      if (!isRegExp(transform.match) || typeof transform.replace !== "string") {
        throw new Error(`${path} must provide a match pattern and replacement string`);
      }
      const affixMatch = optionalSetting(transform, "affixMatch");
      if (affixMatch !== undefined && !isRegExp(affixMatch)) throw new Error(`${path}.affixMatch must be a RegExp`);
      // A filtered transform can have no matching sounds or stress levels.
      validateList(optionalSetting(transform, "boundarySyllable") ?? [], `${path}.boundarySyllable`,
        (cond, entry) => validateBoundaryCond(cond, entry, true));
    });
    validateList(affix.allomorphs ?? [], `${label}.allomorphs`, (variant, vl) => {
      validateAffixSyllables(variant.syllables, vl);
      if (!variant.phonologicalCondition && !variant.boundarySyllable) throw new Error(`${vl} must define phonologicalCondition, boundarySyllable, or both`);
      if (variant.phonologicalCondition) validatePhonCond(variant.phonologicalCondition, expectedPos, `${vl}.phonologicalCondition`);
      if (variant.boundarySyllable) validateBoundaryCond(variant.boundarySyllable, `${vl}.boundarySyllable`);
    });
    validateList(affix.morphophonemicRules ?? [], `${label}.morphophonemicRules`, (rule, rl) => {
      if (!rule.name || typeof rule.name !== "string") throw new Error(`${rl}.name must be a non-empty string`);
      if (rule.priority != null) assertNonNegativeFinite(rule.priority, `${rl}.priority`);
      if (rule.target != null && rule.target !== "edge" && rule.target !== "nucleus") throw new Error(`${rl}.target has invalid value "${String(rule.target)}"`);
      if (rule.replaceSound && !phonemeSounds.has(rule.replaceSound)) throw new Error(`${rl}.replaceSound contains unknown phoneme "${rule.replaceSound}"`);
      if (rule.writtenMatch !== undefined || rule.writtenReplace !== undefined) {
        if (!isRegExp(rule.writtenMatch) || typeof rule.writtenReplace !== "string") {
          throw new Error(`${rl} must provide both writtenMatch and writtenReplace together`);
        }
      } else if (!rule.replaceSound) {
        throw new Error(`${rl} must define at least one action (replaceSound or written rewrite)`);
      }
      if (rule.phonologicalCondition) validatePhonCond(rule.phonologicalCondition, expectedPos, `${rl}.phonologicalCondition`);
      validateList(rule.boundarySyllable ?? [], `${rl}.boundarySyllable`, (cond, entry) => validateBoundaryCond(cond, entry));
    });
  };
  if (morphology.enabled) {
    const { prefixes, suffixes, templateWeights } = morphology;
    for (const affix of [...prefixes, ...suffixes]) assertNonNegativeFinite(affix.frequency, `morphology ${affix.type} "${affix.written}" frequency`);
    const hasPrefix = prefixes.some((a) => a.frequency > 0);
    const hasSuffix = suffixes.some((a) => a.frequency > 0);
    const inflections = optionalSetting(morphology, "fittedInflections");
    if (inflections !== undefined) validateInflections(inflections, suffixes);
    const suffixModel = optionalSetting(morphology, "fittedSuffixes");
    if (suffixModel !== undefined) {
      if (inflections !== undefined) throw new Error("Set only one of morphology.fittedSuffixes and morphology.fittedInflections");
      validateFittedSuffixes(suffixModel);
    }
    for (const [first, seconds] of Object.entries(optionalSetting(morphology, "secondSuffixes") ?? {})) {
      let total = 0;
      for (const [second, chance] of Object.entries(seconds)) {
        assertNonNegativeFinite(chance, `morphology.secondSuffixes.${first}.${second}`);
        total += chance;
      }
      if (total > 1 + 1e-9) throw new Error(`morphology.secondSuffixes.${first} adds up to more than 1`);
    }
    validateTemplateWeights(templateWeights, "morphology.templateWeights", hasPrefix, hasSuffix);
    for (const [count, conditional] of Object.entries(templateWeights.byRootSyllables ?? {})) {
      if (!/^[1-9]\d*$/.test(count)) throw new Error("morphology.templateWeights.byRootSyllables requires positive integer keys");
      validateTemplateWeights(conditional, `morphology.templateWeights.byRootSyllables.${count}`, hasPrefix, hasSuffix);
    }
  }
  if (morphology.morphophonemicPolicy !== undefined) {
    assertRecord(morphology.morphophonemicPolicy, "morphology.morphophonemicPolicy");
    const preserve = morphology.morphophonemicPolicy.preserveClusterLegality;
    if (preserve !== undefined && typeof preserve !== "boolean") throw new Error("morphology.morphophonemicPolicy.preserveClusterLegality must be boolean");
  }
  validateList(morphology.prefixes, "morphology.prefixes", (affix, label) => {
    validateAffix(affix, label);
    if (affix.openFinalNucleusReplacements?.length) throw new Error(`${label}.openFinalNucleusReplacements is only supported on suffixes`);
  });
  validateList(morphology.suffixes, "morphology.suffixes", (affix, label) => {
    validateAffix(affix, label);
    validateList(affix.openFinalNucleusReplacements ?? [], `${label}.openFinalNucleusReplacements`, (rule, rl) => {
      assertNonEmptyStrings(rule.sources, `${rl}.sources`);
      if (!rule.sources.length) throw new Error(`${rl}.sources must be a non-empty array`);
      if (rule.stress !== undefined) validateStress(rule.stress, `${rl}.stress`);
      if (!Array.isArray(rule.replacements) || !rule.replacements.length) throw new Error(`${rl}.replacements must be a non-empty array`);
      let total = 0;
      for (const [sound, weight, coda = []] of rule.replacements) {
        if (!sound || typeof sound !== "string") throw new Error(`${rl}.replacements contains an empty sound`);
        assertNonNegativeFinite(weight, `${rl}.replacements weight for "${sound}"`);
        assertKnownSounds(coda, codaSounds, `${rl}.replacements coda for "${sound}"`);
        total += weight;
      }
      assertPositiveFinite(total, `${rl}.replacements total weight`);
      if (rule.probability !== undefined) assertProbability(rule.probability, `${rl}.probability`);
    });
  });
}

export function computeSonorityLevels(config: LanguageConfig): Map<Phoneme, number> {
  return inventorySonorityLevels(config.phonology.phonemes, config.phonology.sonorityHierarchy);
}

export function sonorityClass(p: Phoneme, config: Pick<PhonologyConfig, "sonorityHierarchy">): number {
  return config.sonorityHierarchy.mannerOfArticulation[p.mannerOfArticulation] ?? 0;
}
