/** Builds the config of one variety of English from what sets it apart. */
import type { FittedEngineTables } from "../core/engines/fitted-data.js";
import type { FittedStressTable } from "../core/fitted-stress-data.js";
import type { FittedSuffixes } from "../core/morphology/suffix-choice.js";
import type { FittedSpellings } from "../core/writers/fitted-tables.js";
import type { Phoneme } from "../types.js";
import { englishPhonology, englishRoot } from "./english-roots.js";
import { englishMorphology, type SpellingRule } from "./english-suffixes.js";
import type {
  CodaConstraints, FittedRootConfig, FittedSpellingConfig, InitialSpelling, LanguageConfig, MedialOnsetDrop, Misreading, RootRules, TemplateWeights, VowelReductionRule,
} from "./language.js";

/** The built-in varieties all draw roots, stress and spellings from a dictionary. */
export type EnglishConfig = LanguageConfig & {
  readonly root: RootRules & { readonly engine: "joint-rime-onset" } & FittedRootConfig;
  readonly spelling: { readonly writer: "fitted-pair-trigram" } & FittedSpellingConfig;
};

/** Counts from one variety's dictionary: how long its roots are and which affixes they take. */
export interface EnglishLexicon extends Pick<FittedRootConfig, "initialOnsetLengths" | "finalCodaCounts" | "finalCodaLengths" | "vowelPairs">, Pick<LanguageConfig, "rootLengths"> {
  /** By the root's syllable count. */
  readonly templates: Readonly<Record<number, TemplateWeights>>;
  readonly affixFrequencies: Readonly<Record<string, number>>;
}

/** Everything that sets one variety of English apart. */
export interface EnglishVariety {
  readonly id: string;
  readonly name: string;
  readonly phonemes: readonly Phoneme[];
  /** Vowels that one letter can write before a final consonant, which then doubles before a suffix: hop, hopping, but also star, starring. */
  readonly doublingVowels: readonly string[];
  /** Vowels that cannot end a word. */
  readonly checkedVowels: readonly string[];
  /** Vowels that make a syllable heavy with no consonant after them. */
  readonly longVowels: readonly string[];
  /** Vowels with an "r" in them. A root that ends in one takes suffixes as if it ended in a consonant. */
  readonly rhoticVowels: readonly string[];
  /** The weak "er" of *letter*: one vowel, or a vowel and an "r". */
  readonly weakEr: readonly [vowel: string, ...coda: string[]];
  /** The stressed "er" of *prefer*. */
  readonly stressedEr: readonly [vowel: string, ...coda: string[]];
  /** The vowel of *lot*, which "oh" shortens to before -ity. */
  readonly lotVowel: string;
  readonly cureVowel: string;

  /** Consonants and "y" that start a syllable, as in *cute*. */
  readonly yOnsets: readonly (readonly string[])[];
  /** Vowels that never stand before some final consonants in a root, besides the shared rules. */
  readonly bannedRimes: NonNullable<CodaConstraints["bannedNucleusCodaCombinations"]>;
  /** Where two syllables join, pairs of sounds that this variety has and the shared rules ban. */
  readonly allowedJoins?: readonly (readonly [coda: string, onset: string])[];
  /** Syllable endings that this variety has besides the shared ones. */
  readonly ownCodas?: readonly (readonly string[])[];
  readonly medialOnsetDrops: readonly MedialOnsetDrop[];
  readonly vowelReduction: readonly VowelReductionRule[];
  /** Sounds that a word is spelled with but speakers drop unless a vowel follows, as the British do "r". */
  readonly prevocalicOnly?: readonly string[];

  /** Whether -ary and -ory keep a full vowel after a weak syllable: *military* MIL-i-tair-ee. */
  readonly fullAryOry: boolean;
  readonly izeSpelling: "ize" | "ise";
  /** Spelling rules at a suffix join that only this variety has. They apply after the shared ones. */
  readonly suffixSpelling?: readonly SpellingRule[];
  readonly initialSpellings: readonly InitialSpelling[];
  readonly fallbackSpellings?: Readonly<Record<string, string>>;

