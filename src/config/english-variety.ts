import type { FittedEngineTables } from "../core/engines/fitted-data.js";
import type { FittedStressTable } from "../core/fitted-stress-data.js";
import type { FittedSuffixes } from "../core/morphology/suffix-choice.js";
import type { FittedSpellings } from "../core/writers/fitted-tables.js";
import type { FamilySpellingRule } from "./affix-families.js";
import { copySettings, freezeSettings } from "./copy-settings.js";
import {
  ENGLISH_MAX_CODA_LENGTH,
  ENGLISH_MAX_ONSET_LENGTH,
  englishBannedWordFinalCodas,
  englishClusterConstraint,
  englishClusterLimits,
  englishCodaConstraints,
  englishGenerationWeights,
  englishHiatusPolicy,
  englishInvalidClusters,
  englishMedialCodaDrops,
  englishMedialOnsetAlternations,
  englishRootRepetition,
  englishSonorityConstraints,
  englishSonorityHierarchy,
  englishUnstressedRootNuclei,
} from "./english-roots.js";
import { englishMorphology } from "./english-suffixes.js";
import {
  DEFAULT_ROOT_REPAIRS,
  type AspirationRules,
  type CodaConstraints,
  type FittedSpellingConfig,
  type FittedStressRules,
  type LanguageConfig,
  type MedialOnsetDrop,
  type RootFinalCodaProfile,
  type RootInitialOnsetLengths,
  type RootVowelPairs,
  type TemplateWeights,
  type VowelReductionRule,
  type WrittenFormConstraints,
} from "./language.js";

/** The built-in varieties supply their own root, stress and spelling counts. */
export type EnglishConfig = Omit<LanguageConfig, "spelling"> & {
  root: { fittedRoots: FittedEngineTables };
  phonology: { stress: FittedStressRules };
  spelling: FittedSpellingConfig;
  pronunciation: { aspiration: AspirationRules };
};

/** Counts from one variety's dictionary: how long its roots are and which affixes they take. */
export interface EnglishLexicon {
  /** Weights by phoneme count, then by syllable count, that give finished words the syllable counts of ordinary English words. */
  rootLengths: Readonly<Record<string, Readonly<Record<string, number>>>>;
  initialOnsetLengths: RootInitialOnsetLengths;
  finalCodaCounts: RootFinalCodaProfile["counts"];
  finalCodaLengths: RootFinalCodaProfile["lengths"];
  vowelPairs: RootVowelPairs;
  /** By the root's syllable count. */
  templates: Readonly<Record<number, TemplateWeights>>;
  affixFrequencies: Readonly<Record<string, number>>;
}

/** Everything that sets one variety of English apart. {@link englishVariety} adds what they share. */
export interface EnglishVariety {
  id: string;
  name: string;

  /** The variety's sounds, as `englishInventory` makes them from its vowels. */
  phonemes: LanguageConfig["phonology"]["phonemes"];
  phonemeMaps: LanguageConfig["phonology"]["phonemeMaps"];
  /** Vowels that one letter can write before a final consonant, which then doubles before a suffix: hop, hopping, but also star, starring. */
  doublingVowels: string[];
  /** Vowels that cannot end a word. */
  checkedVowels: string[];
  /** Vowels that make a syllable heavy with no consonant after them. */
  longVowels: string[];
  /** Vowels with an "r" in them. A root that ends in one takes suffixes as if it ended in a consonant. */
  rhoticVowels: string[];
  /** The weak "er" of *letter*: one vowel, or a vowel and an "r". */
  weakEr: readonly [vowel: string, ...coda: string[]];
  /** The stressed "er" of *prefer*. */
  stressedEr: readonly [vowel: string, ...coda: string[]];
  /** The vowel of *lot*, which "oh" shortens to before -ity. */
  lotVowel: string;
  /** The vowel of *cure*. */
  cureVowel: string;

  /** Consonants and "y" that start a syllable, as in *cute*. */
  yOnsets: string[][];
  /** Vowels that never stand before some final consonants in a root, besides the shared rules. */
  bannedRimes: NonNullable<CodaConstraints["bannedNucleusCodaCombinations"]>;
  /** Where two syllables join, pairs of sounds that this variety has and the shared rules ban. */
  allowedJoins?: [coda: string, onset: string][];
  /** Syllable endings that this variety has besides the shared ones. */
  ownCodas?: string[][];
  medialOnsetDrops: readonly MedialOnsetDrop[];
  vowelReduction: VowelReductionRule[];
  /** Sounds that a word is spelled with but speakers drop unless a vowel follows, as the British do "r". */
  prevocalicOnly?: readonly string[];

