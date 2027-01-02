/**
 * What a language is made of. A config is plain data: the generator reads it and
 * never changes it, so treat one as read-only once a generator uses it.
 */
import type { MorphologyTemplate, Phoneme } from "../types.js";
import type { FittedEngineTables } from "../core/engines/fitted-data.js";
import type { FittedStressTable } from "../core/fitted-stress-data.js";
import type { FittedSuffixes } from "../core/morphology/suffix-choice.js";
import type { FittedSpellings } from "../core/writers/fitted-tables.js";
import type { PhonemeSelector } from "../utils/phonemes.js";

export type { PhonemeSelector } from "../utils/phonemes.js";

/** Each option with its weight. */
export type Weights<T> = readonly (readonly [option: T, weight: number])[];

export interface LanguageConfig {
  readonly id: string;
  readonly name: string;
  readonly phonology: PhonologyConfig;
  readonly root: RootConfig;
  /** How common roots are with this many sounds and, inside that, this many syllables. */
  readonly rootLengths: Readonly<Record<number, Readonly<Record<number, number>>>>;
  readonly morphology?: MorphologyConfig;
  readonly pronunciation?: PronunciationConfig;
  /** Omit to generate pronunciations without a written form. */
  readonly spelling?: SpellingConfig;
}

// ---------------------------------------------------------------------------
// Phonology
// ---------------------------------------------------------------------------

export interface PhonologyConfig {
  readonly phonemes: readonly Phoneme[];
  readonly clusterLimits: ClusterLimits;
  /** Order the consonants of a syllable, and of a join between two, by how open they are. */
  readonly sonority?: SonorityRules;
  /** Which sounds may meet where one syllable ends and the next begins. The coda loses the sounds a rule bans. */
  readonly boundaryRules?: readonly BoundaryRule[];
  readonly codaConstraints?: CodaConstraints;
  /** Short vowels that need a consonant after them at the end of a word, as in *book*. */
  readonly checkedVowels?: readonly string[];
  /** Root-final codas that no longer cluster can hide. */
  readonly bannedWordFinalCodas?: readonly (readonly string[])[];
  readonly medialOnsetDrops?: readonly MedialOnsetDrop[];
  readonly stressBans?: StressBans;
}

export interface ClusterLimits {
  readonly maxOnset: number;
  readonly maxCoda: number;
  /** Sounds that may close a coda one sound longer than `maxCoda`. */
  readonly codaAppendants?: readonly string[];
  /** Allowed clusters of two or more sounds. Without a list, sonority alone decides. */
  readonly attestedOnsets?: readonly (readonly string[])[];
  readonly attestedCodas?: readonly (readonly string[])[];
}

/** Higher values are more open: vowels highest, stops lowest. A sound's level adds its manner, place and bonuses. */
export interface SonorityRules {
  readonly mannerOfArticulation: Readonly<Partial<Record<Phoneme["mannerOfArticulation"], number>>>;
  readonly placeOfArticulation: Readonly<Partial<Record<Phoneme["placeOfArticulation"], number>>>;
  readonly voicedBonus: number;
  readonly tenseBonus: number;
  /** Sounds that may break the order, as /s/ does in *stop* and *mon.ster*. */
  readonly exempt: readonly string[];
  /** Chance, out of 100, that a coda loses its last sound before an onset of the same level. */
  readonly equalSonorityDrop: number;
  /** The same for a coda that opens toward the next onset. */
  readonly risingCodaDrop: number;
}

export interface BoundaryRule {
  readonly mode: "ban" | "allow-only";
  readonly coda: PhonemeSelector;
  readonly onset: PhonemeSelector;
  readonly relation?: { readonly place?: "same" | "different"; readonly voiced?: "same" | "different" };
  readonly except?: readonly (readonly [coda: string, onset: string])[];
}

export interface CodaConstraints {
  /** Sounds that may end a root. */
  readonly allowedFinal?: readonly string[];
  readonly voicingAgreement?: boolean;
  readonly homorganicNasalStop?: boolean;
  /**
   * Sounds that a nucleus never has in its coda. With `followingOnset`, it only never has them right
   * after it: first in its coda or, if it has none, first in the next root syllable.
   */
  readonly bannedNucleusCodaCombinations?: readonly {
    readonly nucleus: readonly string[];
    readonly coda: readonly string[];
    readonly followingOnset?: boolean;
  }[];
  readonly bannedOnsetRimeCombinations?: readonly {
    readonly onsetFinal: readonly string[];
    readonly nucleus?: readonly string[];
    readonly coda?: readonly string[];
  }[];
  /**
   * For each of these whole onsets in a root, the only nuclei allowed and the coda sounds banned.
   * With `after`, the onset can only follow a syllable with one of these nuclei and last coda sounds.
   */
  readonly wholeOnsetRimes?: readonly {
    readonly onsets: readonly (readonly string[])[];
    readonly nuclei: readonly string[];
    readonly bannedCoda?: readonly string[];
    readonly after?: { readonly nuclei: readonly string[]; readonly codaFinal: readonly string[] };
  }[];
}

