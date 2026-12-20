import {
  inventorySonorityLevels,
  type SonorityHierarchy,
} from "../utils/sonority.js";
import { matchesPhoneme, type PhonemeSelector } from "../utils/phonemes.js";
import { VOWEL_LETTERS } from "../utils/letters.js";
import { assertOptionalObjectSetting, optionalSetting } from "./optional-setting.js";
import {
  isWithinLetterLengthBand, MAX_FORCED_SYLLABLE_COUNT, resolveLetterLengthBounds, ROOT_ATTEMPT_CRITERIA,
} from "../core/length-semantics.js";
import {
  Phoneme,
  Grapheme,
  GraphemeCondition,
  MorphologyTemplate,
  GraphemeReading,
} from "../types.js";
import { validateFittedStressTable } from "../core/fitted-stress.js";
import { validateInflections, type FittedInflections } from "../core/morphology/inflections.js";
import type { FittedStressTable } from "../core/fitted-stress-data.js";
import { LEGACY_SYLLABLE_WEIGHT } from "../core/syllable-weight.js";
import { FITTED_PAIR_TRIGRAM_WRITER_ID } from "../core/writers/fitted-pair-trigram.js";
import { selectedWriterId } from "../core/writers/registry.js";
import type { SyllableWeightPolicy } from "../core/syllable-weight.js";
// ---------------------------------------------------------------------------
// Repair constraint types
// ---------------------------------------------------------------------------

/** Pre-stress root repairs applied by English and by configs that omit `rootRepairs`. */
export const DEFAULT_ROOT_REPAIRS = Object.freeze([
  "repairClusters",
  "repairFinalCoda",
  "repairClusterShape",
  "repairHAfterBackVowel",
] as const);

export type RootRepairId = (typeof DEFAULT_ROOT_REPAIRS)[number];

function validateRootRepairs(repairs: readonly RootRepairId[] | undefined): void {
  if (repairs === undefined) return;
  if (!Array.isArray(repairs)) throw new Error("rootRepairs must be an array of repair IDs");
  for (const [index, id] of repairs.entries()) {
    if (!DEFAULT_ROOT_REPAIRS.includes(id)) {
      throw new Error(`rootRepairs[${index}] has unknown repair "${String(id)}". Expected one of ${DEFAULT_ROOT_REPAIRS.join(", ")}.`);
    }
  }
}

export interface ClusterConstraint {
  /** [coda sound, onset sound] pairs that are illegal across syllable boundaries. */
  banned?: [string, string][];
  /**
   * Rule-based boundary constraints expanded into banned pairs at runtime.
   *
   * Use these instead of large manual `banned` lists so new phonemes can be
   * incorporated by feature rather than by hand-enumerating every pair.
   */
  rules?: BoundaryClusterConstraintRule[];
  /** How to repair a banned cluster. */
  repair: "drop-coda" | "drop-onset";
}

/** Feature selector for filtering coda/onset inventories in boundary rules. */
export interface BoundaryPhonemeSelector {
  /** Restrict to these exact phoneme sounds. */
  sounds?: string[];
  /** Restrict by manner of articulation. */
  manner?: Phoneme["mannerOfArticulation"][];
  /** Restrict by place of articulation. */
  place?: Phoneme["placeOfArticulation"][];
  /** Restrict by voicing. */
  voiced?: boolean;
}

/** Optional coda↔onset feature relation applied after selector matching. */
export interface BoundaryPairRelation {
  /** Require same or different place of articulation. */
  place?: "same" | "different";
  /** Require same or different voicing. */
  voiced?: "same" | "different";
}

export interface BoundaryClusterConstraintRule {
  /**
   * `ban`: matching coda→onset pairs are banned.
   * `allow-only`: matching codas may only be followed by matching onsets.
   */
  mode: "ban" | "allow-only";
  /** Coda selector for this rule. */
  coda: BoundaryPhonemeSelector;
  /** Onset selector for this rule. */
  onset: BoundaryPhonemeSelector;
  /** Optional relation between coda and onset features. */
  relation?: BoundaryPairRelation;
  /** Explicit pairs to exempt from this rule. */
  except?: [string, string][];
}

export interface CodaConstraints {
  /** Phoneme sounds allowed in word-final position. Unlisted phonemes are dropped. */
  allowedFinal?: string[];
  /** Phoneme sounds that must never appear in coda position (any syllable). */
  bannedCodas?: string[];
  /** Require voicing agreement among obstruents in coda clusters. */
  voicingAgreement?: boolean;
  /** Require nasal+stop to agree in place of articulation. */
  homorganicNasalStop?: boolean;
  /**
   * Nucleus+coda combinations that are phonotactically illegal.
   * Prevents generation of impossible nucleus+coda pairings (e.g., /ɚŋ/).
   * Applied during coda selection to filter out banned codas before weighting.
   */
  bannedNucleusCodaCombinations?: Array<{
    /** Nucleus phoneme sounds (IPA symbols, e.g., ["ɚ"]). */
    nucleus: string[];
    /** Coda phoneme sounds that cannot follow these nuclei (e.g., ["ŋ"]). */
    coda: string[];
    /**
     * Also ban these consonants as the first onset phoneme of the next root
     * syllable when the nucleus's syllable is open, so the nucleus is never
     * directly followed by them inside a root (e.g. /ɚ/ + /r/, coda or onset).
     * Affix joins are exempt: English allows /ɚ r/ only across them
     * (overrule, interracial).
     */
    followingOnset?: boolean;
  }>;
  /**
   * Nuclei and coda consonants that may not follow an onset ending in one of
   * `onsetFinal` within a lexical-root syllable (e.g. /r/ or /dr/ before /ɚ/,
   * or before a coda /r/). The nucleus and coda are chosen after the onset, so
   * generation and nucleus repairs skip them. Affix syllables are exempt.
   */
  bannedOnsetRimeCombinations?: Array<{
    /** Last onset phoneme sounds (e.g. ["r"] covers /r/, /dr/ and /str/). */
    onsetFinal: string[];
    /** Nucleus sounds banned after these onsets. */
    nucleus?: string[];
    /** Coda sounds banned anywhere in the coda after these onsets. */
    coda?: string[];
  }>;
}

export interface ClusterLimits {
  /** Max phonemes in an onset cluster (English: 3 — /s/ + stop + liquid). */
  maxOnset: number;
  /** Max phonemes in a coda cluster (English: 3, or 4 with trailing /s/). */
  maxCoda: number;
  /** Phonemes that can extend coda beyond maxCoda (English: ["s", "z"]). */
  codaAppendants?: string[];
  /** Phonemes that can extend onset beyond normal limits as a prefix (English: ["s"]). */
  onsetPrependers?: string[];
  /** If provided, multi-consonant onsets must match an entry. Overrides pure SSP. */
  attestedOnsets?: string[][];
  /** If provided, multi-consonant codas must match an entry or prefix of one. */
  attestedCodas?: string[][];
}

export interface SonorityConstraints {
  /** Require rising sonority in onsets (English: true). */
  risingOnset: boolean;
  /** Require falling sonority in codas (English: true). */
  fallingCoda: boolean;
  /** Minimum sonority distance between adjacent cluster members (0 = equal OK). */
  minSonorityGap?: number;
  /** Phonemes exempt from sequencing (e.g. /s/ can violate sonority in "st-", "-ks"). */
  exempt?: string[];
}

// ---------------------------------------------------------------------------
// Reusable positional type
// ---------------------------------------------------------------------------

/** Data keyed by syllable position (onset / nucleus / coda). */
export type BySyllablePosition<T> = { onset: T; nucleus: T; coda: T };

// ---------------------------------------------------------------------------
// Derived articulation types (from Phoneme)
// ---------------------------------------------------------------------------

/** Manner of articulation values, derived from the Phoneme union. */
export type MannerOfArticulation = Phoneme["mannerOfArticulation"];

/** Place of articulation values, derived from the Phoneme union. */
export type PlaceOfArticulation = Phoneme["placeOfArticulation"];

// ---------------------------------------------------------------------------
// Sub-interfaces
// ---------------------------------------------------------------------------

export type { SonorityHierarchy } from "../utils/sonority.js";

/**
 * Syllable structure rules controlling how syllables are built.
 */
export interface SyllableStructureRules {
  /** Maximum onset cluster length (English: 3, e.g. /str-/ in "strong"). */
  maxOnsetLength: number;
  /** Maximum coda cluster length (English: 4, e.g. /-lpts/ in "sculpts"). */
  maxCodaLength: number;
  /** Maximum nucleus length (English: 1 — no complex nuclei). */
  maxNucleusLength: number;
  /** Root letter-length targets per root syllable count: [min, peak_min, peak_max, max]. */
  letterLengthTargets?: Record<number, [number, number, number, number]>;
  /**
   * Optional per-syllable-count, per-letter-length schedule for relaxed
   * letter-length acceptance. When `(syllables, letters)` is listed with
   * attempt index N (0-based) and that length lies inside the outer
   * `[min, max]` band from {@link letterLengthTargets}, a phoneme-matching
   * attempt may be relaxed-accepted from attempt N even if the band-derived
   * letter penalty exceeds the global relaxed cap. The schedule adds an
   * acceptance path alongside the global rule. Indices must fall within
   * the root retry budget. Band scoring still determines fallback ranking.
   * With a schedule enabled, sound-first opens in-band lengths one letter
   * outside the preferred range on the first attempt unless listed here.
   */
  letterLengthRelaxedAfter?: LetterSchedule & {
    /**
     * Override individual entries for bare words in the joint engine and trigram writer.
     * A fractional part gives the probability of waiting one additional attempt.
     * One draw per word rounds all its entries, preserving their order.
     */
    bare?: LetterSchedule;
  };
}

type LetterSchedule = Record<number, Record<number, number>>;

/**
 * Weighted probability tables controlling how syllable components are sized
 * and whether they appear at all. These are the "generation heuristics" that
 * shape how words *feel* — independent of the phoneme/grapheme inventory.
 */
export interface GenerationWeights {
  /** Onset length distributions: [lengthValue, weight][] */
  onsetLength: {
    /** Optional polysyllabic profile used with the root-final coda profile. */
    rootInitial?: RootInitialOnsetLengths;
    /** Weights when the word is monosyllabic. */
    monosyllabic: [number, number][];
    /** Weights when the previous syllable had no coda (hiatus avoidance). */
    followingNucleus: [number, number][];
    /** Default weights for polysyllabic onsets. */
    default: [number, number][];
    /** Weights for longer words (4+ syllables). Falls back to default if not set. */
    long?: [number, number][];
  };

  /** Coda length distributions */
  codaLength: {
    /** Audited final coda counts and lengths. Replacing the coda plan can omit this profile. */
    rootFinal?: RootFinalCodaProfile;
    /** Monosyllabic coda weights keyed by onset length. */
    monosyllabic: Record<number, [number, number][]>;
    /** Fallback for monosyllabic codas when onset length isn't in the map. */
    monosyllabicDefault: [number, number][];
    /** Non-zero coda length weights for polysyllabic words. */
    polysyllabicNonzero: [number, number][];
    /** Weight for zero-length coda when it's the last syllable. */
    zeroWeightEndOfWord: number;
    /** Weight for zero-length coda mid-word. */
    zeroWeightMidWord: number;
  };

  /** Percentage chances (0–100) controlling structural decisions. */
  probability: {
    /** Chance the first syllable has an onset. */
    hasOnsetStartOfWord: number;
    /** Chance a non-initial syllable has an onset when the previous has a coda. */
    hasOnsetAfterCoda: number;
    /** Chance a monosyllabic word has a coda. */
    hasCodaMonosyllabic: number;
    /** Chance the final syllable has a coda. */
    hasCodaEndOfWord: number;
    /** Chance a mid-word syllable has a coda. */
    hasCodaMidWord: number;
    /** Chance to append a final 's' phoneme. */
    finalS: number;
    /**
     * Chance (0–100) to extend a word-final singleton nasal coda with its
     * voiced homorganic stop (n→nd, m→mb, ŋ→ŋg).  Default: 0 (disabled).
     */
    nasalStopExtension?: number;
  };

  /** Boundary adjustment policy probabilities (0–100). */
  boundaryPolicy: {
    /** Chance to drop coda-final phoneme when boundary sonority is equal. */
    equalSonorityDrop: number;
    /** Chance to drop coda-final phoneme when coda rises toward boundary. */
    risingCodaDrop: number;
  };
}

/** Policy controls for vowel hiatus and post-vowel glide behavior. */
export interface HiatusPolicy {
  /**
   * Chance (0-100) of blocking a legacy plan decrement that creates a V.V
   * boundary. With a sampled root-initial onset profile, a positive value
   * reserves one consonant per medial boundary and protects those slots.
   */
  planGuardProbability: number;
  /**
   * Multiplier applied to /j,w/ onset weights after open syllables.
   * Lower values make these glides rarer while keeping them possible.
   */
  postVowelGlideMultiplier: number;
  /** Weighted fallback onsets used for root-level residual hiatus repair. */
  fallbackBridgeOnsets: [string, number][];
}

/** Relative weights for repeated sounds in lexical roots. */
export interface RootRepetitionPolicy {
  /** Minimum root syllable count for the two nucleus multipliers. Defaults to three. */
  minimumNucleusSyllables?: number;
  /** Weight multiplier for a nucleus that would extend two equal nuclei in a row. */
  tripleNucleusMultiplier?: number;
  /** Probability multiplier when vowel reduction would create a three-nucleus run in a root. */
  tripleReductionMultiplier?: number;
  /** Weight multiplier for a coda that starts with the last sound of its onset. */
  matchingCodaMultiplier?: number;
  /** Overrides for individual matching consonants, keyed by phoneme sound. */
  matchingCodaOverrides?: Readonly<Record<string, number>>;
  /** Coda-initial sounds whose probability is preserved when redistributing a penalty. */
  preserveCodaInitials?: readonly string[];
}

/** Thin a specific medial join before the fitted engine realigns the onset. */
export interface MedialCodaDrop {
  readonly coda: readonly string[];
  readonly onsetInitial: string;
  /** Complete right syllables (onset, nucleus, coda) exempt from the drop. */
  readonly keepBefore: readonly (readonly string[])[];
  /** Percentage chance of dropping the last coda phone. */
  readonly probability: number;
}

/** One permitted singleton onset change after an exact root coda. */
export interface MedialOnsetAlternation {
  readonly coda: readonly string[];
  readonly source: string;
  readonly target: string;
  /** Each rime is one nucleus sound followed by its complete coda. */
  readonly rimes: readonly (readonly [string, ...string[]])[];
}

export interface UnstressedNucleusAlternation {
  readonly source: string;
  readonly target: string;
  /** A percentage from 0 through 100. */
  readonly probability: number;
}

/** A final vowel choice conditioned on the complete following coda. */
export interface FinalNucleusAlternation extends UnstressedNucleusAlternation {
  /** An empty coda matches open syllables. */
  readonly coda: readonly string[];
  /** Preserve this vowel after these onset-final sounds. */
  readonly preserveAfter?: readonly string[];
  /** Also apply before suffixes that leave stress alone. */
  readonly beforeNeutralSuffix?: boolean;
}

/** Lexical vowel choices at the edges of a polysyllabic root. */
export interface UnstressedRootNuclei {
  readonly initial: readonly UnstressedNucleusAlternation[];
  readonly final: readonly UnstressedNucleusAlternation[];
  /** Exact matches take precedence over the general final alternation. */
  readonly finalByCoda?: readonly FinalNucleusAlternation[];
  /** Keep the existing vowel before these coda-initial sounds. */
  readonly preserveCodaInitials?: readonly string[];
}

/** Shared default fallback bridge onsets used to repair vowel hiatus. */
export function defaultFallbackBridgeOnsets(): [string, number][] {
  return [["h", 100]];
}

/**
 * Target root phoneme-length distribution (affixes excluded).
 *
 * Each tuple is `[phonemeCount, weight]`. Weights are relative and do not need
 * to sum to 100.
 *
 * **Required** on {@link LanguageConfig}. Generation samples a target phoneme
 * count from this distribution before building syllables.
 *
 * @since 0.6.0
 */
export type PhonemeLengthWeights = [number, number][];