  /** Whether -ary and -ory keep a full vowel after a weak syllable: *military* MIL-i-tair-ee. */
  fullAryOry: boolean;
  izeSpelling: "ize" | "ise";
  /** Spelling rules at a suffix join that only this variety has. They apply after the shared ones. */
  suffixSpelling?: Readonly<Record<string, FamilySpellingRule>>;
  initialSpellings: WrittenFormConstraints["initialSpellings"];
  fallbackSpellings?: FittedSpellingConfig["fallbackSpellings"];

  lexicon: EnglishLexicon;
  fittedRoots: FittedEngineTables;
  fittedSpellings: FittedSpellings;
  fittedStress: FittedStressTable;
  fittedSuffixes: FittedSuffixes;
  /** Dictionary words with one suffix on another, which the lexicon's own counts leave out. */
  stackedSuffixes?: StackedSuffixes;
}

export interface StackedSuffixes {
  /** By the first suffix, then the second. */
  pairs: Readonly<Record<string, Readonly<Record<string, number>>>>;
  /** By the root's syllable count. */
  rootSyllables: Readonly<Record<string, number>>;
  /** `fittedSuffixes.balance`, fitted with second suffixes on. */
  balance: Readonly<Record<string, number>>;
}

const gReadsHardBefore = [..."abcdfghjklmnopqrstuvwxz"];
/** Dictionary roots start with x for the z sound only before e and y (xenon, xylophone). */
const xReadsKsBefore = [..."abcdfghijklmnopqrstuvwxz"];

const englishWrittenForm = ({ initialSpellings, cureVowel }: EnglishVariety): WrittenFormConstraints => ({
  oneLetterWords: [
    { phoneme: "eɪ", letter: "a", share: 1 / 2 },
    { phoneme: "aɪ", letter: "i", share: 1 / 3 },
  ],
  wordStartOnly: [{ letters: "x", sound: "z" }],
  initialSpellings,
  policy: "preserve-phones",
  maxConsonantLetters: 4,
  hardLetters: [
    { name: "hard-c", phoneme: "k", letter: "c", softBefore: ["e", "i", "y"] },
  ],
  letterContexts: [
    { name: "soft-c", phoneme: "s", forms: ["sc", "c"], hardBefore: ["a", "o", "u"] },
    { name: "soft-g", phoneme: "dʒ", forms: ["gg", "g"], hardBefore: gReadsHardBefore },
    { name: "soft-g-zh", phoneme: "ʒ", forms: ["g"], hardBefore: gReadsHardBefore },
    { name: "hard-ch", phoneme: "k", forms: ["ch"], hardBefore: ["e", "i", "y"], atRootEnd: true },
    { name: "x-as-z", phoneme: "z", forms: ["x"], hardBefore: xReadsKsBefore },
    // An x spells "k" only before "s" or "sh" (exceed, anxious), "g" before "z" (exhibit) and "ksh" before "oo" (sexual).
    { name: "x-as-k", phoneme: "k", forms: ["x"], hardBefore: ["s"], hardExceptBeforeSounds: ["s", "ʃ"] },
    { name: "x-as-g", phoneme: "g", forms: ["x"], hardBefore: [], hardExceptBeforeSounds: ["z", "ʒ"] },
    { name: "x-as-ksh", phoneme: "k ʃ", forms: ["x"], hardBefore: [], hardExceptBeforeSounds: ["u"] },
    // A u reads as "w" before another vowel letter (quick, suave), but uu reads as one vowel (vacuum).
    { name: "w-before-u", phoneme: "w", forms: ["qu", "u"], hardBefore: ["u"] },
    { name: "y-before-u", phoneme: "j", forms: ["u"], hardBefore: ["u"] },
    // A y opens you, your and year. After a consonant English writes u or i: cute, accurate, junior.
    { name: "y-after-consonant", phoneme: "j", forms: ["y"], hardBefore: [], hardAfterConsonantBefore: ["u", "ʊ", cureVowel] },
    // "KYOO" is cu in cute and accurate. Only a final queue writes it with qu.
    { name: "k-before-y-sound", phoneme: "k", forms: ["que", "qu"], hardBefore: [], hardBeforeSounds: ["j"] },
    { name: "k-before-u", phoneme: "k", forms: ["qu"], hardBefore: ["u"] },
    // "YOO" before a last consonant takes a silent e: cute, volume. No fitted root leaves it off but before r.
    { name: "yoo-before-last", phoneme: "j u", forms: ["u"], hardBefore: [], hardBeforeLast: [..."bcdfghjklmnpqstvwxz"] },
  ],
});