/** A single onset sound that a root loses after an open syllable with one of these vowels. */
export interface MedialOnsetDrop {
  readonly onset: string;
  readonly afterOpen: readonly string[];
}

/**
 * Vowel groups that a root never mixes. A suffix changes its vowels to the root's group.
 * Prefixes and vowels outside every group stay as they are.
 */
export interface VowelHarmonyRules {
  /** Counterparts share a position: `[["a", "o"], ["æ", "ø"]]` pairs /a/ with /æ/ and /o/ with /ø/. */
  readonly groups: readonly (readonly string[])[];
}

export type FixedStressRule = "first" | "last" | "penultimate" | "none";

export interface StressBans {
  /** Vowels that never carry the main stress. */
  readonly primaryBan?: readonly string[];
  readonly secondaryBan?: readonly string[];
}

// ---------------------------------------------------------------------------
// Roots
// ---------------------------------------------------------------------------

/** `phonotactics` draws from the inventory and the rules alone. `joint-rime-onset` draws from a dictionary's counts. */
export type RootConfig = RootRules & (
  | ({ readonly engine: "phonotactics" } & PhonotacticRootConfig)
  | ({ readonly engine: "joint-rime-onset" } & FittedRootConfig)
);

export interface RootRules {
  readonly generationWeights: GenerationWeights;
  readonly hiatusPolicy?: HiatusPolicy;
  readonly rootRepetition?: RootRepetitionPolicy;
  readonly unstressedFinalNuclei?: UnstressedFinalNuclei;
}

export interface PhonotacticRootConfig {
  readonly stress: FixedStressRule;
  readonly vowelHarmony?: VowelHarmonyRules;
  /** Multiplies the weight of /j/ and /w/ right after a vowel. */
  readonly postVowelGlideMultiplier?: number;
}

export interface FittedRootConfig {
  readonly fittedRoots: FittedEngineTables;
  readonly fittedStress: FittedStressTable;
  /** Onset lengths at the start of a root, by syllables, then sounds, then the length of its final coda. */
  readonly initialOnsetLengths: Readonly<Record<number, Readonly<Record<number, Readonly<Record<number, Weights<number>>>>>>>;
  /** Coda lengths at the end of a root, by syllables, then sounds. */
  readonly finalCodaLengths: Readonly<Record<number, Readonly<Record<number, Weights<number>>>>>;
  /** How often each coda ends a root, by its sounds joined with commas. */
  readonly finalCodaCounts: Readonly<Record<string, number>>;
  /**
   * Root counts by syllable count, then by the consonants between the first and
   * last vowels, then by which vowels directly follow another. A pair is named by
   * its second vowel's syllable index: `"1,3"` in a four-syllable root, `""` for none.
   */
  readonly vowelPairs: Readonly<Record<number, Readonly<Record<number, Readonly<Record<string, number>>>>>>;
  readonly medialCodaDrops: readonly MedialCodaDrop[];
  readonly medialOnsetAlternations: readonly MedialOnsetAlternation[];
}

/** Weights for cluster lengths where no dictionary count decides. */
export interface GenerationWeights {
  readonly onsetLength: {
    readonly monosyllabic: Weights<number>;
    readonly followingNucleus: Weights<number>;
    readonly default: Weights<number>;
    /** In place of `default` from three syllables on. */
    readonly long?: Weights<number>;
  };
  readonly codaLength: {
    /** By the length of the onset. */
    readonly monosyllabic: Readonly<Record<number, Weights<number>>>;
    readonly monosyllabicDefault: Weights<number>;
    readonly polysyllabicNonzero: Weights<number>;
    readonly zeroWeightEndOfWord: number;
    readonly zeroWeightMidWord: number;
  };
}

export interface HiatusPolicy {
  /** Chance, out of 100, that the shape planner keeps a consonant between two vowels. */
  readonly planGuardProbability: number;
  /** Onsets inserted between two vowels that the plan did not put together. */
  readonly fallbackBridgeOnsets: Weights<string>;
}

/** How much less often a root of three syllables or more repeats a sound. */
export interface RootRepetitionPolicy {
  /** For a third identical vowel in a row. */
  readonly tripleNucleusMultiplier: number;
  /** For a coda that starts like the onset ends. */
  readonly matchingCodaMultiplier: number;
  readonly matchingCodaOverrides: Readonly<Record<string, number>>;
  readonly preserveCodaInitials: readonly string[];
}

export interface MedialCodaDrop {
  readonly coda: readonly string[];
  readonly onsetInitial: string;
  readonly keepBefore: readonly (readonly string[])[];
  readonly probability: number;
}