/**
 * Mapping from target root phoneme length to root syllable-count distribution.
 *
 * **Required** on {@link LanguageConfig}. For each phoneme count in
 * {@link PhonemeLengthWeights}, there must be a corresponding entry here
 * mapping to feasible syllable counts with weights.
 *
 * Example:
 * ```ts
 * {
 *   4: [[1, 88], [2, 12]],
 *   6: [[2, 68], [3, 30], [4, 2]]
 * }
 * ```
 *
 * @since 0.6.0
 */
export type PhonemeToSyllableWeights = Record<number, [number, number][]>;

export interface FixedPrimaryStressRules {
  type: "fixed";
  fixedPosition: number;
}

export interface InitialPrimaryStressRules {
  type: "initial";
}

export interface PenultimatePrimaryStressRules {
  type: "penultimate";
}

export interface WeightSensitivePrimaryStressRules {
  type: "weight-sensitive";
  disyllabicWeights: [number, number];
  polysyllabicWeights: {
    heavyPenult: number;
    lightPenult: number;
    antepenultHeavy: number;
    antepenultLight: number;
    initial: number;
  };
}

export interface OTPrimaryStressRules {
  type: "ot";
  otConfig: import("../core/ot-stress.js").OTStressConfig;
}

export type PrimaryStressRules =
  | FixedPrimaryStressRules
  | InitialPrimaryStressRules
  | PenultimatePrimaryStressRules
  | WeightSensitivePrimaryStressRules
  | OTPrimaryStressRules;

export interface SecondaryStressRules {
  enabled: boolean;
  probability: number;
  heavyWeight: number;
  lightWeight: number;
  candidateWindow: "first-three" | "all-nonprimary";
  /** Overrides the probability of stressing a selected root-final nucleus. */
  finalNucleusProbabilities?: Readonly<Record<string, number>>;
}

export interface RhythmicStressRules {
  enabled: boolean;
  probability: number;
  requireUnstressedNeighbors: boolean;
}

export interface StressNucleusRules {
  /** Primary-stressed nuclei are replaced when their sound is banned. */
  stressedNucleusBan?: string[];
  /** Nuclei excluded from secondary stress, including after affixation. */
  secondaryStressBan?: string[];
  unstressedNucleusBoost?: Record<string, number>;
}

/**
 * Declarative stress assignment rules for pronunciation generation.
 */
export interface StressRules {
  /** Shared quantity/weight analysis; omission preserves legacy decisions. */
  syllableWeight?: SyllableWeightPolicy;
  primary: PrimaryStressRules;
  secondary: SecondaryStressRules;
  rhythmic: RhythmicStressRules;
  nucleus: StressNucleusRules;
  /** Rule-based stress names no table; {@link FittedStressRules} does. */
  fitted?: never;
}

/**
 * Stress drawn as one whole pattern from a table of dictionary counts. The
 * table replaces the primary, secondary, rhythmic and syllable-weight rules,
 * so a config names either those or a table. `validateConfig` rejects a mix.
 */
export interface FittedStressRules {
  /** Pattern and nucleus counts, in the shape `npm run fit:stress-table` writes. */
  fitted: FittedStressTable;
  nucleus: StressNucleusRules;
}

export type SyllableIndexClass = "initial" | "medial" | "final";

/**
 * Feature-based selector for aspiration targets.
 */
export interface AspirationTargetSelector {
  /** Which syllable segment to match. */
  segment: "onset" | "nucleus" | "coda";
  /** Optional index inside the segment (defaults to first element). */
  index?: number;
  /** Restrict by phoneme sound. */
  sounds?: string[];
  /** Restrict by manner of articulation. */
  manner?: Phoneme["mannerOfArticulation"][];
  /** Restrict by place of articulation. */
  place?: Phoneme["placeOfArticulation"][];
  /** Restrict by voicing. */
  voiced?: boolean;
}

/**
 * Predicate evaluated for each syllable when deciding aspiration probability.
 */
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

/**
 * Language-level aspiration behavior for pronunciation output.
 *
 * Aspiration eligibility is driven by explicit target selectors plus
 * ordered probability rules.
 */
export interface AspirationRules {
  enabled: boolean;
  targets: AspirationTargetSelector[];
  rules: AspirationRule[];
  fallbackProbability: number;
}

export interface ResolvedAspirationRules {
  enabled: boolean;
  targets: AspirationTargetSelector[];
  rules: AspirationRule[];
  fallbackProbability: number;
}

export interface ResolvedStressRules {
  syllableWeight: SyllableWeightPolicy;
  primary: PrimaryStressRules;
  secondary: SecondaryStressRules;
  rhythmic: RhythmicStressRules;
  nucleus: StressNucleusRules;
}

/**
 * A single vowel-reduction mapping: source vowel → target reduced vowel
 * with an associated probability.
 */
export interface VowelReductionRule {
  /** Source vowel IPA symbol */
  source: string;
  /** Target reduced vowel IPA symbol */
  target: string;
  /** Reduction probability 0-100 */
  probability: number;
  /**
   * Absolute probability at the end of the word or its lexical root, before
   * coda and secondary-stress modifiers. Opts the source into reduction at
   * these positions even if the inventory classifies it as tense.
   */
  finalProbability?: number;
  /**
   * Probability multipliers keyed on the sound right after the vowel in its
   * own syllable (the first coda consonant). The first entry whose selector
   * matches that consonant applies; open syllables and unmatched codas keep the
   * full probability. A multiplier of 0 blocks the rule before those sounds.
   */
  codaModifiers?: VowelReductionCodaModifier[];
}

/**
 * A coda-conditioned multiplier on one {@link VowelReductionRule}. The
 * selector fields match the first coda consonant as `matchesPhoneme` does
 * (every given field must match; an entry with none matches any consonant).
 */
export interface VowelReductionCodaModifier {
  /** Restrict by phoneme sound. */
  sounds?: string[];
  /** Restrict by manner of articulation. */
  manner?: Phoneme["mannerOfArticulation"][];
  /** Restrict by place of articulation. */
  place?: Phoneme["placeOfArticulation"][];
  /** Restrict by voicing. */
  voiced?: boolean;
  /** Multiplier (0.0-1.0) on the rule's probability; 0 blocks reduction. */
  multiplier: number;
}

/**
 * Configuration for vowel reduction in unstressed syllables.
 *
 * Stress-timed languages (e.g. English) reduce unstressed vowels toward
 * a central vowel (typically schwa /ə/).  Tense vowels and diphthongs
 * resist reduction more than lax monophthongs.
 */
export interface VowelReductionConfig {
  /** Whether vowel reduction is enabled at all. */
  enabled: boolean;
  /** Per-vowel reduction rules. Vowels not listed are immune. */
  rules: VowelReductionRule[];
  /** Whether secondary-stressed syllables can reduce */
  reduceSecondaryStress: boolean;
  /** Probability multiplier for secondary stress (0-100), applied on top of per-vowel probability */
  secondaryStressProbability?: number;
  /** Positional probability multipliers (0.0-1.0) */
  positionalModifiers?: {
    wordInitial?: number;
    wordMedial?: number;
    wordFinal?: number;
  };
}

/** Read a primary-stressed vowel at the start of an unaffixed two-syllable root. */
export interface StressedRootOpening {
  /** The single lowercase letter selected for the vowel. */
  readonly letter: string;
  /** The next consonant, in either the first coda or the second onset. */
  readonly following: string;
  readonly source: string;
  readonly target: string;
}

/**
 * Grouped pronunciation controls for stress, aspiration, and reduction.
 *
 * This is the canonical pronunciation entrypoint on LanguageConfig.
 */
export interface PronunciationConfig {
  /** Alternative initial vowel before a consonant in bare two-syllable words. */
  stressedRootOpening?: StressedRootOpening;
  /** Stress assignment rules, or a fitted table that stands in for them. */
  stress: StressRules | FittedStressRules;
  /** Aspiration behavior for pronunciation output. */
  aspiration?: AspirationRules;
  /** Vowel reduction settings for unstressed syllables. */
  vowelReduction?: VowelReductionConfig;
}

// ---------------------------------------------------------------------------
// Doubling & Spelling Rules
// ---------------------------------------------------------------------------

/** A sound-specific doubling: /phoneme/ spelled `from` may be written `to`, read as `reading`. */
export interface DoublingRealization {
  phoneme: string;
  from: string;
  to: string;
  reading: GraphemeReading;
  allowInCodaCluster?: boolean;
  /** Restrict this correspondence to the medial closure pass after root selection. */
  scope?: "medial-closure";
}

export interface MedialClosureSpelling {
  phoneme: string;
  from: readonly string[];
  /** Explicit profile override. Omit to require a matching sound-specific realization. */
  to?: string;
  /** Complete run of vowel letters at the start of the following nucleus spelling. */
  beforeVowelLetters?: readonly string[];
  /** Override the root-length percentage for a complete vowel-letter run owned by the following nucleus. */
  probabilityByVowelLetters?: Readonly<Record<string, number>>;
  /** Require a consonant letter in the root after that vowel-letter run. */
  requireFollowingConsonant?: boolean;
  /** Final vowel whose complete spelling permits a closure under suppressBeforeTense. */
  allowBeforeTenseFinal?: { phoneme: string; spellings: readonly string[] };
  probability: MedialOnsetDoubling["probability"];
}

export interface MedialOnsetDoubling {
  /** Match the preceding stressed vowel's sound and complete spelling. */
  nucleusSpellings: Readonly<Record<string, string>>;
  /** Single-letter onset sounds with a matching sound-specific doubling realization. */
  consonants: readonly string[];
  /** Percentages for new opportunities in two-, three-, and longer-syllable roots. */
  probability: { two: number; three: number; longer: number };
  /** Alternative consonant spellings that mark the preceding vowel as short. */
  closureSpellings?: {
    nucleusSpellings: Readonly<Record<string, string>>;
    forms: readonly MedialClosureSpelling[];
  };
}

/**
 * Language-level consonant doubling strategy.
 * Controls how a language signals vowel length/quality through consonant spelling.
 */
export interface DoublingConfig {
  /** Master switch. */
  enabled: boolean;
  /** What triggers doubling. */
  trigger: "lax-vowel" | "gemination" | "none";
  /** Base probability (0-100) when trigger condition is met. */
  probability: number;
  /** Max doubled consonants per word. */
  maxPerWord: number;
  /** Sounds or source letters excluded from ordinary doubling, including a reused ordinary realization. */
  neverDouble: string[];
  /** Word-final doubling restricted to these sounds only. */
  finalDoublingOnly?: string[];
  /** Suppress doubling after vowels that were reduced (schwa substitution). */
  suppressAfterReduction: boolean;
  /** Suppress doubling when the next nucleus is tense or a diphthong. */
  suppressBeforeTense: boolean;
  /** Probability modifier for unstressed syllable context (0.0-1.0). */
  unstressedModifier?: number;
  /** No effect: the stage that applied it was removed with the legacy writer (#669). Still validated. */
  medialOnset?: MedialOnsetDoubling;
  /** Sound-specific support for ordinary doubling and inherited medial closures.
   * An empty list disables both. Explicit medial closure replacements are independent.
   * Omission uses legacy doubling.
   * When spreading English config to use legacy overrides, set realizations: undefined.
   */
  realizations?: readonly DoublingRealization[];
  /** Legacy map from selected grapheme forms to results; ignored when realizations is present. */
  doubledForms?: Record<string, string>;
  /** Sounds that should never double word-finally. */
  neverDoubleFinal?: string[];
  /**
   * Nucleus spellings after which a following consonant is never doubled and a
   * doubled spelling (a realized doubled form of its sound, such as ck, or a repeated consonant letter such
   * as `ssi`) is not chosen while another candidate remains, e.g. `["ea"]`.
   */
  neverDoubleAfter?: string[];
}

/**
 * A single vowel-grapheme swap for the silent-e rule.
 * When a word ends in a single consonant grapheme preceded by a long vowel,
 * the vowel's "long" grapheme can be replaced with its "short" form and a
 * silent 'e' appended to signal the long pronunciation.
 */
export interface SilentESwap {
  /** IPA phoneme sound this swap applies to (e.g. "eɪ", "i:", "aɪ"). */
  phoneme: string;
  /** The "long" grapheme form to look for (e.g. "ai", "ee", "igh"). */
  from: string;
  /** The "short" replacement form (e.g. "a", "e", "i"). */
  to: string;
}

/**
 * Configuration for the silent-e (magic-e / split digraph) spelling pattern.
 *
 * When enabled, word-final VCe patterns are created by replacing a long-vowel
 * grapheme with its short counterpart and appending silent 'e'. This only
 * applies when the word ends in a single consonant grapheme.
 */
/**
 * A consonant sound that always receives a trailing silent-e word-finally,
 * regardless of the preceding vowel's length (orthographic convention).
 * E.g. English words never end in bare 'v': "give", "love", "have".
 */
export interface SilentEAppendRule {
  /** IPA consonant sound (e.g. "v", "z"). */
  sound: string;
  /** Probability (0-100) of appending silent-e when this sound is word-final. */
  probability: number;
}

export interface SilentEConfig {
  /** Master switch. */
  enabled: boolean;
  /** Probability (0-100) of applying when the pattern is eligible. */
  probability: number;
  /** Vowel grapheme swaps that define eligible patterns. */
  swaps: SilentESwap[];
  /**
   * Consonant sounds (IPA) where silent-e should NOT be applied.
   * E.g. /w/, /h/, /j/ — English never uses silent-e after these.
   */
  excludedCodas?: string[];
  /**
   * Consonant sounds where silent-e is always appended word-finally,
   * regardless of vowel length. This is purely orthographic — the vowel
   * sound doesn't change. E.g. English "v" → "give", "love", "have".
   */
  appendAfter?: SilentEAppendRule[];
  /**
   * Limits the swap to codas where the split still reads long (#470). Without
   * it, any one- or two-consonant coda qualifies.
   */
  codaLimit?: SilentECodaLimit;
}

/**
 * Where a split vowel (a + n + e) still reads long. The swap's random draw is
 * still taken, so a blocked split does not consume a different number of draws.
 */
export interface SilentECodaLimit {
  /** Nucleus phonemes (IPA) the limit applies to; other swaps keep any one- or two-consonant coda. */
  phonemes: string[];
  /**
   * Two-consonant codas that still read long when split, per limited phoneme,
   * as sound sequences (/eɪ/: ["n", "dʒ"] in change). Any other two-consonant
   * coda blocks the swap (rinse, not /raɪns/).
   */
  clusters?: Record<string, string[][]>;
  /** One-consonant codas the marker cannot reach across for those phonemes (ŋ in singe). */
  heldCodas?: string[];
  /** Optional per-nucleus allowlists for splits across a single coda sound. */
  singleCodas?: Record<string, string[]>;
}

/**
 * A post-selection spelling rule (regex-based transformation on written output).
 */
export interface SpellingRule {
  /** Human-readable name for debugging. */
  name: string;
  /**
   * Regex pattern to match in the written form.
   *
   * Must stay productive: exact whole-word anchored rewrites belong in
   * {@link GapSpelling}, not in `spellingRules`.
   */
  pattern: string;
  /** Regex flags (default: "g"). */
  flags?: string;
  /** Replacement string (can use $1, $2 capture groups). */
  replacement: string;
  /** Probability (0-100) of applying when matched. Default: 100. */
  probability?: number;
  /** When to apply: "syllable" (per-syllable), "word" (full word), or "both" (default). */
  scope?: "syllable" | "word" | "both";
  /** Skip a syllable rule when the next root syllable starts with a vowel. */
  skipBeforeVowel?: boolean;
  /**
   * Phoneme roles the matched letters must spell. Each entry names a capture
   * group and the syllable segment whose phonemes must own every letter in it,
   * as recorded by the grapheme/phoneme alignment. A match that fails any entry
   * is left unchanged and draws no probability roll. Only valid with
   * `scope: "syllable"`, where every letter belongs to the root's alignment,
   * and the pattern's capture groups must spell the whole match in order.
   *
   * Letters alone cannot tell consonantal `y` in "yet" from vowel `y` in "type",
   * so a rule about vowel letters should require them to spell the nucleus.
   */
  letterRoles?: SpellingRuleLetterRole[];
}