  readonly lexicon: EnglishLexicon;
  readonly fittedRoots: FittedEngineTables;
  readonly fittedSpellings: FittedSpellings;
  readonly fittedStress: FittedStressTable;
  readonly fittedSuffixes: FittedSuffixes;
  /** Dictionary words with one suffix on another, which the lexicon's own counts leave out. */
  readonly stackedSuffixes?: StackedSuffixes;
}

export interface StackedSuffixes {
  /** By the first suffix, then the second. */
  readonly pairs: Readonly<Record<string, Readonly<Record<string, number>>>>;
  /** By the root's syllable count. */
  readonly rootSyllables: Readonly<Record<string, number>>;
  /** `fittedSuffixes.balance`, fitted with second suffixes on. */
  readonly balance: Readonly<Record<string, number>>;
}

const SOFT_G_FAILS_BEFORE = [..."abcdfghjklmnopqrstuvwxz"];

const misreadings = (cureVowel: string): readonly Misreading[] => [
  { sound: "k", forms: { endingIn: "c" }, before: ["e", "i", "y"] },
  { sound: "s", forms: ["sc", "c"], before: ["a", "o", "u"] },
  { sound: "dʒ", forms: ["gg", "g"], before: SOFT_G_FAILS_BEFORE },
  { sound: "ʒ", forms: ["g"], before: SOFT_G_FAILS_BEFORE },
  { sound: "k", forms: ["ch"], before: ["e", "i", "y"], atRootEnd: true },
  // Dictionary roots start with x for the z sound only before e and y: xenon, xylophone.
  { sound: "z", forms: ["x"], before: [..."abcdfghijklmnopqrstuvwxz"] },
  // An x spells "k" only before "s" or "sh" (exceed, anxious), "g" before "z" (exhibit) and "ksh" before "oo" (sexual).
  { sound: "k", forms: ["x"], before: ["s"], exceptBeforeSounds: ["s", "ʃ"] },
  { sound: "g", forms: ["x"], exceptBeforeSounds: ["z", "ʒ"] },
  { sound: "k ʃ", forms: ["x"], exceptBeforeSounds: ["u"] },
  // A u reads as "w" before another vowel letter (quick, suave), but uu reads as one vowel (vacuum).
  { sound: "w", forms: ["qu", "u"], before: ["u"] },
  { sound: "j", forms: ["u"], before: ["u"] },
  // A y opens you, your and year. After a consonant English writes u or i: cute, accurate, junior.
  { sound: "j", forms: ["y"], afterConsonantBefore: ["u", "ʊ", cureVowel] },
  // "KYOO" is cu in cute and accurate. Only a final queue writes it with qu.
  { sound: "k", forms: ["que", "qu"], beforeSounds: ["j"] },
  { sound: "k", forms: ["qu"], before: ["u"] },
  // "YOO" before a last consonant takes a silent e: cute, volume. No fitted root leaves it off but before r.
  { sound: "j u", forms: ["u"], beforeLast: [..."bcdfghjklmnpqstvwxz"] },
];

export function englishVariety(variety: EnglishVariety): EnglishConfig {
  return {
    id: variety.id,
    name: variety.name,
    phonology: englishPhonology(variety),
    root: englishRoot(variety),
    // Weighted to give finished words the syllable counts of ordinary English words.
    rootLengths: variety.lexicon.rootLengths,
    pronunciation: {
      prevocalicOnly: variety.prevocalicOnly,
      stressedRootOpening: { letter: "e", following: "k", source: "ɪ", target: "ɛ" },
      aspiration: { afterS: 5, wordInitial: 95, stressed: 90, postStressed: 50, otherwise: 30 },
      vowelReduction: { rules: variety.vowelReduction, positionalModifiers: { wordInitial: 0.7, wordMedial: 1, wordFinal: 0.65 } },
    },
    spelling: {
      writer: "fitted-pair-trigram",
      fittedSpellings: variety.fittedSpellings,
      fallbackSpellings: variety.fallbackSpellings,
      oneLetterWords: { "eɪ": { letter: "a", share: 1 / 2 }, "aɪ": { letter: "i", share: 1 / 3 } },
      wordStartOnly: [{ letters: "x", sound: "z" }],
      initialSpellings: variety.initialSpellings,
      misreadings: misreadings(variety.cureVowel),
    },
    morphology: englishMorphology(variety),
  };
}