export interface MedialOnsetAlternation {
  readonly coda: readonly string[];
  readonly source: string;
  readonly target: string;
  readonly rimes: readonly (readonly string[])[];
}

export interface UnstressedFinalNuclei {
  readonly preserveCodaInitials: readonly string[];
  readonly alternations: readonly {
    readonly source: string;
    readonly target: string;
    readonly probability: number;
    readonly coda: readonly string[];
    readonly preserveAfter?: readonly string[];
    readonly beforeNeutralSuffix?: boolean;
  }[];
}

// ---------------------------------------------------------------------------
// Pronunciation
// ---------------------------------------------------------------------------

export interface PronunciationConfig {
  readonly stressedRootOpening?: StressedRootOpening;
  readonly aspiration?: AspirationChances;
  readonly vowelReduction?: VowelReductionConfig;
  /**
   * Sounds at the end of a syllable that are spoken only before a vowel. A
   * British config lists "r": *car* is KAH, but *starry* keeps it.
   * `Word.lexical`, which the spelling reads, keeps them everywhere.
   */
  readonly prevocalicOnly?: readonly string[];
}

/** How a fitted root of two syllables that starts with this vowel is read once the writer chose `letter` for it. */
export interface StressedRootOpening {
  readonly letter: string;
  readonly following: string;
  readonly source: string;
  readonly target: string;
}

/** Chances, out of 100, that a voiceless stop gets a puff of air at the start of a syllable. The first that applies counts. */
export interface AspirationChances {
  readonly afterS: number;
  readonly wordInitial: number;
  readonly stressed: number;
  readonly postStressed: number;
  readonly otherwise: number;
}

export interface VowelReductionConfig {
  readonly rules: readonly VowelReductionRule[];
  readonly positionalModifiers: { readonly wordInitial: number; readonly wordMedial: number; readonly wordFinal: number };
}

export interface VowelReductionRule {
  readonly source: string;
  readonly target: string;
  readonly probability: number;
  readonly finalProbability?: number;
  /** Coda sounds right after the vowel that keep it full. */
  readonly keepBefore?: readonly string[];
}

// ---------------------------------------------------------------------------
// Spelling
// ---------------------------------------------------------------------------

export type SpellingConfig =
  | { readonly writer: "direct"; readonly mapping: Readonly<Record<string, string>> }
  | ({ readonly writer: "fitted-pair-trigram" } & FittedSpellingConfig);

export interface FittedSpellingConfig {
  /** Counts of how dictionary roots spell their sounds, which the writer draws from. */
  readonly fittedSpellings: FittedSpellings;
  /** Spellings for sounds that no fitted root has. */
  readonly fallbackSpellings?: Readonly<Record<string, string>>;
  readonly oneLetterWords?: Readonly<Record<string, { readonly letter: string; readonly share: number }>>;
  /** Spellings a root may start with only where the word starts too: an x for "z", as in *xylophone*. */
  readonly wordStartOnly?: readonly { readonly letters: string; readonly sound: string }[];
  /** Rare ways to spell a root's first sound, such as the gn of *gnome*, and how far to hold them back. */
  readonly initialSpellings?: readonly InitialSpelling[];
  readonly misreadings?: readonly Misreading[];
}

export interface InitialSpelling {
  readonly letters: string;
  readonly sound: string;
  /** Spellings that never stand in for this one. */
  readonly avoid?: readonly string[];
  /** The most this spelling may take of the sound's one-sound spellings, by root length. */
  readonly mostShare?: { readonly oneSyllable?: number; readonly longer?: number };
}

/** Where a reader would hear another sound than the one a spelling stands for. */
export interface Misreading {
  /** One sound, or two with a space between them. */
  readonly sound: string;
  /** The spellings, or the letter they all end in. */
  readonly forms: readonly string[] | { readonly endingIn: string };
  /** Starts of the next spelling. */
  readonly before?: readonly string[];
  /** Next sounds, unless that sound and one more end the root: English spells "KYOO" with qu only in *queue*. */
  readonly beforeSounds?: readonly string[];
  /** Letters that end the root alone: *cute*, not *cut*. */
  readonly beforeLast?: readonly string[];
  /** Next sounds, where a consonant sound comes before the spelling: *accurate*, not *ackyourate*. */
  readonly afterConsonantBefore?: readonly string[];
  /** The only next sounds it reads right before. It misreads before every other, and at the root's end. */
  readonly exceptBeforeSounds?: readonly string[];
  readonly atRootEnd?: boolean;
}

// ---------------------------------------------------------------------------
// Morphology
// ---------------------------------------------------------------------------

export type TemplateWeights = Readonly<Record<MorphologyTemplate, number>>;