/** A capture group of a {@link SpellingRule} and the segment that must own its letters. */
export interface SpellingRuleLetterRole {
  /** 1-based capture group index in `pattern`. */
  group: number;
  /** Syllable segment of the phonemes the group's letters must spell. */
  segment: "onset" | "nucleus" | "coda";
  /** If set, the group's letters must also spell one of these phonemes (IPA). */
  sounds?: string[];
}

export type GapSpellingTargetLayer =
  | "grapheme"
  | "spellingRule"
  | "phonotactics"
  | "morphology"
  | "unknown";

/**
 * A bare-word spelling override used to capture exact phoneme→surface mappings
 * that the current foundational rules do not yet model productively.
 *
 * As the catalog grows, repeated patterns in these entries should inform more
 * general phonotactic, orthographic, or morphological rules that can replace
 * individual overrides over time.
 */
export interface GapSpelling {
  /** Human-readable name for trace output, debugging, and audits. */
  name: string;
  /** Full flattened phoneme sequence for the word. */
  phonemes: string[];
  /** Final written form that should win for this exact sequence. */
  replacement: string;
  /** Relative selection weight when multiple variants share the same phonemes. */
  weight?: number;
  /**
   * Which foundational rule family this entry most likely belongs to.
   *
   * This is audit/trace metadata and does not change when the override applies:
   * gap spellings remain exact bare-word overrides.
   */
  targetLayer: GapSpellingTargetLayer;
  /**
   * Optional hyphenated written form. Defaults to {@link replacement} when
   * omitted.
   */
  hyphenated?: string;
}

// ---------------------------------------------------------------------------
// Written-form constraints
// ---------------------------------------------------------------------------

export interface WrittenFormConstraints {
  /** Trigram spellings licensed for an entire word consisting of one vowel. */
  oneLetterWords?: { phoneme: string; letter: string; share: number }[];
  /** Explicit opt-in: budgets yield to licensed phone coverage. Omission retains legacy repairs. */
  policy?: "preserve-phones";
  /**
   * Max consecutive consonant grapheme units allowed. Default: 4.
   *
   * Multi-letter graphemes (e.g. "ch", "sh", "tch") count as a single unit.
   * For example, "tchstr" tokenizes to ["tch", "s", "t", "r"] = 4 units.
   */
  maxConsonantGraphemes?: number;

  /**
   * Consonant digraphs/trigraphs treated as atomic grapheme units.
   * Longest-match-first during tokenization. Order matters: longer entries first.
   * Default for English: ["tch", "dge", "ch", "sh", "th", "ng", "ph", "wh", "ck"]
   */
  consonantGraphemes?: string[];

  /**
   * Max consecutive raw consonant *letters* (not grapheme units) allowed.
   * Applied as a second pass after grapheme-aware repair.
   */
  maxConsonantLetters?: number;

  /**
   * Max consecutive consonant letters allowed at the end of a word.
   * Applied after general consonant repairs. Trims from the interior
   * of the final consonant cluster. Default: no limit.
   */
  maxFinalConsonantLetters?: number;

  /**
   * Max consecutive vowel *letters* (a, e, i, o, u, y) allowed.
   * Applied after consonant repairs. Default: no limit.
   * The writer preserves a selected terminal-y vowel spelling as a complete
   * unit, including final i → y spelling. Other runs retain this raw-letter cap.
   */
  maxVowelLetters?: number;

  /** Orthographic repair rules applied after grapheme generation. */
  orthographicRepairs?: OrthographicRepair[];

  /**
   * Respellings of a hard consonant letter that its written neighbours would
   * misread (English `c` for /k/ before e/i/y). Applied to the root after
   * syllable rules and silent-e, before word rules.
   */
  hardLetters?: HardLetterRespelling[];

  /** Whole-unit spellings to repair after word rules, using the attached root's next letter. */
  letterContexts?: LetterContextRespelling[];
}

export interface LetterContextRespelling {
  name: string;
  phoneme: string;
  /** Longest first, so a complete digraph can be replaced as one unit. */
  forms: string[];
  hardBefore: string[];
  /** Flag when this spelling ends the root (e.g. root-final `ch` for /k/). */
  atRootEnd?: boolean;
  replacement: string;
  /** Restrict to an onset immediately before one of these nuclei. */
  onsetBefore?: string[];
}

/**
 * A single-letter spelling of a hard consonant that reads soft before some
 * letters, as English `c` for /k/ does before e, i and y. Grapheme selection
 * sees only the next phoneme, so the next letter is checked once the root is
 * written, and a misread letter is respelled. Only letters that the alignment
 * traces to a unit of `phoneme` are checked, so a soft `c` for /s/ is untouched.
 */
export interface HardLetterRespelling {
  /** Rule name, recorded in the trace. */
  name: string;
  /** Phoneme whose spelling is checked (k). */
  phoneme: string;
  /** The single letter that reads soft (c). */
  letter: string;
  /** Letters before which `letter` reads soft (e, i, y). A planned suffix's first letter counts. */
  softBefore: string[];
  /** Replacement directly after a single vowel letter spelling one of `shortVowels` (ck: panicking, jacket). */
  afterShortVowel: string;
  /** Replacement everywhere else (k: skin, turkey, seeking). */
  otherwise: string;
  /** Vowel phonemes that count as short for `afterShortVowel`. */
  shortVowels: string[];
  /**
   * Also respell a unit already written `afterShortVowel` that does not follow
   * a short single vowel letter, as `otherwise` (urck → urk, eack → eak).
   */
  onlyAfterShortVowel?: boolean;
  /**
   * Also respell `letter` at the end of the root, where English writes it only
   * after a short i or a (panic, maniac): `ck` after another short vowel
   * letter (spec → speck), `k` after a consonant or long vowel (desk, seek).
   * Absent: only `softBefore` applies.
   */
  rootFinal?: {
    /** Root letters that may follow `letter` and still leave it final (s, se: desks). */
    tails: string[];
    /** Short single vowel letters after which a final `letter` is kept (i, a). */
    keepAfter: string[];
    /** First letters of a following suffix before which a final `letter` is kept (t: action; a: medical). */
    keepBefore: string[];
  };
}

/** A post-write orthographic repair rule. */
export interface OrthographicRepair {
  /** Human-readable name. */
  name: string;
  /** Regex to test on the junction between adjacent syllable written forms. */
  boundaryMatch: RegExp;
  /** String to insert between the syllables when the match fires. */
  insert: string;
}

// ---------------------------------------------------------------------------
// Main interface
// ---------------------------------------------------------------------------

/** Cluster weight multipliers; weights below 0.01 are hard bans. */
export interface ClusterWeights {
  /** Weights for onset clusters. */
  onset?: Record<string, number>;
  /** First-onset weight multipliers, keyed by preceding root coda sound and then onset sound. */
  boundary?: Readonly<Record<string, Readonly<Record<string, number>>>>;
  /** Weights for coda clusters. */
  coda?:
    | Record<string, number>
    | {
      /** Weights for word-final syllable codas. */
      final?: Record<string, number>;
      /** Weights for non-final syllable codas. */
      nonFinal?: Record<string, number>;
    };
}

/**
 * Complete language configuration capturing the phonological system
 * needed to generate words in a given language.
 *
 * `sonorityLevels` is intentionally excluded — it is derived data that
 * should be computed from the `sonorityHierarchy` and `phonemes` using
 * {@link computeSonorityLevels} to guarantee consistency.
 */
export interface LanguageConfig {
  /** Language identifier (e.g., "en", "es", "fr") */
  id: string;
  /** Human-readable language name */
  name: string;
  /**
   * Root phoneme engine id. Omission selects `legacy-weighted`; the built-in
   * English config selects `joint-rime-onset`. The generator builds that
   * engine from this config; there is no plugin loading.
   */
  rootEngine?: string;
  /**
   * Writer id: the stage that spells the root's sounds. Omission selects
   * `fitted-pair-trigram`, which the built-in English config also names. The
   * generator builds that writer from this config; there is no plugin loading.
   */
  writer?: string;
  /** Structural repairs to run before root stress, in order. Omission uses DEFAULT_ROOT_REPAIRS. An empty list skips them. */
  rootRepairs?: readonly RootRepairId[];

  /**
   * Full phoneme inventory for this language.
   *
   * **Invariant:** must equal the union of all values in {@link phonemeMaps}.
   * Both are kept for ergonomics — flat iteration vs. positional lookup.
   */
  phonemes: Phoneme[];
  /**
   * Phonemes grouped by syllable position.
   * Keys are IPA symbols (e.g., "p", "æ"); values are all Phoneme
   * objects matching that sound in the given position.
   */
  phonemeMaps: BySyllablePosition<Map<string, Phoneme[]>>;

  /** Grapheme (spelling) mappings for each phoneme */
  graphemes: Grapheme[];
  /**
   * Graphemes grouped by syllable position.
   * Keys are IPA phoneme symbols; values are all Grapheme spelling
   * options for that phoneme in the given position.
   */
  graphemeMaps: BySyllablePosition<Map<string, Grapheme[]>>;
  /**
   * Reusable grapheme condition presets keyed by alias name.
   * Grapheme-level condition fields override alias fields when both are present.
   */
  graphemeConditionAliases?: Record<string, Omit<GraphemeCondition, "alias">>;

  /**
   * Phonotactic constraints: patterns for invalid clusters.
   * Each entry is a regex source string (e.g. `"sr"`, `"ʃh"`).
   * Stored as strings for JSON-serializability; compiled to RegExp at
   * runtime by {@link buildRuntime} in the generator.
   *
   * Uses `boundary` (cross-syllable) rather than `nucleus` since nuclei
   * are not cluster-constrained.
   */
  invalidClusters: {
    onset: string[];
    coda: string[];
    boundary: string[];
  };

  /** Sonority hierarchy used for cluster validation */
  sonorityHierarchy: SonorityHierarchy;

  /** Rules governing syllable structure */
  syllableStructure: SyllableStructureRules;

  /** Weighted probability tables for generation heuristics. */
  generationWeights: GenerationWeights;
  /** Policy knobs for hiatus prevention and post-vowel glide behavior. */
  hiatusPolicy?: HiatusPolicy;
  /** Optional dissimilation weights for lexical roots. */
  rootRepetition?: RootRepetitionPolicy;
  /** First matching rule applies to the drawn join before onset realignment. */
  medialCodaDrops?: readonly MedialCodaDrop[];
  /** Ordered singleton onset changes for completed joint-rime-onset roots. */
  medialOnsetAlternations?: readonly MedialOnsetAlternation[];
  /** Rebalance unstressed root-edge vowels before spelling. */
  unstressedRootNuclei?: UnstressedRootNuclei;

  /**
   * Required top-down targets for root generation, excluding affixes.
   *
   * Generation first samples a target phoneme count from this distribution,
   * then samples a compatible syllable count via {@link phonemeToSyllableWeights}.
   */
  phonemeLengthWeights: PhonemeLengthWeights;

  /**
   * Required mapping from target root phoneme count to root syllable-count
   * probabilities.
   */
  phonemeToSyllableWeights: PhonemeToSyllableWeights;

  /** Pronunciation behavior (stress, aspiration, and reduction). */
  pronunciation: PronunciationConfig;

  /** Consonant doubling strategy. */
  doubling?: DoublingConfig;

  /** Silent-e (magic-e / split digraph) configuration. */
  silentE?: SilentEConfig;

  /**
   * Bare-word spelling overrides keyed by exact phoneme sequence. No longer
   * applied (#669); a nonempty list still switches off the pair trigram's
   * one-letter words and initial spellings and the `stressedRootOpening`
   * reading. Still validated.
   */
  gapSpellings?: GapSpelling[];

  /** Post-selection spelling adjustments. */
  spellingRules?: SpellingRule[];

  /** Cross-syllable consonant cluster repair constraints. */
  clusterConstraint?: ClusterConstraint;

  /** Word-final coda repair constraints. */
  codaConstraints?: CodaConstraints;

  /**
   * When true, checked vowels /ɪ ɛ æ ʌ ʊ/ are banned at an open final base-word
   * edge (English stressed open checked finals). Independent of nucleusWordPosition
   * so closed-final legacy weights stay intact.
   */
  forbidOpenCheckedFinal?: boolean;

  /** Feature-based cluster length and shape constraints. */
  clusterLimits?: ClusterLimits;

  /** Feature-based sonority sequencing constraints. */
  sonorityConstraints?: SonorityConstraints;

  /** Written-form readability constraints. */
  writtenFormConstraints?: WrittenFormConstraints;

  /** Morphological word-formation configuration. */
  morphology?: MorphologyConfig;

  /**
   * Cluster-specific frequency weights to suppress over-represented phoneme combinations.
   *
   * Supports both uniform weights (applied to all positions) and position-based weights
   * (final vs. non-final syllables), allowing fine-grained control over word-final
   * pseudo-plurals (e.g., "ts", "ns") vs. legitimate mid-word clusters.
   *
   * **Uniform format (backwards compatible):**
   * ```ts
   * clusterWeights: {
   *   coda: {
   *     "n,s": 0.3  // Apply to all positions
   *   }
   * }
   * ```
   *
   * **Position-based format (recommended):**
   * ```ts
   * clusterWeights: {
   *   coda: {
   *     final: {
   *       "t,s": 0.03,  // Aggressive reduction for word-final position
   *       "n,s": 0.03
   *     },
   *     nonFinal: {
   *       "t,s": 0.4,   // Moderate reduction for mid-word
   *       "n,s": 0.4
   *     }
   *   }
   * }
   * ```
   *
   * When position-based weights are present, they take precedence over uniform weights.
   * If a cluster is not found in the position-specific map, it falls back to the uniform
   * weight (if defined), or 1.0 (no reduction).
   */
  clusterWeights?: ClusterWeights;

  /**
   * Word-final coda clusters that are hard-banned (e.g. English /bs/, /bz/, /gs/, /gz/).
   * Formerly disguised as near-zero `clusterWeights.coda.final` entries. The weights may
   * remain as legacy engine data; morphology and shared legality read this list instead.
   */
  bannedWordFinalCodas?: readonly (readonly string[])[];
}

export interface RootFinalCodaProfile {
  counts: Readonly<Record<string, number>>;
  lengths: Readonly<Record<number, Readonly<Record<number, readonly (readonly [number, number])[]>>>>;
}

type OnsetLengthWeights = readonly (readonly [length: number, weight: number])[];

/** Indexed by root syllable count, phone count, and final coda length. */
export type RootInitialOnsetLengths = Readonly<Record<
  number, Readonly<Record<number, Readonly<Record<number, OnsetLengthWeights>>>>
>>;

// ---------------------------------------------------------------------------
// Morphology types
// ---------------------------------------------------------------------------

/** Explicit syllable template for an affix phoneme sequence. */
export interface AffixSyllable {
  onset: string[]; // phoneme sounds
  nucleus: string[]; // phoneme sounds
  coda: string[]; // phoneme sounds
  /**
   * Secondary stress this affix syllable carries in its own right, as the
   * first syllable of English `-ary` /ˌɛr.i:/ does after an unstressed root
   * syllable. Omit for an unstressed syllable. An affix's `stressEffect` still
   * applies on top of it.
   */
  stress?: "secondary";
}

/** A syllable's stress level as a boundary condition names it. */
export type SyllableStressLevel = "primary" | "secondary" | "unstressed";

/** Phonological condition on the root syllable an affix attaches to. */
export interface BoundarySyllableCondition {
  /** If set, the syllable's stress must be one of these. */
  stress?: readonly SyllableStressLevel[];
  /** If set, every nucleus phoneme must match this selector. */
  nucleus?: PhonemeSelector;
  /** If set, the syllable must have a coda whose final phoneme matches this selector. */
  coda?: PhonemeSelector;
}

/**
 * The part a root's final written e plays at a suffix join, read from the
 * root's last letters and the sounds of its final syllable.
 *
 * - `silent`: a marker after the root's last sound (`make`, `cure`, `owe`).
 * - `softening`: a silent e that keeps c or g soft (`notice`, `change`).
 * - `vowel`: the vowel's own letter (`agree`, `die`, `canoe`), or a lone e
 *   that spells the vowel.
 * - `rhotic`: the e of `re` for /\u025a/ after a consonant letter (`centre`), the
 *   only vowel letter the /\u025a/ has.
 */