/** How many roots have each phoneme count, and how many syllables those have. */
function rootLengthWeights({ rootLengths }: EnglishLexicon): LanguageConfig["targets"] {
  const rows = Object.entries(rootLengths).map(([phones, syllables]) =>
    [Number(phones), Object.entries(syllables).map(([count, weight]): [number, number] => [Number(count), weight])] as const);
  return {
    phonemeLengthWeights: rows.map(([phones, syllables]) => [phones, syllables.reduce((total, [, weight]) => total + weight, 0)]),
    phonemeToSyllableWeights: Object.fromEntries(rows),
  };
}

/**
 * Build the config of one variety of English. The settings in it are copies, so
 * an edit to one variety's config never reaches another's.
 */
export function englishVariety(variety: EnglishVariety): EnglishConfig {
  // The tables are too large to copy for every config and generator.
  [variety.fittedRoots, variety.fittedSpellings, variety.fittedStress].forEach(freezeSettings);
  // No other variety has these.
  const own = [variety.phonemes, variety.phonemeMaps];
  return copySettings<EnglishConfig>({
    id: variety.id,
    name: variety.name,
    phonology: {
      phonemes: variety.phonemes,
      phonemeMaps: variety.phonemeMaps,
      invalidClusters: englishInvalidClusters,
      sonorityHierarchy: englishSonorityHierarchy,
      syllableStructure: {
        maxOnsetLength: ENGLISH_MAX_ONSET_LENGTH,
        maxCodaLength: ENGLISH_MAX_CODA_LENGTH,
        maxNucleusLength: 1,
      },
      clusterConstraint: englishClusterConstraint(variety),
      codaConstraints: englishCodaConstraints(variety),
      checkedVowels: variety.checkedVowels,
      clusterLimits: englishClusterLimits(variety),
      consonantRules: {
        avoidClusterRepetition: true, onsetSonority: true, codaSonority: true,
        junctionSonority: true, junctionArticulation: true,
      },
      sonorityConstraints: englishSonorityConstraints,
      bannedWordFinalCodas: englishBannedWordFinalCodas,
      medialOnsetDrops: variety.medialOnsetDrops,
      stress: {
        fitted: variety.fittedStress,
        nucleus: {
          stressedNucleusBan: ["ə"],
          secondaryStressBan: ["ə", ...variety.rhoticVowels],
        },
      },
    },
    root: {
      engine: "joint-rime-onset",
      fittedRoots: variety.fittedRoots,
      generationWeights: englishGenerationWeights(variety),
      hiatusPolicy: englishHiatusPolicy(variety),
      rootRepetition: englishRootRepetition,
      medialCodaDrops: englishMedialCodaDrops(variety),
      medialOnsetAlternations: englishMedialOnsetAlternations(variety),
      unstressedRootNuclei: englishUnstressedRootNuclei,
      rootRepairs: DEFAULT_ROOT_REPAIRS,
    },
    targets: rootLengthWeights(variety.lexicon),
    pronunciation: {
      rootRepetition: { minimumNucleusSyllables: 3, tripleReductionMultiplier: 0.2 },
      prevocalicOnly: variety.prevocalicOnly,
      stressedRootOpening: { letter: "e", following: "k", source: "ɪ", target: "ɛ" },
      aspiration: {
        enabled: true,
        targets: [{ segment: "onset", index: 0, manner: ["stop"], voiced: false }],
        rules: [
          { id: "post-s", when: { previousCodaSounds: ["s"] }, probability: 5 },
          { id: "word-initial", when: { wordInitial: true }, probability: 95 },
          { id: "stressed-onset", when: { stressed: true }, probability: 90 },
          { id: "post-stressed", when: { postStressed: true }, probability: 50 },
        ],
        fallbackProbability: 30,
      },
      vowelReduction: {
        enabled: true,
        rules: variety.vowelReduction,
        reduceSecondaryStress: false,
        positionalModifiers: { wordInitial: 0.70, wordMedial: 1.0, wordFinal: 0.65 },
      },
    },
    spelling: {
      writer: "fitted-pair-trigram",
      fittedSpellings: variety.fittedSpellings,
      writtenFormConstraints: englishWrittenForm(variety),
      fallbackSpellings: variety.fallbackSpellings,
    },
    morphology: englishMorphology(variety),
  }, new Map(own.map((setting) => [setting, setting])));
}