export interface MorphologyConfig {
  readonly prefixes: readonly Affix[];
  readonly suffixes: readonly Affix[];
  /** Choose among the suffixes by the root's length and ending. */
  readonly fittedSuffixes?: FittedSuffixes;
  /**
   * How often each suffix takes a second one, as in *paint-er-s*: the first
   * suffix's spelling, then the second's, then the chance from 0 to 1.
   */
  readonly secondSuffixes?: Readonly<Record<string, Readonly<Record<string, number>>>>;
  readonly templateWeights: TemplateWeights;
  /** In place of `templateWeights` for roots with this many syllables. */
  readonly templateWeightsByRootSyllables?: Readonly<Record<number, TemplateWeights>>;
}

export interface AffixSyllable {
  readonly onset: readonly string[];
  readonly nucleus: readonly string[];
  readonly coda: readonly string[];
  readonly stress?: "secondary";
}

/** An affix as it is said and written. */
export interface AffixForm {
  readonly written: string;
  /** Its own syllables, or the consonants it adds to the root's last one, as the -s of *cats* does. */
  readonly sounds: readonly AffixSyllable[] | { readonly consonants: readonly string[] };
}

export interface Affix extends AffixForm {
  readonly frequency: number;
  readonly stressEffect: StressEffect;
  /** Other forms of this affix. The first that fits the root wins. */
  readonly allomorphs?: readonly Allomorph[];
  readonly boundaryTransforms?: readonly BoundaryTransform[];
  readonly soundRules?: readonly SoundRule[];
  readonly openFinalNucleusReplacements?: readonly OpenFinalNucleusReplacement[];
  /** The affix attaches only where the root syllable beside it matches one of these. */
  readonly hostCondition?: readonly SyllableCondition[];
  /** Affixes of one group stand in for each other when the root cannot host one. */
  readonly hostGroup?: string;
  /** The vowel this suffix has once a second suffix stresses it: *nation-al*, *nation-AL-ity*. */
  readonly stressedNucleus?: string;
}

export type StressEffect =
  | { readonly kind: "none" }
  /** Move the main stress only when it is more than `beyond` syllables before the suffix: *documentary*, but *momentary*. */
  | { readonly kind: "pull-distant"; readonly beyond: number; readonly weight: SyllableWeight }
  /** Stress the syllable before the suffix. With `skipLight`, pass over a light one: *personal*, but *parental*. */
  | { readonly kind: "attract-preceding"; readonly skipLight?: SyllableWeight }
  /** Stress the affix itself. With `clearBefore`, the syllable before it loses its stress. */
  | { readonly kind: "primary"; readonly clearBefore?: boolean }
  | { readonly kind: "secondary" };

/** Which syllables are heavy: a long vowel, or two consonants before the next vowel. */
export interface SyllableWeight {
  readonly longVowels: readonly string[];
  /** Vowels that count as a vowel plus one consonant, such as "er". */
  readonly rhoticVowels: readonly string[];
}

export type StressLevel = "primary" | "secondary" | "unstressed";

export interface SyllableCondition {
  readonly stress?: readonly StressLevel[];
  readonly nucleus?: PhonemeSelector;
  /** The last coda sound. */
  readonly coda?: PhonemeSelector;
}

export interface Allomorph extends AffixForm {
  /** The root sound beside the affix. */
  readonly neighbor?: PhonemeSelector;
  readonly syllable?: SyllableCondition;
}

/** What a root's final written e does: nothing, soften a c or g, spell the vowel, or spell "er" as re. */
export type FinalERole = "silent" | "softening" | "vowel" | "rhotic";

/** A spelling change in the root where an affix joins. */
export interface BoundaryTransform {
  readonly name: string;
  readonly match: RegExp;
  readonly replace: string;
  /** Transforms that rule this one out when they applied before it. */
  readonly blockedBy?: readonly string[];
  readonly boundarySyllable?: readonly SyllableCondition[];
  readonly finalE?: readonly FinalERole[];
  readonly affixMatch?: RegExp;
  /** The affix is then written like this. */
  readonly affixWritten?: string;
}

/** A sound change in the root where a suffix joins: *opaque*, *opacity*. */
export interface SoundRule {
  readonly name: string;
  /** The root's last sound, or the vowel of its last syllable. */
  readonly target: "edge" | "nucleus";
  readonly source: PhonemeSelector;
  readonly boundarySyllable?: readonly SyllableCondition[];
  readonly replaceSound: string;
  readonly writtenMatch: RegExp;
  readonly writtenReplace: string;
}

/** Swap an open vowel that ends the root before a suffix that starts with one. */
export interface OpenFinalNucleusReplacement {
  readonly sources: readonly string[];
  readonly stress: readonly StressLevel[];
  /** Vowels to choose from, each with its weight and any consonants that follow it, as an "r" does in a British "er". */
  readonly replacements: readonly (readonly [sound: string, weight: number, coda?: readonly string[]])[];
}