export type FinalERole = "silent" | "softening" | "vowel" | "rhotic";

/** Orthographic transform applied at affix\u2194root junctions. */
export interface BoundaryTransform {
  /** Human-readable name for this rule. */
  name: string;
  /** Regex to test against the root's written form (for suffixes) or reversed form (for prefixes). */
  match: RegExp;
  /** Replacement string (passed to String.replace). */
  replace: string;
  /** Names of other transforms that, if they fired, block this one. */
  blockedBy?: string[];
  /**
   * When set, the transform fires only if the root syllable at the boundary
   * meets at least one of these conditions: the root's final syllable for a
   * suffix, its first for a prefix. Consonant doubling uses it to require a
   * stressed, checked final syllable (`commit` → `committed`, but `visit` →
   * `visited`).
   */
  boundarySyllable?: readonly BoundarySyllableCondition[];
  /**
   * Suffixes only. When set, the transform fires only if the root, as the
   * earlier transforms left it, ends in an e playing one of these roles.
   */
  finalE?: readonly FinalERole[];
  /** Match the realized affix spelling, including any earlier transform's override. */
  affixMatch?: RegExp;
  /**
   * When this transform fires, override the affix written form.
   * Used so consonant+y + `-s` selects the same `-es` spelling as the
   * sibilant allomorph (`cry` → `cri` + `es`), without taking its `/ɪz/` phones.
   */
  affixWritten?: string;
}

/** Phonological condition for allomorph selection. */
export interface PhonologicalCondition {
  /** Which phoneme to test: the one adjacent to the affix boundary. */
  position: "preceding" | "following";
  /** If set, phoneme.sound must be one of these exact sounds. */
  sounds?: string[];
  /** If set, phoneme.voiced must match this value. */
  voiced?: boolean;
  /** If set, phoneme.mannerOfArticulation must be one of these. */
  manner?: string[];
  /** If set, phoneme.placeOfArticulation must be one of these. */
  place?: string[];
}

interface AllomorphVariantBase {
  /** Phoneme sequence for this variant. */
  phonemes: string[];
  /** Explicit syllable structure for this variant. */
  syllables?: AffixSyllable[];
  /** Number of syllables this variant adds. */
  syllableCount: number;
  /** Written form if different from the base affix (e.g. "-es" vs "-s"). */
  written?: string;
}

/**
 * A single allomorphic variant of an affix. It names at least one condition:
 * the root phoneme at the boundary (`phonologicalCondition`), the root
 * syllable at the boundary (`boundarySyllable`), or both. The root's final
 * syllable for a suffix and its first for a prefix is read with the root's
 * stress, before the affix's own `stressEffect` applies.
 */
export type AllomorphVariant = AllomorphVariantBase & (
  | {
    /** Condition on the root phoneme adjacent to the affix. */
    phonologicalCondition: PhonologicalCondition;
    /** Condition on the root syllable adjacent to the affix. */
    boundarySyllable?: BoundarySyllableCondition;
  }
  | {
    phonologicalCondition?: undefined;
    boundarySyllable: BoundarySyllableCondition;
  }
);

/** A root alternation applied at an affix boundary (morphophonemics). */
export interface MorphophonemicRule {
  /** Human-readable id used in traces. */
  name: string;
  /** Lower values apply first. Default is 100. */
  priority?: number;
  /** Which root segment near the boundary should be inspected/replaced. */
  target?: "edge" | "nucleus";
  /** Optional boundary condition for the adjacent root phoneme. */
  phonologicalCondition?: PhonologicalCondition;
  /** Replace the matched boundary root phoneme with this sound. */
  replaceSound?: string;
  /** Optional regex-based rewrite on root written form. */
  writtenMatch?: RegExp;
  /** Replacement for {@link writtenMatch}. */
  writtenReplace?: string;
}

/**
 * Declarative replacement for an incompatible open root-final vowel before a
 * suffix (for example English `-ed`, `-er`, `-est`, `-ery` avoiding open
 * root-final /ə/ or /ɑ/ that would otherwise spell un-English `a+e` joins).
 */
export interface OpenFinalNucleusReplacement {
  /** Open root-final nucleus sounds to replace (e.g. ["ə", "ɑ"]). */
  readonly sources: readonly string[];
  /** Optional root-final syllable stress levels this rule applies to. */
  readonly stress?: readonly SyllableStressLevel[];
  /** Weighted target nucleus sounds `[sound, weight][]`; filtered by root legality and rime rules. */
  readonly replacements: readonly (readonly [sound: string, weight: number])[];
  /** Percentage chance (0–100) to apply the replacement. Defaults to 100. */
  readonly probability?: number;
}

/** A morphological affix (prefix or suffix). */
export interface Affix {
  /** Whether this attaches before or after the root. */
  type: "prefix" | "suffix";
  /** Written form (e.g. "ing", "tion", "un", "re"). */
  written: string;
  /** Default phoneme sequence (IPA sound strings matching phonemes in the inventory). */
  phonemes: string[];
  /** Explicit syllable structure for this affix. */
  syllables?: AffixSyllable[];
  /** Number of syllables this affix adds. */
  syllableCount: number;
  /** primary-no-clash also clears stress immediately before the affix. */
  stressEffect: "none" | "attract-preceding" | "primary" | "primary-no-clash" | "secondary";
  /** Relative frequency weight for selection. */
  frequency: number;
  /** Config-driven boundary transforms applied at affix\u2194root junctions. */
  boundaryTransforms?: BoundaryTransform[];
  /** Allomorphic variants selected by root-final context. If present, overrides base phonemes/syllableCount. */
  allomorphs?: AllomorphVariant[];
  /** Morphophonemic alternations applied at this affix boundary. */
  morphophonemicRules?: MorphophonemicRule[];
  /**
   * Optional replacements for incompatible open root-final nuclei when this
   * suffix attaches. Evaluated in `preview_morphology` before affix assembly
   * and root spelling so lexical form, pronunciation, and spelling stay aligned.
   */
  openFinalNucleusReplacements?: readonly OpenFinalNucleusReplacement[];
  /**
   * Conditions on the root syllable at the boundary: the root's final syllable
   * for a suffix, its first for a prefix. When none matches, the generator
   * redraws a compatible affix from the same pool, and keeps the planned affix
   * if no affix with positive weight matches.
   */
  hostCondition?: readonly BoundarySyllableCondition[];
  /** Prefer compatible members of this group when redrawing a rejected affix. */
  hostGroup?: string;
}

type TemplateWeights = Record<MorphologyTemplate, number>;

/** Configuration for morphological word formation. */
export interface MorphologyConfig {
  enabled: boolean;
  prefixes: Affix[];
  suffixes: Affix[];
  /** Optional root-conditioned choice within a set of stress-neutral suffixes. */
  fittedInflections?: FittedInflections;
  boundaryPolicy?: {
    /** Insert a fallback consonant at prefix→root hiatus. English disables this; omission retains legacy true. */
    enablePrefixRootFallback?: boolean;
    /** Insert a fallback consonant at root→suffix hiatus. English disables this; omission retains legacy true. */
    enableRootSuffixFallback?: boolean;
    /** Optional phonemic insertion; does not add a corresponding written grapheme. */
    fallbackBridgeOnsets?: [string, number][];
  };
  /**
   * Optional morphophonemic policy. Omission or `preserveClusterLegality: false`
   * keeps legacy execution; `true` rejects replacements that would create
   * illegal clusters under the configured production rules.
   */
  morphophonemicPolicy?: {
    preserveClusterLegality?: boolean;
  };
  templateWeights: TemplateWeights & {
    /** Template weights indexed by the planned root syllable count. */
    byRootSyllables?: Record<number, TemplateWeights>;
  };
}

function validateTemplateWeights(
  weights: TemplateWeights,
  label: string,
  hasPrefix: boolean,
  hasSuffix: boolean,
): void {
  let total = 0;
  for (const template of ["bare", "suffixed", "prefixed", "both"] as const) {
    const weight = weights[template];
    if (!Number.isFinite(weight) || weight < 0) {
      throw new Error(`${label}.${template} must be a finite number >= 0`);
    }
    total += weight;
  }
  if (!Number.isFinite(total) || total <= 0) {
    throw new Error(`${label} must have positive total weight`);
  }
  for (const template of ["prefixed", "both"] as const) {
    if (weights[template] > 0 && !hasPrefix) {
      throw new Error(`${label}.${template} requires at least one morphology.prefixes entry with positive weight`);
    }
  }
  for (const template of ["suffixed", "both"] as const) {
    if (weights[template] > 0 && !hasSuffix) {
      throw new Error(`${label}.${template} requires at least one morphology.suffixes entry with positive weight`);
    }
  }
}

const REGEX_LITERAL_META = /[\\.*+?()[\]{}|]/;

export function isWholeWordAnchoredSpellingRule(rule: SpellingRule): boolean {
  const scope = rule.scope ?? "both";
  const isLiteralPattern = (() => {
    if (!rule.pattern.startsWith("^") || !rule.pattern.endsWith("$"))
      return false;
    const inner = rule.pattern.slice(1, -1);
    return inner.length > 0 && !REGEX_LITERAL_META.test(inner);
  })();
  const isLiteralReplacement = !rule.replacement.includes("$");
  return (
    (scope === "word" || scope === "both") &&
    isLiteralPattern &&
    isLiteralReplacement
  );
}

// ---------------------------------------------------------------------------
// Utilities
// ---------------------------------------------------------------------------

const DEFAULT_STRESS_RULES: ResolvedStressRules = {
  syllableWeight: LEGACY_SYLLABLE_WEIGHT,
  primary: {
    type: "weight-sensitive",
    disyllabicWeights: [70, 30],
    polysyllabicWeights: {
      heavyPenult: 70,
      lightPenult: 30,
      antepenultHeavy: 20,
      antepenultLight: 60,
      initial: 10,
    },
  },
  secondary: {
    enabled: true,
    probability: 40,
    heavyWeight: 70,
    lightWeight: 30,
    candidateWindow: "first-three",
  },
  rhythmic: {
    enabled: true,
    probability: 40,
    requireUnstressedNeighbors: true,
  },
  nucleus: {},
};

const DEFAULT_ASPIRATION_RULES: ResolvedAspirationRules = {
  enabled: true,
  targets: [
    {
      segment: "onset",
      index: 0,
      manner: ["stop"],
      voiced: false,
    },
  ],
  rules: [
    { id: "post-s", when: { previousCodaSounds: ["s"] }, probability: 5 },
    { id: "word-initial", when: { wordInitial: true }, probability: 95 },
    { id: "stressed-onset", when: { stressed: true }, probability: 90 },
    { id: "post-stressed", when: { postStressed: true }, probability: 50 },
  ],
  fallbackProbability: 30,
};

export function resolveStressRules(rules: StressRules): ResolvedStressRules {
  return {
    syllableWeight: { ...(rules.syllableWeight ?? LEGACY_SYLLABLE_WEIGHT) },
    primary: rules.primary,
    secondary: {
      enabled:
        rules.secondary.enabled ?? DEFAULT_STRESS_RULES.secondary.enabled,
      probability:
        rules.secondary.probability ??
        DEFAULT_STRESS_RULES.secondary.probability,
      heavyWeight:
        rules.secondary.heavyWeight ??
        DEFAULT_STRESS_RULES.secondary.heavyWeight,
      lightWeight:
        rules.secondary.lightWeight ??
        DEFAULT_STRESS_RULES.secondary.lightWeight,
      candidateWindow:
        rules.secondary.candidateWindow ??
        DEFAULT_STRESS_RULES.secondary.candidateWindow,
      finalNucleusProbabilities: rules.secondary.finalNucleusProbabilities
        ? { ...rules.secondary.finalNucleusProbabilities }
        : undefined,
    },
    rhythmic: {
      enabled: rules.rhythmic.enabled ?? DEFAULT_STRESS_RULES.rhythmic.enabled,
      probability:
        rules.rhythmic.probability ?? DEFAULT_STRESS_RULES.rhythmic.probability,
      requireUnstressedNeighbors:
        rules.rhythmic.requireUnstressedNeighbors ??
        DEFAULT_STRESS_RULES.rhythmic.requireUnstressedNeighbors,
    },
    nucleus: resolveStressNucleusRules(rules.nucleus),
  };
}

/** A copy of the nucleus bans that later edits to the config cannot reach. */
export function resolveStressNucleusRules(nucleus: StressNucleusRules): StressNucleusRules {
  return {
    stressedNucleusBan: nucleus.stressedNucleusBan
      ? [...nucleus.stressedNucleusBan]
      : undefined,
    secondaryStressBan: nucleus.secondaryStressBan
      ? [...nucleus.secondaryStressBan]
      : undefined,
    unstressedNucleusBoost: nucleus.unstressedNucleusBoost
      ? { ...nucleus.unstressedNucleusBoost }
      : undefined,
  };
}

/**
 * Resolve aspiration config into fully-populated deterministic rules.
 */
export function resolveAspirationRules(
  rules?: AspirationRules,
): ResolvedAspirationRules {
  rules ??= DEFAULT_ASPIRATION_RULES;

  return {
    enabled: rules.enabled ?? DEFAULT_ASPIRATION_RULES.enabled,
    targets: (rules.targets && rules.targets.length > 0
      ? rules.targets
      : DEFAULT_ASPIRATION_RULES.targets
    ).map((target) => ({
      ...target,
      sounds: target.sounds ? [...target.sounds] : undefined,
      manner: target.manner ? [...target.manner] : undefined,
      place: target.place ? [...target.place] : undefined,
    })),
    rules: (rules.rules && rules.rules.length > 0
      ? rules.rules
      : DEFAULT_ASPIRATION_RULES.rules
    ).map((rule) => ({
      id: rule.id,
      probability: rule.probability,
      when: {
        ...rule.when,
        previousCodaSounds: rule.when.previousCodaSounds
          ? [...rule.when.previousCodaSounds]
          : undefined,
      },
    })),
    fallbackProbability:
      rules.fallbackProbability ?? DEFAULT_ASPIRATION_RULES.fallbackProbability,
  };
}

function toBoundaryPairKey(codaSound: string, onsetSound: string): string {
  return `${codaSound}|${onsetSound}`;
}

function splitBoundaryPairKey(key: string): [string, string] {
  const [coda, onset] = key.split("|");
  return [coda, onset];
}

function matchesBoundaryRelation(
  coda: Phoneme,
  onset: Phoneme,
  relation?: BoundaryPairRelation,
): boolean {
  if (!relation) return true;

  if (relation.place) {
    const isSamePlace = coda.placeOfArticulation === onset.placeOfArticulation;
    if (
      (relation.place === "same" && !isSamePlace) ||
      (relation.place === "different" && isSamePlace)
    ) {
      return false;
    }
  }

  if (relation.voiced) {
    const isSameVoicing = coda.voiced === onset.voiced;
    if (
      (relation.voiced === "same" && !isSameVoicing) ||
      (relation.voiced === "different" && isSameVoicing)
    ) {
      return false;
    }
  }

  return true;
}

function uniquePositionPhonemes(
  positionMap: Map<string, Phoneme[]>,
): Phoneme[] {
  return Array.from(positionMap.values())
    .flat()
    .filter(
      (phoneme, idx, phonemes) =>
        idx ===
        phonemes.findIndex(
          (p) =>
            p.sound === phoneme.sound &&
            p.mannerOfArticulation === phoneme.mannerOfArticulation &&
            p.placeOfArticulation === phoneme.placeOfArticulation &&
            p.voiced === phoneme.voiced,
        ),
    );
}

function expandBoundaryRule(
  rule: BoundaryClusterConstraintRule,
  codaInventory: Phoneme[],
  onsetInventory: Phoneme[],
): Set<string> {
  const matchedCodas = codaInventory.filter((p) =>
    matchesPhoneme(p, rule.coda),
  );
  const matchedOnsets = onsetInventory.filter((p) =>
    matchesPhoneme(p, rule.onset),
  );
  const expanded = new Set<string>();

  if (rule.mode === "ban") {
    for (const coda of matchedCodas) {
      for (const onset of matchedOnsets) {
        if (!matchesBoundaryRelation(coda, onset, rule.relation)) continue;
        expanded.add(toBoundaryPairKey(coda.sound, onset.sound));
      }
    }
  } else {
    const allowed = new Set<string>();
    for (const coda of matchedCodas) {
      for (const onset of matchedOnsets) {
        if (!matchesBoundaryRelation(coda, onset, rule.relation)) continue;
        allowed.add(toBoundaryPairKey(coda.sound, onset.sound));
      }
    }
    for (const coda of matchedCodas) {
      for (const onset of onsetInventory) {
        const key = toBoundaryPairKey(coda.sound, onset.sound);
        if (!allowed.has(key)) expanded.add(key);
      }
    }
  }

  for (const [codaSound, onsetSound] of rule.except ?? []) {
    expanded.delete(toBoundaryPairKey(codaSound, onsetSound));
  }

  return expanded;
}

/**
 * Expand cluster-constraint rules into concrete [coda, onset] banned pairs.
 *
 * This is done at runtime build time, so rules naturally pick up newly added
 * onset/coda phonemes without manually editing pair lists.
 */
export function expandClusterConstraintBans(
  config: Pick<LanguageConfig, "clusterConstraint" | "phonemeMaps">,
): [string, string][] {
  const constraint = config.clusterConstraint;
  if (!constraint) return [];

  const expanded = new Set<string>();
  for (const [codaSound, onsetSound] of constraint.banned ?? []) {
    expanded.add(toBoundaryPairKey(codaSound, onsetSound));
  }

  if (constraint.rules && constraint.rules.length > 0) {
    const codaInventory = uniquePositionPhonemes(config.phonemeMaps.coda);
    const onsetInventory = uniquePositionPhonemes(config.phonemeMaps.onset);

    for (const rule of constraint.rules) {
      const rulePairs = expandBoundaryRule(rule, codaInventory, onsetInventory);
      for (const pairKey of rulePairs) expanded.add(pairKey);
    }
  }

  return Array.from(expanded)
    .map(splitBoundaryPairKey)
    .sort(([codaA, onsetA], [codaB, onsetB]) => {
      if (codaA < codaB) return -1;
      if (codaA > codaB) return 1;
      if (onsetA < onsetB) return -1;
      if (onsetA > onsetB) return 1;
      return 0;
    });
}

function validateRootRepetition(config: LanguageConfig): void {
  const policy = optionalSetting(config, "rootRepetition");
  if (!policy) return;

  const minimum = policy.minimumNucleusSyllables ?? 3;
  if (!Number.isInteger(minimum) || minimum < 3) {
    throw new Error("rootRepetition.minimumNucleusSyllables must be an integer >= 3");
  }
  validateRepetitionMultiplier("tripleNucleusMultiplier", policy.tripleNucleusMultiplier);
  validateRepetitionMultiplier("tripleReductionMultiplier", policy.tripleReductionMultiplier);
  validateRepetitionMultiplier("matchingCodaMultiplier", policy.matchingCodaMultiplier);

  const codaSounds = new Set(
    config.phonemes.filter((phoneme) => (phoneme.coda ?? 0) > 0).map((phoneme) => phoneme.sound),
  );
  const onsetSounds = new Set(
    config.phonemes.filter((phoneme) => (phoneme.onset ?? 0) > 0).map((phoneme) => phoneme.sound),
  );
  for (const [sound, weight] of Object.entries(policy.matchingCodaOverrides ?? {})) {
    if (!onsetSounds.has(sound) || !codaSounds.has(sound)) {
      throw new Error(`rootRepetition.matchingCodaOverrides has no onset/coda phoneme "${sound}"`);
    }
    validateRepetitionMultiplier(`matchingCodaOverrides.${sound}`, weight);
  }
  // A consonant this inventory never puts in a coda is a harmless no-op; vowels and unknown sounds are errors.
  const consonantSounds = new Set(
    config.phonemes.filter((phoneme) => !((phoneme.nucleus ?? 0) > 0)).map((phoneme) => phoneme.sound),
  );
  for (const sound of policy.preserveCodaInitials ?? []) {
    if (!consonantSounds.has(sound)) {
      throw new Error(`rootRepetition.preserveCodaInitials has no consonant phoneme "${sound}"`);
    }
  }
}

function validateRepetitionMultiplier(key: string, weight: number | undefined): void {
  if (weight !== undefined && (!Number.isFinite(weight) || weight <= 0 || weight > 1)) {
    throw new Error(`rootRepetition.${key} must be a finite number in (0, 1]`);
  }
}

function assertProbability(value: unknown, label: string): void {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 100) {
    throw new Error(`${label} is ${String(value)}, must be in [0, 100]`);
  }
}

function validateVowelSpellings(spellings: Readonly<Record<string, string>>, path: string): void {
  if (!spellings || typeof spellings !== "object" || Array.isArray(spellings) ||
      Object.entries(spellings).some(([sound, letter]) => !sound || !VOWEL_LETTERS.has(letter))) {
    throw new Error(`${path}.nucleusSpellings must map sounds to single vowel letters`);
  }
}

function isSpellingList(value: unknown, pattern: RegExp): boolean {
  if (!Array.isArray(value) || value.length === 0) return false;
  for (const form of value) {
    if (typeof form !== "string" || !pattern.test(form)) return false;
  }
  return true;
}

function validateMedialOnset(policy: MedialOnsetDoubling): void {
  const path = "doubling.medialOnset";
  for (const length of ["two", "three", "longer"] as const) {
    assertProbability(policy.probability[length], `${path}.probability.${length}`);
  }
  validateVowelSpellings(policy.nucleusSpellings, path);
  if (policy.consonants.some(letter => !/^[a-z]$/.test(letter) || VOWEL_LETTERS.has(letter))) {
    throw new Error(`${path}.consonants must contain single consonant letters`);
  }

  const closure = policy.closureSpellings;
  if (closure === undefined) return;
  validateVowelSpellings(closure?.nucleusSpellings, `${path}.closureSpellings`);
  if (!Array.isArray(closure.forms)) throw new Error(`${path}.closureSpellings.forms must be an array`);
  const sources = new Set<string>();
  for (const form of closure.forms) {
    if (typeof form?.phoneme !== "string" || !form.phoneme ||
        (form.to !== undefined && (typeof form.to !== "string" || !/^[a-z]+$/.test(form.to))) ||
        !isSpellingList(form.from, /^[a-z]+$/) ||
        (form.beforeVowelLetters !== undefined && !isSpellingList(form.beforeVowelLetters, /^[aeiouy]+$/)) ||
        (form.requireFollowingConsonant !== undefined && typeof form.requireFollowingConsonant !== "boolean") ||
        (form.allowBeforeTenseFinal !== undefined &&
          (typeof form.allowBeforeTenseFinal?.phoneme !== "string" || !form.allowBeforeTenseFinal.phoneme ||
           !isSpellingList(form.allowBeforeTenseFinal.spellings, /^[a-z]+$/)))) {
      throw new Error(`Invalid ${path} closure spelling`);
    }
    for (const from of form.from) {
      const key = JSON.stringify([form.phoneme, from]);
      if ((form.to !== undefined && form.to.length <= from.length) || sources.has(key)) {
        throw new Error(`Invalid or duplicate ${path} closure spelling source`);
      }
      sources.add(key);
    }
    for (const length of ["two", "three", "longer"] as const) {
      assertProbability(form.probability?.[length], `${path}.closureSpellings.probability.${length}`);
    }
    const byVowel = form.probabilityByVowelLetters;
    if (byVowel !== undefined) {
      if (!byVowel || typeof byVowel !== "object" || Array.isArray(byVowel)) {
        throw new Error(`${path}.closureSpellings.probabilityByVowelLetters must map vowel letters to percentages`);
      }
      for (const [letters, probability] of Object.entries(byVowel)) {
        if (!/^[aeiouy]+$/.test(letters) || (form.beforeVowelLetters && !form.beforeVowelLetters.includes(letters))) {
          throw new Error(`${path}.closureSpellings.probabilityByVowelLetters has an invalid or excluded vowel spelling "${letters}"`);
        }
        assertProbability(probability, `${path}.closureSpellings.probabilityByVowelLetters.${letters}`);
      }
    }
  }
}

/** Exact gap overrides can depend on the original vowel and affect acceptance. */
export function resolveRootReadings(config: LanguageConfig): Pick<PronunciationConfig,
  "stressedRootOpening"> {
  if (config.rootEngine !== "joint-rime-onset" || selectedWriterId(config) !== FITTED_PAIR_TRIGRAM_WRITER_ID
    || config.gapSpellings?.length) return {};
  return {
    stressedRootOpening: optionalSetting(config.pronunciation, "stressedRootOpening"),
  };
}

function validateMedialJoins(config: LanguageConfig): void {
  const rules = optionalSetting(config, "medialOnsetAlternations");
  const sound = (s: unknown) => typeof s === "string" && s.length > 0;
  const sequence = (s: unknown) => Array.isArray(s) && s.length > 0 && s.every(sound);
  const drops = optionalSetting(config, "medialCodaDrops");
  if (drops !== undefined) {
    if (!Array.isArray(drops)) throw new Error("medialCodaDrops must be an array");
    for (const [index, drop] of drops.entries()) {
      const path = `medialCodaDrops[${index}]`;
      if (!sequence(drop?.coda) || drop.coda.length < 2 || !sound(drop.onsetInitial)) {
        throw new Error(`${path} requires a coda cluster and an onsetInitial`);
      }
      if (!Array.isArray(drop.keepBefore) || !drop.keepBefore.every(sequence)) {
        throw new Error(`${path}.keepBefore must list sound sequences`);
      }
      assertProbability(drop.probability, `${path}.probability`);
    }
  }
  if (rules === undefined) return;
  if (!Array.isArray(rules)) throw new Error("medialOnsetAlternations must be an array");
  for (const [index, rule] of rules.entries()) {
    const path = `medialOnsetAlternations[${index}]`;
    if (!sequence(rule?.coda)) throw new Error(`${path}.coda must be a nonempty sound sequence`);
    if (!sound(rule.source) || !sound(rule.target) || rule.source === rule.target) {
      throw new Error(`${path} must name distinct source and target sounds`);
    }
    if (!Array.isArray(rule.rimes) || !rule.rimes.length || !rule.rimes.every(sequence)) {
      throw new Error(`${path}.rimes must contain nonempty sound sequences`);
    }
  }
}

function validateUnstressedRootNuclei(config: LanguageConfig): void {
  const policy = optionalSetting(config, "unstressedRootNuclei");
  if (!policy) return;
  const specific = policy.finalByCoda;
  if (specific !== undefined) {
    if (!Array.isArray(specific)) throw new Error("unstressedRootNuclei.finalByCoda must be an array");
    const seen = new Set<string>();
    const sounds = (value: unknown) => Array.isArray(value) && value.every(s => typeof s === "string" && s.length);
    for (const [index, rule] of specific.entries()) {
      const path = `unstressedRootNuclei.finalByCoda[${index}]`;
      if (!rule || !sounds(rule.coda) || !sounds([rule.source, rule.target]) || rule.source === rule.target) {
        throw new Error(`${path} needs a coda and two distinct vowel sounds`);
      }
      if (rule.preserveAfter !== undefined && !sounds(rule.preserveAfter)) {
        throw new Error(`${path}.preserveAfter must be an array of sounds`);
      }
      if (rule.beforeNeutralSuffix !== undefined && typeof rule.beforeNeutralSuffix !== "boolean") {
        throw new Error(`${path}.beforeNeutralSuffix must be boolean`);
      }
      assertProbability(rule.probability, `${path}.probability`);
      const key = JSON.stringify([rule.source, ...rule.coda]);
      if (seen.has(key)) throw new Error(`${path} repeats a source and coda`);
      seen.add(key);
    }
  }
  for (const edge of ["initial", "final"] as const) {
    const seen = new Set<string>();
    for (const [index, { source, target, probability }] of policy[edge].entries()) {
      const path = `unstressedRootNuclei.${edge}[${index}]`;
      assertProbability(probability, `${path}.probability`);
      if (typeof source !== "string" || typeof target !== "string" || !source || !target || source === target) {
        throw new Error(`${path} must name two different non-empty sounds`);
      }
      if (seen.has(source)) throw new Error(`${path} repeats source "${source}"`);
      seen.add(source);
    }
  }
}

function rejectModeProfiles(weights: unknown, path: string): void {
  if (weights === null || typeof weights !== "object") return;
  if ("lexicon" in weights) {
    throw new Error(`${path}.lexicon was removed. Move its value to ${path}.`);
  }
  if ("text" in weights) {
    throw new Error(`${path}.text was removed. Remove it and use flat lexicon weights in ${path}.`);
  }
}

function rejectRemovedModeKeys(config: LanguageConfig): void {
  const onsetLength = config.generationWeights.onsetLength;
  if ("rootInitialByMode" in onsetLength) {
    throw new Error(
      "generationWeights.onsetLength.rootInitialByMode was removed. Move rootInitialByMode.lexicon to rootInitial, or omit rootInitial if there was no lexicon entry.",
    );
  }
  const codaLength = config.generationWeights.codaLength;
  if ("rootFinalByMode" in codaLength) {
    throw new Error(
      "generationWeights.codaLength.rootFinalByMode was removed. Move rootFinalByMode.lexicon to rootFinal, or omit rootFinal if there was no lexicon entry.",
    );
  }

  for (const key of ["rootRepetition", "unstressedRootNuclei"] as const) {
    const policy = optionalSetting(config, key);
    if (!policy || typeof policy !== "object" || !("mode" in policy)) continue;
    const migration = policy.mode === "text"
      ? `Remove the text-only ${key} policy.`
      : `Remove the mode field from ${key}.`;
    throw new Error(`${key}.mode was removed. ${migration}`);
  }

  const { morphology } = config;
  if (!morphology) return;
  rejectModeProfiles(morphology.templateWeights, "morphology.templateWeights");
  for (const affixes of ["prefixes", "suffixes"] as const) {
    for (const [index, affix] of morphology[affixes].entries()) {
      if ("frequencyByMode" in affix) {
        throw new Error(
          `morphology.${affixes}[${index}].frequencyByMode was removed. Set frequency to frequencyByMode?.lexicon ?? frequency, then remove frequencyByMode.`,
        );
      }
    }
  }
}

/**
 * Validate a LanguageConfig, throwing on any detected inconsistency.
 *
 * Checks:
 * - Config uses the single-profile keys for generation weights and policies
 * - `phonemes[]` contains every phoneme reachable through `phonemeMaps`
 * - `graphemes[]` contains every grapheme reachable through `graphemeMaps`
 * - All probability values in `generationWeights` are in [0, 100]
 *
 * Call this during development or at startup to catch config errors early.
 */
function validateOptionalRootSettings(config: LanguageConfig): void {
  const { onsetLength, codaLength } = config.generationWeights;
  assertOptionalObjectSetting(onsetLength, "rootInitial", "generationWeights.onsetLength.rootInitial");
  assertOptionalObjectSetting(codaLength, "rootFinal", "generationWeights.codaLength.rootFinal");
  assertOptionalObjectSetting(config, "rootRepetition", "rootRepetition");
  assertOptionalObjectSetting(config, "unstressedRootNuclei", "unstressedRootNuclei");
}

function assertAllowedKeys(
  obj: object,
  allowed: readonly string[],
  label: string,
): void {
  for (const key of Object.keys(obj)) {
    if (!allowed.includes(key)) {
      throw new Error(`${label} has unsupported field "${key}"`);
    }
  }
}

function rootSyllableCountsNeedingStress(weights: PhonemeToSyllableWeights): number[] {
  const counts = new Set<number>();
  for (let count = 2; count <= MAX_FORCED_SYLLABLE_COUNT; count++) counts.add(count);
  for (const pairs of Object.values(weights)) {
    for (const [count, weight] of pairs) if (count >= 2 && weight > 0) counts.add(count);
  }
  return [...counts].sort((a, b) => a - b);
}

function validateRuleStress(stress: StressRules): void {
  const primary = stress.primary;
  if (!primary || typeof primary !== "object") {
    throw new Error("pronunciation.stress.primary is required");
  }
  const primaryType = primary.type;
  if (
    primaryType !== "fixed" &&
    primaryType !== "initial" &&
    primaryType !== "penultimate" &&
    primaryType !== "weight-sensitive" &&
    primaryType !== "ot"
  ) {
    throw new Error(
      `pronunciation.stress.primary.type has invalid value "${String(
        primaryType,
      )}"`,
    );
  }

  if (primaryType === "fixed") {
    assertAllowedKeys(
      primary,
      ["type", "fixedPosition"],
      "pronunciation.stress.primary",
    );
    const fixedPosition = primary.fixedPosition;
    if (!Number.isInteger(fixedPosition) || (fixedPosition as number) < 0) {
      throw new Error(
        "pronunciation.stress.primary.fixedPosition must be an integer >= 0",
      );
    }
  } else if (primaryType === "initial" || primaryType === "penultimate") {
    assertAllowedKeys(primary, ["type"], "pronunciation.stress.primary");
  } else if (primaryType === "weight-sensitive") {
    assertAllowedKeys(
      primary,
      ["type", "disyllabicWeights", "polysyllabicWeights"],
      "pronunciation.stress.primary",
    );
    const disyllabic = primary.disyllabicWeights as unknown;
    if (!Array.isArray(disyllabic) || disyllabic.length !== 2) {
      throw new Error(
        "pronunciation.stress.primary.disyllabicWeights must be a [number, number] tuple",
      );
    }
    for (let i = 0; i < disyllabic.length; i++) {
      const weight = disyllabic[i];
      if (typeof weight !== "number") {
        throw new Error(
          `pronunciation.stress.primary.disyllabicWeights[${i}] must be a number`,
        );
      }
    }
    const poly = primary.polysyllabicWeights;
    if (!poly) {
      throw new Error(
        "pronunciation.stress.primary.polysyllabicWeights is required for weight-sensitive",
      );
    }
    assertAllowedKeys(
      poly,
      [
        "heavyPenult",
        "lightPenult",
        "antepenultHeavy",
        "antepenultLight",
        "initial",
      ],
      "pronunciation.stress.primary.polysyllabicWeights",
    );
    for (const key of [
      "heavyPenult",
      "lightPenult",
      "antepenultHeavy",
      "antepenultLight",
      "initial",
    ] as const) {
      const weight = poly[key];
      if (typeof weight !== "number") {
        throw new Error(
          `pronunciation.stress.primary.polysyllabicWeights.${key} must be a number`,
        );
      }
    }
  } else if (primaryType === "ot") {
    assertAllowedKeys(
      primary,
      ["type", "otConfig"],
      "pronunciation.stress.primary",
    );
    if (!primary.otConfig || typeof primary.otConfig !== "object") {
      throw new Error(
        "pronunciation.stress.primary.otConfig is required for ot strategy",
      );
    }
    for (const constraint of primary.otConfig.constraints) {
      for (const [sound, adjustment] of Object.entries(constraint.nucleusWeightAdjustments ?? {})) {
        if (!sound.trim() || !Number.isFinite(adjustment)) {
          throw new Error("OT nucleus weight adjustments require non-empty sounds and finite weights");
        }
      }
    }
  }

  if (!stress.secondary || typeof stress.secondary !== "object") {
    throw new Error("pronunciation.stress.secondary is required");
  }
  if (!stress.rhythmic || typeof stress.rhythmic !== "object") {
    throw new Error("pronunciation.stress.rhythmic is required");
  }
  assertAllowedKeys(
    stress.secondary,
    [
      "enabled", "probability", "heavyWeight", "lightWeight",
      "candidateWindow", "finalNucleusProbabilities",
    ],
    "pronunciation.stress.secondary",
  );
  assertAllowedKeys(
    stress.rhythmic,
    ["enabled", "probability", "requireUnstressedNeighbors"],
    "pronunciation.stress.rhythmic",
  );
  assertProbability(
    stress.secondary.probability,
    "pronunciation.stress.secondary.probability",
  );
  for (const [sound, probability] of Object.entries(stress.secondary.finalNucleusProbabilities ?? {})) {
    if (!sound.trim()) {
      throw new Error("pronunciation.stress.secondary.finalNucleusProbabilities has an empty sound key");
    }
    assertProbability(probability, `pronunciation.stress.secondary.finalNucleusProbabilities.${sound}`);
  }
  assertProbability(
    stress.rhythmic.probability,
    "pronunciation.stress.rhythmic.probability",
  );

  if (
    stress.secondary.candidateWindow !== "first-three" &&
    stress.secondary.candidateWindow !== "all-nonprimary"
  ) {
    throw new Error(
      `pronunciation.stress.secondary.candidateWindow has invalid value "${String(
        stress.secondary.candidateWindow,
      )}"`,
    );
  }
}

export function validateConfig(config: LanguageConfig): void {
  rejectRemovedModeKeys(config);
  validateOptionalRootSettings(config);
  validateRootRepairs(config.rootRepairs);

  if (config.doubling?.medialOnset) validateMedialOnset(config.doubling.medialOnset);

  for (const phoneme of config.phonemes) {
    const multiplier = phoneme.medialCodaMultiplier;
    if (multiplier !== undefined && (!Number.isFinite(multiplier) || multiplier <= 0)) {
      throw new Error(`phoneme "${phoneme.sound}" medialCodaMultiplier must be a finite number > 0`);
    }
    if (!phoneme.nucleusWordPosition) continue;
    for (const edge of ["initial", "medial", "final"] as const) {
      const weight = phoneme.nucleusWordPosition[edge];
      if (!Number.isFinite(weight) || weight < 0) {
        throw new Error(
          `phoneme "${phoneme.sound}" nucleusWordPosition.${edge} must be a finite number >= 0`,
        );
      }
    }
  }

  const phonemeSet = new Set(config.phonemes);
  for (const position of ["onset", "nucleus", "coda"] as const) {
    for (const [sound, list] of config.phonemeMaps[position]) {
      for (const p of list) {
        if (!phonemeSet.has(p)) {
          throw new Error(
            `phonemeMaps.${position} contains phoneme "${p.sound}" (key "${sound}") not found in phonemes[]`,
          );
        }
      }
    }
  }

  const graphemeSet = new Set(config.graphemes);
  for (const position of ["onset", "nucleus", "coda"] as const) {
    for (const [sound, list] of config.graphemeMaps[position]) {
      for (const g of list) {
        if (!graphemeSet.has(g)) {
          throw new Error(
            `graphemeMaps.${position} contains grapheme "${g.form}" (key "${sound}") not found in graphemes[]`,
          );
        }
      }
    }
  }

  const { probability } = config.generationWeights;
  for (const [key, value] of Object.entries(probability)) {
    if (value < 0 || value > 100) {
      throw new Error(
        `generationWeights.probability.${key} is ${value}, must be in [0, 100]`,
      );
    }
  }
  for (const [key, value] of Object.entries(
    config.generationWeights.boundaryPolicy,
  )) {
    if (value < 0 || value > 100) {
      throw new Error(
        `generationWeights.boundaryPolicy.${key} is ${value}, must be in [0, 100]`,
      );
    }
  }
  for (const [coda, onsets] of Object.entries(config.clusterWeights?.boundary ?? {})) {
    for (const [onset, multiplier] of Object.entries(onsets)) {
      if (!Number.isFinite(multiplier) || multiplier <= 0) {
        throw new Error(`clusterWeights.boundary.${coda}.${onset} must be a finite number > 0`);
      }
    }
  }

  if (!config.pronunciation) {
    throw new Error("pronunciation config is required");
  }
  if (!config.pronunciation.stress) {
    throw new Error("pronunciation.stress is required");
  }

  const openingPath = "pronunciation.stressedRootOpening";
  assertOptionalObjectSetting(config.pronunciation, "stressedRootOpening", openingPath);
  const { stressedRootOpening: opening } = resolveRootReadings(config);
  if (opening) {
    assertAllowedKeys(opening, ["letter", "following", "source", "target"], openingPath);
    if (typeof opening.letter !== "string" || !/^[a-z]$/.test(opening.letter)) {
      throw new Error(`${openingPath}.letter must be one lowercase letter`);
    }
    for (const key of ["source", "target"] as const) {
      if (!config.phonemes.some(p => p.sound === opening[key] && p.nucleus !== undefined)) {
        throw new Error(`${openingPath}.${key} must name a nucleus phoneme`);
      }
    }
    if (opening.source === opening.target || !config.phonemes.some(p =>
      p.sound === opening.following && (p.onset !== undefined || p.coda !== undefined))) {
      throw new Error(`${openingPath} requires distinct vowels and a following consonant`);
    }
  }

  const stress = config.pronunciation.stress;
  if (stress.fitted !== undefined) {
    for (const [key, value] of Object.entries(stress)) {
      if (key !== "fitted" && key !== "nucleus" && value !== undefined) {
        throw new Error(
          `pronunciation.stress.fitted replaces the stress rules, so pronunciation.stress.${key} cannot be set with it`,
        );
      }
    }
  }
  const weightPolicy = stress.fitted === undefined ? stress.syllableWeight : undefined;
  if (weightPolicy !== undefined) {
    if (!weightPolicy || typeof weightPolicy !== "object")
      throw new Error("syllableWeight must be a policy object");
    if (weightPolicy.type === "legacy-segment-count") {
      assertAllowedKeys(
        weightPolicy,
        ["type"],
        "pronunciation.stress.syllableWeight",
      );
    } else if (weightPolicy.type === "moraic") {
      assertAllowedKeys(
        weightPolicy,
        ["type", "analysis", "coda", "unknown"],
        "pronunciation.stress.syllableWeight",
      );
      if (
        typeof weightPolicy.analysis !== "string" ||
        !weightPolicy.analysis.trim()
      )
        throw new Error("syllableWeight.analysis must be a non-empty string");
      if (
        weightPolicy.coda !== "weight-by-position" &&
        weightPolicy.coda !== "nonmoraic"
      )
        throw new Error("syllableWeight.coda must select a coda weight policy");
      if (
        weightPolicy.unknown !== "legacy-segment-count" &&
        weightPolicy.unknown !== "error"
      )
        throw new Error(
          "syllableWeight.unknown must select an unknown weight policy",
        );
    } else throw new Error("Invalid syllableWeight.type");
  }
  for (const phone of config.phonemes) {
    const quantity = phone.nuclearQuantity;
    if (quantity === undefined) continue;
    if (!quantity || typeof quantity !== "object")
      throw new Error(
        `phoneme ${phone.sound}.nuclearQuantity must be a quantity object`,
      );
    assertAllowedKeys(
      quantity,
      ["analysis", "moras"],
      `phoneme ${phone.sound}.nuclearQuantity`,
    );
    if (
      typeof quantity.analysis !== "string" ||
      !quantity.analysis.trim() ||
      (quantity.moras !== 1 && quantity.moras !== 2)
    ) {
      throw new Error(
        `phoneme ${phone.sound}.nuclearQuantity must specify an analysis and one or two moras`,
      );
    }
  }
  if (stress.fitted === undefined) validateRuleStress(stress);
  if (!stress.nucleus || typeof stress.nucleus !== "object") {
    throw new Error("pronunciation.stress.nucleus is required");
  }

  assertAllowedKeys(
    stress.nucleus,
    ["stressedNucleusBan", "secondaryStressBan", "unstressedNucleusBoost"],
    "pronunciation.stress.nucleus",
  );

  for (const key of ["stressedNucleusBan", "secondaryStressBan"] as const) {
    const sounds = stress.nucleus[key];
    if (sounds !== undefined) {
      if (!Array.isArray(sounds) || sounds.some((sound) => typeof sound !== "string" || !sound.trim())) {
        throw new Error(
          `pronunciation.stress.nucleus.${key} must be an array of non-empty sounds`,
        );
      }
    }
  }
  if (stress.nucleus.unstressedNucleusBoost) {
    for (const [sound, boost] of Object.entries(
      stress.nucleus.unstressedNucleusBoost,
    )) {
      if (!sound) {
        throw new Error(
          "pronunciation.stress.nucleus.unstressedNucleusBoost has an empty sound key",
        );
      }
      if (!Number.isFinite(boost) || boost < 0) {
        throw new Error(
          `pronunciation.stress.nucleus.unstressedNucleusBoost.${sound} must be >= 0`,
        );
      }
    }
  }

  for (const [index, rule] of (config.pronunciation.vowelReduction?.rules ?? []).entries()) {
    if (rule.finalProbability !== undefined) {
      assertProbability(rule.finalProbability, `pronunciation.vowelReduction.rules[${index}].finalProbability`);
    }
  }

  const aspiration = config.pronunciation.aspiration;
  if (aspiration) {
    assertAllowedKeys(
      aspiration,
      ["enabled", "targets", "rules", "fallbackProbability"],
      "pronunciation.aspiration",
    );
    assertProbability(
      aspiration.fallbackProbability,
      "pronunciation.aspiration.fallbackProbability",
    );

    if (!Array.isArray(aspiration.targets) || aspiration.targets.length === 0) {
      throw new Error(
        "pronunciation.aspiration.targets must contain at least one selector",
      );
    }
    aspiration.targets.forEach((target, targetIndex) => {
      assertAllowedKeys(
        target,
        ["segment", "index", "sounds", "manner", "place", "voiced"],
        `pronunciation.aspiration.targets[${targetIndex}]`,
      );
      if (!["onset", "nucleus", "coda"].includes(target.segment)) {
        throw new Error(
          `pronunciation.aspiration.targets[${targetIndex}].segment has invalid value "${String(
            target.segment,
          )}"`,
        );
      }
      if (
        target.index != null &&
        (!Number.isInteger(target.index) || target.index < 0)
      ) {
        throw new Error(
          `pronunciation.aspiration.targets[${targetIndex}].index must be an integer >= 0`,
        );
      }
      if (target.sounds && target.sounds.some((sound) => !sound)) {
        throw new Error(
          `pronunciation.aspiration.targets[${targetIndex}].sounds must not contain empty values`,
        );
      }
    });

    if (!Array.isArray(aspiration.rules) || aspiration.rules.length === 0) {
      throw new Error(
        "pronunciation.aspiration.rules must contain at least one rule",
      );
    }
    const seenRuleIds = new Set<string>();
    aspiration.rules.forEach((rule, ruleIndex) => {
      assertAllowedKeys(
        rule,
        ["id", "when", "probability"],
        `pronunciation.aspiration.rules[${ruleIndex}]`,
      );
      if (!rule.id || typeof rule.id !== "string") {
        throw new Error(
          `pronunciation.aspiration.rules[${ruleIndex}].id must be a non-empty string`,
        );
      }
      if (seenRuleIds.has(rule.id)) {
        throw new Error(
          `pronunciation.aspiration.rules has duplicate id "${rule.id}"`,
        );
      }
      seenRuleIds.add(rule.id);
      assertProbability(
        rule.probability,
        `pronunciation.aspiration.rules[${ruleIndex}].probability`,
      );

      assertAllowedKeys(
        rule.when,
        [
          "wordInitial",
          "stressed",
          "postStressed",
          "syllableIndexClass",
          "previousCodaSounds",
        ],
        `pronunciation.aspiration.rules[${ruleIndex}].when`,
      );

      if (
        rule.when.syllableIndexClass != null &&
        !["initial", "medial", "final"].includes(rule.when.syllableIndexClass)
      ) {
        throw new Error(
          `pronunciation.aspiration.rules[${ruleIndex}].when.syllableIndexClass has invalid value "${String(
            rule.when.syllableIndexClass,
          )}"`,
        );
      }
      if (rule.when.previousCodaSounds) {
        if (rule.when.previousCodaSounds.length === 0) {
          throw new Error(
            `pronunciation.aspiration.rules[${ruleIndex}].when.previousCodaSounds must not be empty`,
          );
        }
        if (rule.when.previousCodaSounds.some((sound) => !sound)) {
          throw new Error(
            `pronunciation.aspiration.rules[${ruleIndex}].when.previousCodaSounds must not contain empty values`,
          );
        }
      }
    });
  }

  const phonemeSounds = new Set(config.phonemes.map((p) => p.sound));
  const onsetSounds = new Set(config.phonemeMaps.onset.keys());
  const nucleusSounds = new Set(config.phonemeMaps.nucleus.keys());
  const codaSounds = new Set(config.phonemeMaps.coda.keys());
  const gapSpellingVariantKeys = new Set<string>();

  for (let i = 0; i < (config.gapSpellings?.length ?? 0); i++) {
    const gapSpelling = config.gapSpellings![i];
    if (!gapSpelling.name || typeof gapSpelling.name !== "string") {
      throw new Error(`gapSpellings[${i}].name must be a non-empty string`);
    }
    if (
      !Array.isArray(gapSpelling.phonemes) ||
      gapSpelling.phonemes.length === 0
    ) {
      throw new Error(`gapSpellings[${i}].phonemes must be a non-empty array`);
    }
    for (let j = 0; j < gapSpelling.phonemes.length; j++) {
      const sound = gapSpelling.phonemes[j];
      if (!sound) {
        throw new Error(`gapSpellings[${i}].phonemes[${j}] must be non-empty`);
      }
      if (!phonemeSounds.has(sound)) {
        throw new Error(
          `gapSpellings[${i}].phonemes[${j}] contains unknown phoneme "${sound}"`,
        );
      }
    }
    if (
      !gapSpelling.replacement ||
      typeof gapSpelling.replacement !== "string"
    ) {
      throw new Error(
        `gapSpellings[${i}].replacement must be a non-empty string`,
      );
    }
    if (
      gapSpelling.weight !== undefined &&
      (!Number.isFinite(gapSpelling.weight) || gapSpelling.weight <= 0)
    ) {
      throw new Error(`gapSpellings[${i}].weight must be a finite number > 0`);
    }
    if (
      gapSpelling.targetLayer !== "grapheme" &&
      gapSpelling.targetLayer !== "spellingRule" &&
      gapSpelling.targetLayer !== "phonotactics" &&
      gapSpelling.targetLayer !== "morphology" &&
      gapSpelling.targetLayer !== "unknown"
    ) {
      throw new Error(
        `gapSpellings[${i}].targetLayer must be one of grapheme|spellingRule|phonotactics|morphology|unknown`,
      );
    }
    const gapKey = gapSpelling.phonemes.join("\u0001");
    const variantKey = [gapKey, gapSpelling.replacement].join("\u0001");
    if (gapSpellingVariantKeys.has(variantKey)) {
      throw new Error(
        `gapSpellings has duplicate variant for "${gapSpelling.name}"`,
      );
    }
    gapSpellingVariantKeys.add(variantKey);
  }

  for (let i = 0; i < (config.spellingRules?.length ?? 0); i++) {
    const rule = config.spellingRules![i];
    if (isWholeWordAnchoredSpellingRule(rule)) {
      throw new Error(
        `spellingRules[${i}] (${rule.name}) must not use whole-word anchored patterns; move lexical rewrites to gapSpellings`,
      );
    }
  }

  const assertKnownPositionSound = (
    sound: string,
    position: "onset" | "nucleus" | "coda",
    label: string,
  ): void => {
    const lookup =
      position === "onset"
        ? onsetSounds
        : position === "nucleus"
          ? nucleusSounds
          : codaSounds;
    if (!lookup.has(sound)) {
      throw new Error(
        `${label} contains unknown ${position} phoneme "${sound}"`,
      );
    }
  };

  const finalCodaProfile = optionalSetting(config.generationWeights.codaLength, "rootFinal");
  if (finalCodaProfile) {
    const label = "generationWeights.codaLength.rootFinal";
    for (const [cluster, count] of Object.entries(finalCodaProfile.counts)) {
      const sounds = cluster.split(",");
      if (new Set(sounds).size !== sounds.length || !Number.isFinite(count) || count <= 0) {
        throw new Error(`${label}.counts has an invalid count or repeated phoneme for "${cluster}"`);
      }
      for (const sound of sounds) {
        if (!phonemeSounds.has(sound)) throw new Error(`${label}.counts contains unknown phoneme "${sound}"`);
      }
    }
    for (const [syllables, byPhones] of Object.entries(finalCodaProfile.lengths)) {
      for (const [phones, lengths] of Object.entries(byPhones)) {
        const location = `${label}.lengths.${syllables}.${phones}`;
        if (!/^[1-9]\d*$/.test(syllables) || !/^[1-9]\d*$/.test(phones) ||
          Number(phones) < Number(syllables) || lengths.length === 0) {
          throw new Error(`${location} must describe a positive root phone and syllable count`);
        }
        const seen = new Set<number>();
        for (const [length, count] of lengths) {
          if (!Number.isInteger(length) || length < 0 || length > Number(phones) - Number(syllables) ||
            seen.has(length) || !Number.isFinite(count) || count <= 0) {
            throw new Error(`${location} has an invalid coda length or count`);
          }
          seen.add(length);
        }
      }
    }
  }

  const initialOnsetProfile = optionalSetting(config.generationWeights.onsetLength, "rootInitial");
  if (initialOnsetProfile) {
    const label = "generationWeights.onsetLength.rootInitial";
    for (const [syllables, byPhones] of Object.entries(initialOnsetProfile)) {
      for (const [phones, byCoda] of Object.entries(byPhones)) {
        for (const [coda, weights] of Object.entries(byCoda)) {
          const location = `${label}.${syllables}.${phones}.${coda}`;
          const remaining = Number(phones) - Number(syllables) - Number(coda);
          if (!/^[1-9]\d*$/.test(syllables) || Number(syllables) < 2 ||
            !/^[1-9]\d*$/.test(phones) || !/^(0|[1-9]\d*)$/.test(coda) ||
            remaining < 0 || weights.length === 0) {
            throw new Error(`${location} must describe a valid polysyllabic root budget`);
          }
          const seen = new Set<number>();
          for (const [length, count] of weights) {
            if (!Number.isInteger(length) || length < 0 || length > remaining ||
              seen.has(length) || !Number.isFinite(count) || count <= 0) {
              throw new Error(`${location} has an invalid onset length or count`);
            }
            seen.add(length);
          }
        }
      }
    }
  }

  const singleVowels = new Set<string>();
  config.writtenFormConstraints?.oneLetterWords?.forEach(({ phoneme, letter, share }, i) => {
    const label = `writtenFormConstraints.oneLetterWords[${i}]`;
    if (!config.phonemes.some(p => p.sound === phoneme && p.nucleus !== undefined) || singleVowels.has(phoneme))
      throw new Error(`${label} needs a unique inventory vowel`);
    if (typeof letter !== "string" || !/^[a-z]$/.test(letter) || !Number.isFinite(share) || share <= 0 || share >= 1)
      throw new Error(`${label} needs one lowercase letter and a share between 0 and 1`);
    singleVowels.add(phoneme);
  });

  config.writtenFormConstraints?.hardLetters?.forEach((rule, i) => {
    const label = `writtenFormConstraints.hardLetters[${i}] (${rule.name})`;
    if (!phonemeSounds.has(rule.phoneme))
      throw new Error(`${label}.phoneme contains unknown phoneme "${rule.phoneme}"`);
    // The inventory, not the nucleus map: a reduced map may omit a short vowel
    // that the rule then never meets.
    const unknownVowel = rule.shortVowels.find((sound) => !phonemeSounds.has(sound));
    if (unknownVowel !== undefined)
      throw new Error(`${label}.shortVowels contains unknown phoneme "${unknownVowel}"`);
    const assertLetters = (letters: string[], field: string): void => {
      if (letters.some((letter) => letter.length !== 1))
        throw new Error(`${label}.${field} must list single letters`);
    };
    assertLetters([rule.letter], "letter");
    assertLetters(rule.softBefore, "softBefore");
    if (rule.rootFinal) {
      assertLetters(rule.rootFinal.keepAfter, "rootFinal.keepAfter");
      assertLetters(rule.rootFinal.keepBefore, "rootFinal.keepBefore");
    }
    if (!rule.afterShortVowel || !rule.otherwise)
      throw new Error(`${label} replacements must not be empty`);
    // A unit already written this way is recognised by its first letter.
    if (!rule.afterShortVowel.startsWith(rule.letter))
      throw new Error(`${label}.afterShortVowel must start with "${rule.letter}"`);
  });

  config.writtenFormConstraints?.letterContexts?.forEach((rule, i) => {
    const label = `writtenFormConstraints.letterContexts[${i}] (${rule.name})`;
    // These rules may be reused with a reduced inventory, where unused sounds
    // simply cannot match. Check the shape of the filters independently.
    if (!rule.phoneme || (rule.onsetBefore && (!rule.onsetBefore.length || rule.onsetBefore.includes(""))))
      throw new Error(`${label} phoneme filters must name nonempty sounds`);
    if (!rule.forms.length || rule.forms.some((form, index) =>
      !form || (index > 0 && form.length > rule.forms[index - 1].length)))
      throw new Error(`${label}.forms must list nonempty spellings, longest first`);
    if (rule.atRootEnd !== undefined && typeof rule.atRootEnd !== "boolean")
      throw new Error(`${label}.atRootEnd must be a boolean`);
    if ((!rule.hardBefore.length && !rule.atRootEnd) || rule.hardBefore.some((letter) => letter.length !== 1))
      throw new Error(`${label}.hardBefore must list single letters`);
    if (!rule.replacement || rule.forms.some((form) => rule.replacement.length > form.length))
      throw new Error(`${label}.replacement must be nonempty and cannot lengthen the spelling`);
  });

  if (aspiration) {
    aspiration.targets.forEach((target, targetIndex) => {
      if (!target.sounds) return;
      if (target.sounds.length === 0) {
        throw new Error(
          `pronunciation.aspiration.targets[${targetIndex}].sounds must not be empty`,
        );
      }
      for (const sound of target.sounds) {
        assertKnownPositionSound(
          sound,
          target.segment,
          `pronunciation.aspiration.targets[${targetIndex}].sounds`,
        );
      }
    });

    aspiration.rules.forEach((rule, ruleIndex) => {
      for (const sound of rule.when.previousCodaSounds ?? []) {
        assertKnownPositionSound(
          sound,
          "coda",
          `pronunciation.aspiration.rules[${ruleIndex}].when.previousCodaSounds`,
        );
      }
    });
  }
  const validateBridgeOnsets = (
    pairs: [string, number][],
    label: string,
  ): void => {
    for (const [sound, weight] of pairs) {
      if (!sound) {
        throw new Error(`${label} contains an empty sound`);
      }
      if (!phonemeSounds.has(sound)) {
        throw new Error(`${label} contains unknown phoneme "${sound}"`);
      }
      if (!Number.isFinite(weight) || weight <= 0) {
        throw new Error(
          `${label} has invalid weight ${String(
            weight,
          )} for "${sound}" (must be > 0)`,
        );
      }
    }
  };

  if (config.hiatusPolicy) {
    const guard = config.hiatusPolicy.planGuardProbability;
    if (guard < 0 || guard > 100) {
      throw new Error(
        `hiatusPolicy.planGuardProbability is ${guard}, must be in [0, 100]`,
      );
    }
    const glideMultiplier = config.hiatusPolicy.postVowelGlideMultiplier;
    if (!Number.isFinite(glideMultiplier) || glideMultiplier < 0) {
      throw new Error(
        `hiatusPolicy.postVowelGlideMultiplier is ${String(
          glideMultiplier,
        )}, must be a finite number >= 0`,
      );
    }
    validateBridgeOnsets(
      config.hiatusPolicy.fallbackBridgeOnsets,
      "hiatusPolicy.fallbackBridgeOnsets",
    );
  }

  validateRootRepetition(config);
  validateMedialJoins(config);
  validateUnstressedRootNuclei(config);

  if (config.morphology?.boundaryPolicy?.fallbackBridgeOnsets) {
    validateBridgeOnsets(
      config.morphology.boundaryPolicy.fallbackBridgeOnsets,
      "morphology.boundaryPolicy.fallbackBridgeOnsets",
    );
  }

  const validatePhonologicalCondition = (
    condition: PhonologicalCondition,
    label: string,
  ): void => {
    if (
      condition.position !== "preceding" &&
      condition.position !== "following"
    ) {
      throw new Error(
        `${label}.position has invalid value "${String(condition.position)}"`,
      );
    }
    if (condition.sounds) {
      if (condition.sounds.length === 0) {
        throw new Error(`${label}.sounds must not be empty`);
      }
      for (const sound of condition.sounds) {
        if (!sound) {
          throw new Error(`${label}.sounds must not contain empty values`);
        }
        if (!phonemeSounds.has(sound)) {
          throw new Error(
            `${label}.sounds contains unknown phoneme "${sound}"`,
          );
        }
      }
    }
    if (condition.manner && condition.manner.length === 0) {
      throw new Error(`${label}.manner must not be empty`);
    }
    if (condition.place && condition.place.length === 0) {
      throw new Error(`${label}.place must not be empty`);
    }
  };

  const validateMorphophonemicRule = (
    affix: Affix,
    rule: MorphophonemicRule,
    label: string,
  ): void => {
    if (!rule.name || typeof rule.name !== "string") {
      throw new Error(`${label}.name must be a non-empty string`);
    }
    if (
      rule.priority != null &&
      (!Number.isFinite(rule.priority) || rule.priority < 0)
    ) {
      throw new Error(`${label}.priority must be a finite number >= 0`);
    }
    if (
      rule.target != null &&
      rule.target !== "edge" &&
      rule.target !== "nucleus"
    ) {
      throw new Error(
        `${label}.target has invalid value "${String(rule.target)}"`,
      );
    }
    if (rule.replaceSound && !phonemeSounds.has(rule.replaceSound)) {
      throw new Error(
        `${label}.replaceSound contains unknown phoneme "${rule.replaceSound}"`,
      );
    }
    const hasWrittenMatch = rule.writtenMatch instanceof RegExp;
    const hasWrittenReplace = typeof rule.writtenReplace === "string";
    if (hasWrittenMatch !== hasWrittenReplace) {
      throw new Error(
        `${label} must provide both writtenMatch and writtenReplace together`,
      );
    }
    if (!rule.replaceSound && !hasWrittenMatch) {
      throw new Error(
        `${label} must define at least one action (replaceSound or written rewrite)`,
      );
    }
    if (rule.phonologicalCondition) {
      validatePhonologicalCondition(
        rule.phonologicalCondition,
        `${label}.phonologicalCondition`,
      );
      const expectedPosition =
        affix.type === "suffix" ? "preceding" : "following";
      if (rule.phonologicalCondition.position !== expectedPosition) {
        throw new Error(
          `${label}.phonologicalCondition.position must be "${expectedPosition}" for ${affix.type} rules`,
        );
      }
    }
  };

  if (config.morphology) {
    if (config.morphology.enabled) {
      const { prefixes, suffixes, templateWeights } = config.morphology;
      for (const affix of [...prefixes, ...suffixes]) {
        if (!Number.isFinite(affix.frequency) || affix.frequency < 0) {
          throw new Error(`morphology ${affix.type} "${affix.written}" frequency must be a finite number >= 0`);
        }
      }
      const hasPrefix = prefixes.some(affix => affix.frequency > 0);
      const hasSuffix = suffixes.some(affix => affix.frequency > 0);
      const inflections = optionalSetting(config.morphology, "fittedInflections");
      if (inflections !== undefined) validateInflections(inflections, suffixes);
      const label = "morphology.templateWeights";
      validateTemplateWeights(templateWeights, label, hasPrefix, hasSuffix);
      for (const [count, conditional] of Object.entries(templateWeights.byRootSyllables ?? {})) {
        if (!/^[1-9]\d*$/.test(count)) {
          throw new Error(`${label}.byRootSyllables requires positive integer keys`);
        }
        validateTemplateWeights(conditional, `${label}.byRootSyllables.${count}`, hasPrefix, hasSuffix);
      }
    }

    const morphophonemicPolicy = config.morphology.morphophonemicPolicy;
    if (morphophonemicPolicy !== undefined) {
      if (
        morphophonemicPolicy === null ||
        typeof morphophonemicPolicy !== "object" ||
        Array.isArray(morphophonemicPolicy)
      ) {
        throw new Error(
          "morphology.morphophonemicPolicy must be an object when provided",
        );
      }
      if (
        morphophonemicPolicy.preserveClusterLegality !== undefined &&
        typeof morphophonemicPolicy.preserveClusterLegality !== "boolean"
      ) {
        throw new Error(
          "morphology.morphophonemicPolicy.preserveClusterLegality must be boolean",
        );
      }
    }

    const validStressLevels = new Set<SyllableStressLevel>(["primary", "secondary", "unstressed"]);
    const validateStressLevels = (
      levels: readonly SyllableStressLevel[],
      label: string,
    ): void => {
      if (!Array.isArray(levels) || levels.length === 0) {
        throw new Error(`${label} must be a non-empty array when provided`);
      }
      for (const level of levels) {
        if (!validStressLevels.has(level)) {
          throw new Error(`${label} has invalid level "${String(level)}"`);
        }
      }
    };
    const validatePhonemeSelector = (
      selector: PhonemeSelector,
      label: string,
    ): void => {
      if (selector === null || typeof selector !== "object" || Array.isArray(selector)) {
        throw new Error(`${label} must be an object when provided`);
      }
      if (selector.voiced !== undefined && typeof selector.voiced !== "boolean") {
        throw new Error(`${label}.voiced must be boolean`);
      }
      for (const key of ["sounds", "manner", "place"] as const) {
        const values = selector[key];
        if (values !== undefined && (!Array.isArray(values) || values.length === 0)) {
          throw new Error(`${label}.${key} must be a non-empty array when provided`);
        }
      }
      for (const sound of selector.sounds ?? []) {
        if (!phonemeSounds.has(sound)) {
          throw new Error(`${label}.sounds contains unknown phoneme "${sound}"`);
        }
      }
    };
    const validateBoundarySyllableCondition = (
      condition: BoundarySyllableCondition,
      label: string,
    ): void => {
      if (condition === null || typeof condition !== "object" || Array.isArray(condition)) {
        throw new Error(`${label} must be an object when provided`);
      }
      if (condition.stress !== undefined) {
        validateStressLevels(condition.stress, `${label}.stress`);
      }
      if (condition.nucleus !== undefined) validatePhonemeSelector(condition.nucleus, `${label}.nucleus`);
      if (condition.coda !== undefined) validatePhonemeSelector(condition.coda, `${label}.coda`);
    };
    const validateAffixSyllables = (
      syllables: readonly AffixSyllable[] | undefined,
      label: string,
    ): void => {
      for (const [index, syllable] of (syllables ?? []).entries()) {
        if (syllable.stress !== undefined && syllable.stress !== "secondary") {
          throw new Error(
            `${label}[${index}].stress has invalid value "${String(syllable.stress)}" (must be "secondary" or omitted)`,
          );
        }
      }
    };
    const validateAffixForms = (affix: Affix, label: string): void => {
      validateAffixSyllables(affix.syllables, `${label}.syllables`);
      if (affix.hostGroup !== undefined && (typeof affix.hostGroup !== "string" || !affix.hostGroup.trim())) {
        throw new Error(`${label}.hostGroup must be a non-empty string`);
      }
      if (affix.hostCondition !== undefined) {
        if (!Array.isArray(affix.hostCondition) || affix.hostCondition.length === 0) {
          throw new Error(`${label}.hostCondition must be a non-empty array when provided`);
        }
        for (const [index, condition] of affix.hostCondition.entries()) {
          if (
            !condition ||
            typeof condition !== "object" ||
            Array.isArray(condition) ||
            (condition.stress === undefined && condition.nucleus === undefined && condition.coda === undefined)
          ) {
            throw new Error(
              `${label}.hostCondition[${index}] must specify at least one of stress, nucleus, or coda`,
            );
          }
          validateBoundarySyllableCondition(condition, `${label}.hostCondition[${index}]`);
        }
      }
      const expectedPosition = affix.type === "suffix" ? "preceding" : "following";
      for (const [index, variant] of (affix.allomorphs ?? []).entries()) {
        const variantLabel = `${label}.allomorphs[${index}]`;
        validateAffixSyllables(variant.syllables, `${variantLabel}.syllables`);
        if (!variant.phonologicalCondition && !variant.boundarySyllable) {
          throw new Error(
            `${variantLabel} must define phonologicalCondition, boundarySyllable, or both`,
          );
        }
        if (variant.phonologicalCondition) {
          validatePhonologicalCondition(
            variant.phonologicalCondition,
            `${variantLabel}.phonologicalCondition`,
          );
          if (variant.phonologicalCondition.position !== expectedPosition) {
            throw new Error(
              `${variantLabel}.phonologicalCondition.position must be "${expectedPosition}" for ${affix.type} allomorphs`,
            );
          }
        }
        if (variant.boundarySyllable) {
          validateBoundarySyllableCondition(
            variant.boundarySyllable,
            `${variantLabel}.boundarySyllable`,
          );
        }
      }
    };
    const validateOpenFinalNucleusReplacement = (
      rule: OpenFinalNucleusReplacement,
      label: string,
    ): void => {
      if (!Array.isArray(rule.sources) || rule.sources.length === 0) {
        throw new Error(`${label}.sources must be a non-empty array`);
      }
      for (const sound of rule.sources) {
        if (!sound || typeof sound !== "string") {
          throw new Error(`${label}.sources must contain non-empty strings`);
        }
      }
      if (rule.stress !== undefined) {
        validateStressLevels(rule.stress, `${label}.stress`);
      }
      if (!Array.isArray(rule.replacements) || rule.replacements.length === 0) {
        throw new Error(`${label}.replacements must be a non-empty array`);
      }
      let totalWeight = 0;
      for (const [sound, weight] of rule.replacements) {
        if (!sound || typeof sound !== "string") {
          throw new Error(`${label}.replacements contains an empty sound`);
        }
        if (!Number.isFinite(weight) || weight < 0) {
          throw new Error(`${label}.replacements has invalid weight ${String(weight)} for "${sound}" (must be >= 0)`);
        }
        totalWeight += weight;
      }
      if (!Number.isFinite(totalWeight) || totalWeight <= 0) {
        throw new Error(`${label}.replacements must have positive total weight`);
      }
      if (
        rule.probability !== undefined &&
        (!Number.isFinite(rule.probability) || rule.probability < 0 || rule.probability > 100)
      ) {
        throw new Error(`${label}.probability is ${String(rule.probability)}, must be in [0, 100]`);
      }
    };

    for (let i = 0; i < config.morphology.prefixes.length; i++) {
      const affix = config.morphology.prefixes[i];
      validateAffixForms(affix, `morphology.prefixes[${i}]`);
      if (affix.openFinalNucleusReplacements?.length) {
        throw new Error(`morphology.prefixes[${i}].openFinalNucleusReplacements is only supported on suffixes`);
      }
      if (!affix.morphophonemicRules) continue;
      for (let j = 0; j < affix.morphophonemicRules.length; j++) {
        validateMorphophonemicRule(
          affix,
          affix.morphophonemicRules[j],
          `morphology.prefixes[${i}].morphophonemicRules[${j}]`,
        );
      }
    }
    for (let i = 0; i < config.morphology.suffixes.length; i++) {
      const affix = config.morphology.suffixes[i];
      validateAffixForms(affix, `morphology.suffixes[${i}]`);
      if (affix.openFinalNucleusReplacements) {
        for (let j = 0; j < affix.openFinalNucleusReplacements.length; j++) {
          validateOpenFinalNucleusReplacement(
            affix.openFinalNucleusReplacements[j],
            `morphology.suffixes[${i}].openFinalNucleusReplacements[${j}]`,
          );
        }
      }
      if (!affix.morphophonemicRules) continue;
      for (let j = 0; j < affix.morphophonemicRules.length; j++) {
        validateMorphophonemicRule(
          affix,
          affix.morphophonemicRules[j],
          `morphology.suffixes[${i}].morphophonemicRules[${j}]`,
        );
      }
    }
  }

  if (config.clusterConstraint?.banned) {
    for (const [codaSound, onsetSound] of config.clusterConstraint.banned) {
      assertKnownPositionSound(codaSound, "coda", "clusterConstraint.banned");
      assertKnownPositionSound(onsetSound, "onset", "clusterConstraint.banned");
    }
  }

  if (config.clusterConstraint?.rules) {
    config.clusterConstraint.rules.forEach((rule, index) => {
      for (const sound of rule.coda.sounds ?? []) {
        assertKnownPositionSound(
          sound,
          "coda",
          `clusterConstraint.rules[${index}].coda.sounds`,
        );
      }
      for (const sound of rule.onset.sounds ?? []) {
        assertKnownPositionSound(
          sound,
          "onset",
          `clusterConstraint.rules[${index}].onset.sounds`,
        );
      }
      for (const [codaSound, onsetSound] of rule.except ?? []) {
        assertKnownPositionSound(
          codaSound,
          "coda",
          `clusterConstraint.rules[${index}].except`,
        );
        assertKnownPositionSound(
          onsetSound,
          "onset",
          `clusterConstraint.rules[${index}].except`,
        );
      }
    });
  }

  if (!config.phonemeLengthWeights?.length) {
    throw new Error("phonemeLengthWeights is required and must be non-empty");
  }
  if (!config.phonemeToSyllableWeights || Object.keys(config.phonemeToSyllableWeights).length === 0) {
    throw new Error("phonemeToSyllableWeights is required and must be non-empty");
  }

  const validateWeightedPairs = (
    pairs: [number, number][],
    label: string,
    keyType: "phoneme" | "syllable" = "phoneme",
  ): void => {
    let total = 0;
    for (const [value, weight] of pairs) {
      if (!Number.isFinite(value) || !Number.isInteger(value) || value < 1) {
        throw new Error(
          `${label} has invalid ${keyType} key "${value}" (must be integer >= 1)`,
        );
      }
      if (!Number.isFinite(weight) || weight <= 0) {
        throw new Error(
          `${label} has invalid weight "${weight}" for ${value} (must be > 0)`,
        );
      }
      total += weight;
    }
    if (total <= 0) {
      throw new Error(`${label} has zero total weight`);
    }
  };

  validateWeightedPairs(config.phonemeLengthWeights, "phonemeLengthWeights");

  const phonemeLengthSet = new Set(
    config.phonemeLengthWeights.map(([phonemeCount]) => phonemeCount),
  );

  for (const [phonemeCountStr, weights] of Object.entries(
    config.phonemeToSyllableWeights,
  )) {
    const phonemeCount = Number(phonemeCountStr);
    if (!Number.isInteger(phonemeCount) || phonemeCount < 1) {
      throw new Error(
        `phonemeToSyllableWeights has invalid phoneme length key "${phonemeCountStr}"`,
      );
    }
    if (!Array.isArray(weights) || weights.length === 0) {
      throw new Error(
        `phonemeToSyllableWeights.${phonemeCount} must be a non-empty array`,
      );
    }
    validateWeightedPairs(
      weights,
      `phonemeToSyllableWeights.${phonemeCount}`,
      "syllable",
    );
  }

  if (stress.fitted !== undefined) {
    validateFittedStressTable(
      stress.fitted,
      rootSyllableCountsNeedingStress(config.phonemeToSyllableWeights),
      "pronunciation.stress.fitted",
    );
  }

  for (const phonemeCount of phonemeLengthSet) {
    if (!config.phonemeToSyllableWeights[phonemeCount]) {
      throw new Error(
        `phonemeToSyllableWeights.${phonemeCount} is required because phonemeLengthWeights includes ${phonemeCount}`,
      );
    }
  }

  const { letterLengthRelaxedAfter, letterLengthTargets } = config.syllableStructure;
  validateLetterLengthRelaxedAfter(letterLengthRelaxedAfter, letterLengthTargets);
}

function isScheduleRecord(value: unknown): value is object {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isRootAttemptIndex(value: unknown, bare: boolean): value is number {
  return typeof value === "number" && (bare || Number.isInteger(value))
    && value >= 0 && value <= ROOT_ATTEMPT_CRITERIA.maxAttempts - 1;
}

function scheduledRow(schedule: LetterSchedule | undefined, syllables: number, letters: number) {
  if (!isScheduleRecord(schedule) || !Object.prototype.propertyIsEnumerable.call(schedule, syllables)) return;
  const row = schedule[syllables];
  if (isScheduleRecord(row) && Object.prototype.propertyIsEnumerable.call(row, letters)) return row;
}

/** Configs are caller-owned. Check the current entry and band even after construction. */
export function resolveLetterLengthRelaxedAfter(
  { letterLengthRelaxedAfter: schedule, letterLengthTargets }: SyllableStructureRules,
  syllableCount: number,
  letterLength: number,
  allowOneLetterMiss = false,
  bareRoll?: number,
): number | undefined {
  if (!isScheduleRecord(schedule)) return undefined;
  const override = bareRoll !== undefined && Object.prototype.propertyIsEnumerable.call(schedule, "bare")
    ? scheduledRow(schedule.bare, syllableCount, letterLength) : undefined;
  const row = override ?? scheduledRow(schedule, syllableCount, letterLength);
  if (!row && !allowOneLetterMiss) return undefined;
  const band = resolveLetterLengthBounds(letterLengthTargets, syllableCount);
  if (!band || !isWithinLetterLengthBand(letterLength, band)) return undefined;
  if (row) {
    const index = row[letterLength];
    if (!isRootAttemptIndex(index, override !== undefined)) return undefined;
    return override && bareRoll !== undefined ? Math.floor(index + bareRoll) : index;
  }
  const [, preferredMin, preferredMax] = band;
  return letterLength === preferredMin - 1 || letterLength === preferredMax + 1 ? 0 : undefined;
}

function validateLetterLengthRelaxedAfter(
  map: SyllableStructureRules["letterLengthRelaxedAfter"],
  letterLengthTargets: SyllableStructureRules["letterLengthTargets"],
  nested = false,
): void {
  if (map === undefined) return;
  const label = "syllableStructure.letterLengthRelaxedAfter" + (nested ? ".bare" : "");
  if (!isScheduleRecord(map)) {
    throw new Error(`${label} must be an object when provided`);
  }
  for (const [syllableKey, lengths] of Object.entries(map)) {
    if (!nested && syllableKey === "bare") {
      validateLetterLengthRelaxedAfter(map.bare, letterLengthTargets, true);
      continue;
    }
    const syllableCount = Number(syllableKey);
    if (!Number.isSafeInteger(syllableCount) || syllableCount < 1 || String(syllableCount) !== syllableKey) {
      throw new Error(
        `${label} has invalid syllable-count key "${syllableKey}"`,
      );
    }
    if (!isScheduleRecord(lengths)) {
      throw new Error(
        `${label}.${syllableCount} must be an object of letter-length values`,
      );
    }
    const band = resolveLetterLengthBounds(letterLengthTargets, syllableCount);
    for (const [letterKey, value] of Object.entries(lengths)) {
      const letterLength = Number(letterKey);
      if (!Number.isSafeInteger(letterLength) || letterLength < 1 || String(letterLength) !== letterKey) {
        throw new Error(
          `${label}.${syllableCount} has invalid letter-length key "${letterKey}"`,
        );
      }
      const path = `${label}.${syllableCount}.${letterLength}`;
      if (!isRootAttemptIndex(value, nested)) {
        throw new Error(
          `${path} attempt index must be ${nested ? "a number" : "an integer"} from 0 to ${ROOT_ATTEMPT_CRITERIA.maxAttempts - 1}`,
        );
      }
      if (!band) throw new Error(`${path} requires letterLengthTargets`);
      if (!isWithinLetterLengthBand(letterLength, band)) {
        throw new Error(`${path} is outside the letter-length band [${band[0]}, ${band[3]}]`);
      }
    }
  }
}

/**
 * Compute sonority levels for every phoneme from the language config's
 * sonority hierarchy. This guarantees levels stay consistent with the
 * hierarchy — no stale cache possible.
 */
export function computeSonorityLevels(
  config: LanguageConfig,
): Map<Phoneme, number> {
  return inventorySonorityLevels(config.phonemes, config.sonorityHierarchy);
}

/**
 * Coarse manner-only sonority rank for a phoneme.
 *
 * Returns the manner-of-articulation component from the language config's
 * sonority hierarchy, without place/voicing/tense adjustments. This groups
 * all stops together, all fricatives together, etc.
 *
 * Used for SSP validation at syllable boundaries where manner *class* matters
 * more than fine-grained place distinctions. (All stops are equally bad in a
 * three-stop cluster like /kt.p/, regardless of which places are involved.)
 */
export function sonorityClass(p: Phoneme, config: Pick<LanguageConfig, "sonorityHierarchy">): number {
  return (
    config.sonorityHierarchy.mannerOfArticulation[p.mannerOfArticulation] ?? 0
  );
}
