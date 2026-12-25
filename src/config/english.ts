import { expandAffixes, type AffixFamily, type FamilyAffix, type FamilySpellingRule } from "./affix-families.js";
import pairBigrams from "./data/american/fitted-pair-bigram-v2.json" with { type: "json" };
import pairJoins from "./data/american/fitted-pair-join-v1.json" with { type: "json" };
import pairTrigrams from "./data/american/fitted-pair-trigram-v2.json" with { type: "json" };
import englishSuffixCounts from "./data/american/fitted-suffixes-v1.json" with { type: "json" };
import { lexiconReference } from "./lexicon-reference.js";
import {
  ENGLISH_MAX_CODA_LENGTH,
  ENGLISH_MAX_ONSET_LENGTH,
  englishBannedWordFinalCodas,
  englishClusterConstraint,
  englishClusterLimits,
  englishCodaConstraints,
  englishFittedRoots,
  englishGenerationWeights,
  englishHiatusPolicy,
  englishInvalidClusters,
  englishMedialCodaDrops,
  englishMedialOnsetAlternations,
  englishMedialOnsetDrops,
  englishRootRepetition,
  englishSonorityConstraints,
  englishSonorityHierarchy,
  englishStress,
  englishUnstressedRootNuclei,
} from "./english-roots.js";
import {
  PHONEME_LENGTH_WEIGHTS_LEXICON,
  PHONEME_TO_SYLLABLE_WEIGHTS_LEXICON,
} from "./weights.js";
import type { FittedSpellings } from "../core/writers/fitted-tables.js";
import { FULL_SHORT_NUCLEI, phonemes, phonemeMaps } from "../elements/phonemes.js";
import {
  DEFAULT_ROOT_REPAIRS,
  defaultFallbackBridgeOnsets,
  type Affix,
  type AllomorphVariant,
  type BoundarySyllableCondition,
  type BoundaryTransform,
  type LanguageConfig,
  type MorphophonemicRule,
  type OpenFinalNucleusReplacement,
  type SyllableWeight,
} from "./language.js";

const ONE_LETTER_WORDS = [
  { phoneme: "eɪ", letter: "a", share: 1 / 2 },
  { phoneme: "aɪ", letter: "i", share: 1 / 3 },
];
const SHORT_VOWELS_BEFORE_K = ["ɪ", "ɛ", "æ", "ʌ", "ɑ", "ɔ", "ʊ", "ə"];

// ---------------------------------------------------------------------------
// Shared boundary transforms
// ---------------------------------------------------------------------------

const Y_TO_I: BoundaryTransform = { name: "y-to-i", match: /([^aeiou])y$/i, replace: "$1i" };
const Y_TO_I_ES: BoundaryTransform = { ...Y_TO_I, affixWritten: "es" };
const DROP_FINAL_E: BoundaryTransform = { name: "drop-silent-e", match: /e$/i, replace: "", finalE: ["silent"] };
const DROP_SOFTENING_E: BoundaryTransform = { ...DROP_FINAL_E, finalE: ["softening"], affixMatch: /^[eiy]/i };
const MERGE_VOWEL_E: BoundaryTransform = { name: "merge-vowel-e", match: /e$/i, replace: "", finalE: ["vowel"], affixMatch: /^e/i };
const RHOTIC_RE_TO_ER: BoundaryTransform = { name: "rhotic-re-to-er", match: /re$/i, replace: "er", finalE: ["rhotic"] };
const DROP_SILENT_E: BoundaryTransform = {
  name: "drop-silent-e",
  match: /([b-df-hj-np-tv-z])e$/i,
  replace: "$1",
  boundarySyllable: [{ coda: {} }],
  affixMatch: /^[aeiou]/i,
};
const STRESSED_SHORT: readonly BoundarySyllableCondition[] = [
  { stress: ["primary"], nucleus: { sounds: [...FULL_SHORT_NUCLEI, "ɚ"] } },
  { stress: ["secondary"], nucleus: { sounds: FULL_SHORT_NUCLEI } },
];
/** A root ending in one vowel letter and then `last`. The u of "qu" is not a vowel letter: quitting. */
const oneVowelThen = (last: string) => new RegExp(`(^|[^aeiou]|qu)([aeiou])(${last})$`, "i");
const DOUBLE_CONSONANT: BoundaryTransform = {
  name: "double-consonant",
  match: oneVowelThen("[bdfglmnprtz]"),
  replace: "$1$2$3$3",
  blockedBy: ["drop-silent-e"],
  boundarySyllable: STRESSED_SHORT,
};
/** Rebuttal and glottal, but medal and petal. Before r the letter stays single: choral. */
const DOUBLE_BEFORE_AL: BoundaryTransform = {
  ...DOUBLE_CONSONANT,
  name: "double-before-al",
  match: oneVowelThen("(?<!e)[dt]|[bfglmnp]"),
};
const DOUBLE_VOICELESS_S: BoundaryTransform = {
  ...DOUBLE_CONSONANT,
  name: "double-voiceless-s",
  match: oneVowelThen("s"),
  boundarySyllable: STRESSED_SHORT.map((condition) => ({ ...condition, coda: { sounds: ["s"] } })),
};
const VOICED_S_TO_ZZ: BoundaryTransform = {
  ...DOUBLE_VOICELESS_S,
  name: "voiced-s-to-zz",
  replace: "$1$2zz",
  boundarySyllable: STRESSED_SHORT.map((condition) => ({ ...condition, coda: { sounds: ["z"] } })),
};
const HARD_C_TO_CK: BoundaryTransform = {
  ...DOUBLE_CONSONANT,
  name: "hard-c-to-ck",
  match: oneVowelThen("c"),
  replace: "$&k",
  boundarySyllable: STRESSED_SHORT.map((condition) => ({ ...condition, coda: { sounds: ["k"] } })),
};
const WEAK_IC: readonly BoundarySyllableCondition[] = [
  { stress: ["unstressed"], nucleus: { sounds: ["ɪ"] }, coda: { sounds: ["k"] } },
];
const UNSTRESSED_IC_TO_ICK: BoundaryTransform = {
  ...HARD_C_TO_CK,
  name: "unstressed-ic-to-ick",
  match: /[^aeiou]ic$/i,
  boundarySyllable: WEAK_IC,
};
const HARD_C_TO_CK_BEFORE_SOFT: BoundaryTransform = {
  name: "hard-c-to-ck-before-soft",
  match: oneVowelThen("c"),
  replace: "$&k",
  blockedBy: ["drop-silent-e", "merge-vowel-e"],
  affixMatch: /^[eiy]/i,
  boundarySyllable: [{ nucleus: { sounds: SHORT_VOWELS_BEFORE_K }, coda: { sounds: ["k"] } }],
};
const HARD_C_TO_K_BEFORE_SOFT: BoundaryTransform = {
  ...HARD_C_TO_CK_BEFORE_SOFT,
  name: "hard-c-to-k-before-soft",
  match: /c$/i,
  replace: "k",
  boundarySyllable: [{ coda: { sounds: ["k"] } }],
};

const STRESSED_OPEN_A_REPLACEMENTS: OpenFinalNucleusReplacement = {
  sources: ["ɑ"],
  stress: ["primary", "secondary"],
  replacements: [["i:", 35], ["eɪ", 25], ["u", 20], ["ɔ", 10], ["ɚ", 10]],
};
const OPEN_FINAL_BEFORE_ED: readonly OpenFinalNucleusReplacement[] = [
  { sources: ["ə", "ɑ"], stress: ["unstressed"], replacements: [["i:", 63], ["ɚ", 37]] },
  STRESSED_OPEN_A_REPLACEMENTS,
];
const OPEN_FINAL_BEFORE_ER_EST: readonly OpenFinalNucleusReplacement[] = [
  { sources: ["ə", "ɑ"], stress: ["unstressed"], replacements: [["i:", 85], ["ɚ", 15]] },
  STRESSED_OPEN_A_REPLACEMENTS,
];
const OPEN_FINAL_BEFORE_ING: readonly OpenFinalNucleusReplacement[] = [
  { sources: ["ə", "ɑ"], stress: ["unstressed"], replacements: [["ɚ", 70], ["i:", 30]] },
  STRESSED_OPEN_A_REPLACEMENTS,
];
const OPEN_FINAL_BEFORE_ABLE: readonly OpenFinalNucleusReplacement[] = [
  { sources: ["ə", "ɑ"], stress: ["unstressed"], replacements: [["ɚ", 58], ["i:", 42]] },
  STRESSED_OPEN_A_REPLACEMENTS,
];

const REDUCED_RHOTIC_ARY_ORY: AllomorphVariant = {
  boundarySyllable: { stress: ["primary", "secondary"] },
  phonemes: ["ɚ", "i:"],
  syllables: [
    { onset: [], nucleus: ["ɚ"], coda: [] },
    { onset: [], nucleus: ["i:"], coda: [] },
  ],
  syllableCount: 2,
};

const LATINATE_VOWEL_HOST: readonly BoundarySyllableCondition[] = [{ coda: {} }, { nucleus: { sounds: ["ɚ"] } }];

const ENGLISH_WEIGHT: SyllableWeight = { longVowels: ["i:", "u", "eɪ", "aɪ", "əʊ", "aʊ", "ɔɪ"], rhoticVowels: ["ɚ"] };

const STARTS_WITH_VOWEL = /^[aeiou]/;

function collapseDoubleBefore(letter: string) {
  return {
    rule: { name: "collapse-triple-letter", match: new RegExp(`${letter}${letter}$`, "i"), replace: letter },
    affixes: new RegExp(`^${letter}`),
  };
}

/** A consonant and "le" for a final "uhl" sound: fable, gentle. */
const FINAL_LE = {
  match: /([^aeiouyl])le$/i,
  boundarySyllable: [{ nucleus: { sounds: ["ə"] }, coda: { sounds: ["l"] } }],
};

/** Spelling rules where a suffix joins, in the order they apply. */
const SUFFIX_SPELLING = {
  // Dropping the e would strand the l: fable, fabulous.
  "le-to-ul": { rule: { ...FINAL_LE, name: "le-to-ul", replace: "$1ul" }, affixes: /^(?:al|ous)$/ },
  "drop-le": { rule: { ...FINAL_LE, name: "drop-le", replace: "$1" }, affixes: /^ly$/ },
  // Basic, basically. English makes one exception: publicly.
  "ic-to-ical": { rule: { name: "ic-to-ical", match: /ic$/i, replace: "ical", boundarySyllable: WEAK_IC }, affixes: /^ly$/ },
  "drop-final-e": { rule: DROP_FINAL_E, affixes: STARTS_WITH_VOWEL },
  "drop-softening-e": { rule: DROP_SOFTENING_E, affixes: STARTS_WITH_VOWEL },
  "merge-vowel-e": { rule: MERGE_VOWEL_E, affixes: STARTS_WITH_VOWEL },
  "rhotic-re-to-er": { rule: RHOTIC_RE_TO_ER, affixes: STARTS_WITH_VOWEL },
  "k-before-tion": {
    rule: { name: "k-before-tion", match: /(?:ck|ch|qu|kh|k)$/i, replace: "c", boundarySyllable: [{ coda: { sounds: ["k"] } }] },
  },
  "pp-before-tion": { rule: { name: "pp-before-tion", match: /pp$/i, replace: "p" } },
  // A stressed "eye" keeps its y before a consonant: shyness, but shied.
  "keep-y": {
    rule: { name: "keep-y", match: /y$/i, replace: "y", boundarySyllable: [{ stress: ["primary", "secondary"], nucleus: { sounds: ["aɪ"] } }] },
    affixes: /^[^aeiou]/,
  },
  // English keeps the y before i: carrying, but carried.
  "y-to-i": { rule: { ...Y_TO_I, blockedBy: ["keep-y"] }, affixes: /^[^i]/ },
  "y-to-i-es": { rule: Y_TO_I_ES },
  "drop-e-after-consonant": { rule: DROP_SILENT_E },
  "double-consonant": { rule: DOUBLE_CONSONANT, affixes: STARTS_WITH_VOWEL },
  "double-before-al": { rule: DOUBLE_BEFORE_AL, affixes: /^al$/ },
  "double-voiceless-s": { rule: DOUBLE_VOICELESS_S, affixes: STARTS_WITH_VOWEL },
  "voiced-s-to-zz": { rule: VOICED_S_TO_ZZ, affixes: STARTS_WITH_VOWEL },
  "hard-c-to-ck": { rule: HARD_C_TO_CK, affixes: STARTS_WITH_VOWEL },
  "unstressed-ic-to-ick": { rule: UNSTRESSED_IC_TO_ICK, affixes: STARTS_WITH_VOWEL },
  "hard-c-to-ck-before-soft": { rule: HARD_C_TO_CK_BEFORE_SOFT, affixes: STARTS_WITH_VOWEL },
  "hard-c-to-k-before-soft": { rule: HARD_C_TO_K_BEFORE_SOFT, affixes: STARTS_WITH_VOWEL },
  "collapse-ff": collapseDoubleBefore("f"),
  "collapse-ll": collapseDoubleBefore("l"),
  "collapse-mm": collapseDoubleBefore("m"),
  "collapse-nn": collapseDoubleBefore("n"),
  "collapse-ss": collapseDoubleBefore("s"),
  "single-before-sion": { rule: { name: "single-before-sion", match: /([nl])\1$/i, replace: "$1" } },
} satisfies Record<string, FamilySpellingRule>;

type SuffixSpelling = keyof typeof SUFFIX_SPELLING;

const FINAL_E = ["drop-final-e", "drop-softening-e", "merge-vowel-e", "rhotic-re-to-er"] as const;
const HARD_C_BEFORE_SOFT = ["hard-c-to-ck-before-soft", "hard-c-to-k-before-soft"] as const;
const DROP_E_BEFORE_I = ["drop-final-e", "drop-softening-e", ...HARD_C_BEFORE_SOFT] as const;

/** Keeps the root's c in writing: opaque, opacity. */
const SOFTEN_K: MorphophonemicRule = {
  name: "ity-velar-softening",
  priority: 10,
  phonologicalCondition: { position: "preceding", voiced: false, manner: ["stop"], place: ["velar"] },
  replaceSound: "s",
  writtenMatch: /(?:c?ke?|[ck]h|que?|c)$/i,
  writtenReplace: "c",
};

/** Shorten a root's last vowel, and write it with one letter: vain, vanity. */
function shortenVowel(name: string, long: string, spellings: string, short: string, letter: string): MorphophonemicRule {
  return {
    name,
    target: "nucleus",
    priority: 20,
    phonologicalCondition: { position: "preceding", sounds: [long] },
    boundarySyllable: [{ coda: {} }],
    replaceSound: short,
    writtenMatch: new RegExp(`(?:${spellings})(?=[^aeiouy]+(?:u?e)?$)`, "i"),
    writtenReplace: letter,
  };
}

const SUFFIX_SOUNDS = {
  "soften-k": SOFTEN_K,
  /** Before most suffixes only a weak -ic softens: criticize, but monarchist. */
  "soften-weak-ic": { ...SOFTEN_K, name: "ic-velar-softening", boundarySyllable: WEAK_IC },
  "shorten-igh": shortenVowel("ity-diphthong-flattening", "aɪ", "igh|ig(?=n)|ie|ei|i", "ɪ", "i"),
  "shorten-ay": shortenVowel("ity-shorten-ay", "eɪ", "[ae]igh|eig(?=n)|ai|ay|ei|a", "æ", "a"),
  "shorten-ee": shortenVowel("ity-shorten-ee", "i:", "ee|ea|ie|ei|ey|e|i|y", "ɛ", "e"),
  "shorten-oh": shortenVowel("ity-shorten-oh", "əʊ", "ough|eau|oa|ow|oe|ou|oh|au|o", "ɑ", "o"),
} satisfies Record<string, MorphophonemicRule>;

const SUFFIX_FAMILIES = {
  /** Endings that join any root and leave its stress alone: walking, happiness. */
  native: {
    stressEffect: "none",
    spelling: [
      "drop-le", "ic-to-ical", ...FINAL_E, "keep-y", "y-to-i",
      "double-consonant", "double-voiceless-s", "voiced-s-to-zz", "hard-c-to-ck", "unstressed-ic-to-ick",
      ...HARD_C_BEFORE_SOFT,
      "collapse-ff", "collapse-ll", "collapse-mm", "collapse-nn", "collapse-ss",
    ],
  },
  /** Endings from Latin and French that need a final consonant or "er": parental, publicity. */
  latin: {
    stressEffect: "attract-preceding",
    hostCondition: LATINATE_VOWEL_HOST,
    spelling: ["le-to-ul", ...FINAL_E, "y-to-i", ...HARD_C_BEFORE_SOFT],
  },
} satisfies Record<string, AffixFamily<SuffixSpelling>>;

type EnglishSuffix = FamilyAffix<keyof typeof SUFFIX_FAMILIES, SuffixSpelling, keyof typeof SUFFIX_SOUNDS>;

const lexiconTemplates = Object.values(lexiconReference.templates).reduce(
  (total, counts) => ({
    bare: total.bare + counts.bare,
    suffixed: total.suffixed + counts.suffixed,
    prefixed: total.prefixed + counts.prefixed,
    both: total.both + counts.both,
  }),
  { bare: 0, suffixed: 0, prefixed: 0, both: 0 },
);

const measuredAffixFrequencies: Readonly<Record<string, number>> = lexiconReference.affixFrequencies;
const measuredAffixes = new Set(Object.keys(measuredAffixFrequencies));

function nominalizations(tion: EnglishSuffix): EnglishSuffix[] {
  const linkedWeight = tion.frequency / 10;
  function linked(written: string, vowel: string, count: number): EnglishSuffix {
    return {
      type: "suffix", family: "latin", written, hostGroup: "nominalization",
      frequency: linkedWeight * count / (731 + 61 + 31),
      phonemes: [vowel, ...tion.phonemes],
      syllables: [{ onset: [], nucleus: [vowel], coda: [] }, ...tion.syllables!],
      syllableCount: 2, stressEffect: "primary-no-clash",
      ...(written === "ition" ? { spelling: DROP_E_BEFORE_I } : {}),
    };
  }
  return [
    { ...tion, frequency: tion.frequency - linkedWeight },
    linked("ation", "eɪ", 731), linked("ition", "ɪ", 61), linked("ution", "u", 31),
  ];
}

function withLexiconFrequencies<T extends Pick<Affix, "type" | "written">>(affixes: T[]): (T & Pick<Affix, "frequency">)[] {
  return affixes.map((affix) => {
    if (!Object.hasOwn(measuredAffixFrequencies, affix.written)) {
      throw new Error(`Missing measured lexicon frequency for ${affix.type} "${affix.written}"`);
    }
    measuredAffixes.delete(affix.written);
    return { ...affix, frequency: measuredAffixFrequencies[affix.written] };
  });
}

function englishSuffixes(suffixes: Omit<EnglishSuffix, "frequency">[]): Affix[] {
  return expandAffixes(
    { spelling: SUFFIX_SPELLING, sounds: SUFFIX_SOUNDS, families: SUFFIX_FAMILIES },
    withLexiconFrequencies(suffixes).flatMap((suffix) => suffix.written === "tion" ? nominalizations(suffix) : [suffix]),
  );
}

const gReadsHardBefore = [..."abcdfghjklmnopqrstuvwxz"];
/** Dictionary roots start with x for the z sound only before e and y (xenon, xylophone). */
const xReadsKsBefore = [..."abcdfghijklmnopqrstuvwxz"];

/**
 * English language configuration consumed by {@link createGenerator}.
 */
export const englishConfig: LanguageConfig = {
  id: "en",
  name: "English",
  rootEngine: "joint-rime-onset",
  fittedRoots: englishFittedRoots,
  writer: "fitted-pair-trigram",
  fittedSpellings: { bigrams: pairBigrams, trigrams: pairTrigrams, joins: pairJoins } as FittedSpellings,
  rootRepairs: DEFAULT_ROOT_REPAIRS,

  phonemes,
  phonemeMaps,

  invalidClusters: englishInvalidClusters,
  sonorityHierarchy: englishSonorityHierarchy,

  syllableStructure: {
    maxOnsetLength: ENGLISH_MAX_ONSET_LENGTH,
    maxCodaLength: ENGLISH_MAX_CODA_LENGTH,
    maxNucleusLength: 1,
  },

  generationWeights: englishGenerationWeights,
  hiatusPolicy: englishHiatusPolicy,
  rootRepetition: englishRootRepetition,
  medialCodaDrops: englishMedialCodaDrops,
  medialOnsetDrops: englishMedialOnsetDrops,
  medialOnsetAlternations: englishMedialOnsetAlternations,
  unstressedRootNuclei: englishUnstressedRootNuclei,

  phonemeLengthWeights: PHONEME_LENGTH_WEIGHTS_LEXICON,
  phonemeToSyllableWeights: PHONEME_TO_SYLLABLE_WEIGHTS_LEXICON,

  pronunciation: {
    stressedRootOpening: { letter: "e", following: "k", source: "ɪ", target: "ɛ" },
    stress: englishStress,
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
      rules: [
        { source: "ʌ", target: "ə", probability: 85, finalProbability: 95 },
        { source: "ɛ", target: "ɪ", probability: 70, finalProbability: 50 },
        { source: "ɑ", target: "ə", probability: 0, finalProbability: 35 },
        { source: "ɔ", target: "ə", probability: 0, finalProbability: 25 },
        { source: "æ", target: "ə", probability: 40, finalProbability: 30 },
        { source: "ɜ", target: "ə", probability: 75 },
        {
          source: "ɪ",
          target: "ə",
          probability: 45,
          codaModifiers: [{ sounds: ["ŋ", "k", "g", "ʃ", "tʃ", "dʒ", "v"], multiplier: 0 }],
        },
      ],
      reduceSecondaryStress: false,
      positionalModifiers: { wordInitial: 0.70, wordMedial: 1.0, wordFinal: 0.65 },
    },
  },

  clusterConstraint: englishClusterConstraint,
  checkedVowels: ["ɪ", "ɛ", "æ", "ʌ", "ʊ"],
  codaConstraints: englishCodaConstraints,
  clusterLimits: englishClusterLimits,

  writtenFormConstraints: {
    oneLetterWords: ONE_LETTER_WORDS,
    wordStartOnly: [{ letters: "x", sound: "z" }],
    // Shares are counts among the 20,848 fitted roots that spell the first sound on its own (#619).
    initialSpellings: [
      { letters: "gn", sound: "n", mostShare: { longer: 3 / 444 } },
      { letters: "kh", sound: "k", avoid: ["ch"], mostShare: { oneSyllable: 1 / 290, longer: 2 / 1719 } },
      { letters: "pf", sound: "f" },
      { letters: "ph", sound: "f", mostShare: { oneSyllable: 7 / 222 } },
    ],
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
      { name: "y-after-consonant", phoneme: "j", forms: ["y"], hardBefore: [], hardAfterConsonantBefore: ["u", "ʊ", "ɚ"] },
      // "KYOO" is cu in cute and accurate. Only a final queue writes it with qu.
      { name: "k-before-y-sound", phoneme: "k", forms: ["que", "qu"], hardBefore: [], hardBeforeSounds: ["j"] },
      { name: "k-before-u", phoneme: "k", forms: ["qu"], hardBefore: ["u"] },
      // "YOO" before a last consonant takes a silent e: cute, volume. No fitted root leaves it off but before r.
      { name: "yoo-before-last", phoneme: "j u", forms: ["u"], hardBefore: [], hardBeforeLast: [..."bcdfghjklmnpqstvwxz"] },
    ],
  },
  fallbackSpellings: { "ɜ": "e" },

  sonorityConstraints: englishSonorityConstraints,

  morphology: {
    enabled: true,
    // Choose each suffix by the root's length and ending, from dictionary
    // counts (docs/fitted-suffixes.md). Root lengths in lexicon-reference.ts are
    // solved with this choice on, so solve them again when it changes.
    fittedSuffixes: englishSuffixCounts,
    boundaryPolicy: {
      enablePrefixRootFallback: false,
      enableRootSuffixFallback: false,
      fallbackBridgeOnsets: defaultFallbackBridgeOnsets(),
    },
    morphophonemicPolicy: { preserveClusterLegality: true },
    prefixes: withLexiconFrequencies([
      { type: "prefix", written: "un", phonemes: ["ʌ", "n"], syllables: [{ onset: [], nucleus: ["ʌ"], coda: ["n"] }], syllableCount: 1, stressEffect: "secondary" },
      { type: "prefix", written: "re", phonemes: ["r", "ɪ"], syllables: [{ onset: ["r"], nucleus: ["ɪ"], coda: [] }], syllableCount: 1, stressEffect: "secondary" },
      { type: "prefix", written: "dis", phonemes: ["d", "ɪ", "s"], syllables: [{ onset: ["d"], nucleus: ["ɪ"], coda: ["s"] }], syllableCount: 1, stressEffect: "secondary" },
      { type: "prefix", written: "pre", phonemes: ["p", "r", "i:"], syllables: [{ onset: ["p", "r"], nucleus: ["i:"], coda: [] }], syllableCount: 1, stressEffect: "secondary" },
      { type: "prefix", written: "over", phonemes: ["əʊ", "v", "ɚ"], syllables: [{ onset: [], nucleus: ["əʊ"], coda: [] }, { onset: ["v"], nucleus: ["ɚ"], coda: [] }], syllableCount: 2, stressEffect: "primary" },
      { type: "prefix", written: "out", phonemes: ["aʊ", "t"], syllables: [{ onset: [], nucleus: ["aʊ"], coda: ["t"] }], syllableCount: 1, stressEffect: "primary" },
      { type: "prefix", written: "mis", phonemes: ["m", "ɪ", "s"], syllables: [{ onset: ["m"], nucleus: ["ɪ"], coda: ["s"] }], syllableCount: 1, stressEffect: "secondary" },
      { type: "prefix", written: "in", phonemes: ["ɪ", "n"], syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["n"] }], syllableCount: 1, stressEffect: "secondary", allomorphs: [{ phonologicalCondition: { position: "following", place: ["bilabial"] }, phonemes: ["ɪ", "m"], syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["m"] }], syllableCount: 1, written: "im" }] },
    ]),
    suffixes: englishSuffixes([
      { type: "suffix", family: "native", written: "ing", phonemes: ["ɪ", "ŋ"], syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["ŋ"] }], syllableCount: 1, openFinalNucleusReplacements: OPEN_FINAL_BEFORE_ING },
      {
        type: "suffix", family: "latin", written: "tion", phonemes: ["ʃ", "ə", "n"], syllables: [{ onset: ["ʃ"], nucleus: ["ə"], coda: ["n"] }], syllableCount: 1,
        hostGroup: "nominalization", hostCondition: [{ coda: { sounds: ["k", "p"] } }],
        spelling: ["drop-final-e", "k-before-tion", "pp-before-tion"],
      },
      {
        type: "suffix", family: "latin", written: "sion", phonemes: ["ʃ", "ə", "n"], syllables: [{ onset: ["ʃ"], nucleus: ["ə"], coda: ["n"] }], syllableCount: 1,
        hostGroup: "nominalization", hostCondition: [{ coda: { sounds: ["n", "l"] } }],
        spelling: ["drop-final-e", "collapse-ss", "single-before-sion"],
      },
      { type: "suffix", family: "native", written: "ly", phonemes: ["l", "i:"], syllables: [{ onset: ["l"], nucleus: ["i:"], coda: [] }], syllableCount: 1 },
      {
        type: "suffix", family: "native", written: "ed", phonemes: ["d"], syllables: [], syllableCount: 0,
        openFinalNucleusReplacements: OPEN_FINAL_BEFORE_ED,
        allomorphs: [
          { phonologicalCondition: { position: "preceding", voiced: false }, phonemes: ["t"], syllables: [], syllableCount: 0 },
          { phonologicalCondition: { position: "preceding", voiced: true }, phonemes: ["d"], syllables: [], syllableCount: 0 },
          { phonologicalCondition: { position: "preceding", manner: ["stop"], place: ["alveolar"] }, phonemes: ["ɪ", "d"], syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["d"] }], syllableCount: 1, written: "ed" },
        ],
      },
      { type: "suffix", family: "native", written: "ness", phonemes: ["n", "ə", "s"], syllables: [{ onset: ["n"], nucleus: ["ə"], coda: ["s"] }], syllableCount: 1 },
      { type: "suffix", family: "native", written: "er", phonemes: ["ɚ"], syllables: [{ onset: [], nucleus: ["ɚ"], coda: [] }], syllableCount: 1, openFinalNucleusReplacements: OPEN_FINAL_BEFORE_ER_EST },
      { type: "suffix", family: "native", written: "est", phonemes: ["ɪ", "s", "t"], syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["s", "t"] }], syllableCount: 1, openFinalNucleusReplacements: OPEN_FINAL_BEFORE_ER_EST },
      { type: "suffix", family: "native", written: "ment", phonemes: ["m", "ə", "n", "t"], syllables: [{ onset: ["m"], nucleus: ["ə"], coda: ["n", "t"] }], syllableCount: 1 },
      { type: "suffix", family: "native", written: "able", phonemes: ["ə", "b", "ə", "l"], syllables: [{ onset: [], nucleus: ["ə"], coda: [] }, { onset: ["b"], nucleus: ["ə"], coda: ["l"] }], syllableCount: 2, withoutSpelling: ["unstressed-ic-to-ick", ...HARD_C_BEFORE_SOFT], openFinalNucleusReplacements: OPEN_FINAL_BEFORE_ABLE },
      { type: "suffix", family: "native", written: "ful", phonemes: ["f", "ə", "l"], syllables: [{ onset: ["f"], nucleus: ["ə"], coda: ["l"] }], syllableCount: 1 },
      { type: "suffix", family: "native", written: "less", phonemes: ["l", "ə", "s"], syllables: [{ onset: ["l"], nucleus: ["ə"], coda: ["s"] }], syllableCount: 1 },
      { type: "suffix", family: "latin", written: "ous", phonemes: ["ə", "s"], syllables: [{ onset: [], nucleus: ["ə"], coda: ["s"] }], syllableCount: 1, skipLightSyllable: ENGLISH_WEIGHT },
      { type: "suffix", family: "latin", written: "ive", phonemes: ["ɪ", "v"], syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["v"] }], syllableCount: 1 },
      { type: "suffix", family: "latin", written: "al", spelling: ["le-to-ul", ...FINAL_E, "y-to-i", ...HARD_C_BEFORE_SOFT, "double-before-al", "double-voiceless-s"], phonemes: ["ə", "l"], syllables: [{ onset: [], nucleus: ["ə"], coda: ["l"] }], syllableCount: 1, skipLightSyllable: ENGLISH_WEIGHT },
      {
        type: "suffix",
        family: "latin",
        written: "ity",
        phonemes: ["ɪ", "t", "i:"],
        syllables: [{ onset: [], nucleus: ["ɪ"], coda: [] }, { onset: ["t"], nucleus: ["i:"], coda: [] }],
        syllableCount: 2,
        sounds: ["soften-k", "shorten-igh", "shorten-ay", "shorten-ee", "shorten-oh"],
      },
      {
        type: "suffix", family: "native", written: "s", phonemes: ["z"], syllables: [], syllableCount: 0,
        spelling: ["y-to-i-es", "drop-e-after-consonant", "voiced-s-to-zz"],
        allomorphs: [
          { phonologicalCondition: { position: "preceding", voiced: false }, phonemes: ["s"], syllables: [], syllableCount: 0 },
          { phonologicalCondition: { position: "preceding", voiced: true }, phonemes: ["z"], syllables: [], syllableCount: 0 },
          { phonologicalCondition: { position: "preceding", manner: ["sibilant", "affricate"] }, phonemes: ["ɪ", "z"], syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["z"] }], syllableCount: 1, written: "es" },
        ],
      },
      { type: "suffix", family: "latin", written: "ist", phonemes: ["ɪ", "s", "t"], syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["s", "t"] }], syllableCount: 1, stressEffect: "none", spelling: DROP_E_BEFORE_I, sounds: ["soften-weak-ic"] },
      { type: "suffix", family: "latin", written: "ize", phonemes: ["aɪ", "z"], syllables: [{ onset: [], nucleus: ["aɪ"], coda: ["z"] }], syllableCount: 1, stressEffect: "none", sounds: ["soften-weak-ic"] },
      { type: "suffix", family: "latin", written: "ism", phonemes: ["ɪ", "z", "ə", "m"], syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["z"] }, { onset: [], nucleus: ["ə"], coda: ["m"] }], syllableCount: 2, stressEffect: "none", spelling: DROP_E_BEFORE_I, sounds: ["soften-weak-ic"] },
      { type: "suffix", family: "latin", written: "ary", phonemes: ["ɛ", "r", "i:"], syllables: [{ onset: [], nucleus: ["ɛ"], coda: ["r"], stress: "secondary" }, { onset: [], nucleus: ["i:"], coda: [] }], syllableCount: 2, stressEffect: "none", pullDistantStress: { beyond: 2, weight: ENGLISH_WEIGHT }, allomorphs: [REDUCED_RHOTIC_ARY_ORY] },
      { type: "suffix", family: "latin", written: "ory", phonemes: ["ɔ", "r", "i:"], syllables: [{ onset: [], nucleus: ["ɔ"], coda: ["r"], stress: "secondary" }, { onset: [], nucleus: ["i:"], coda: [] }], syllableCount: 2, stressEffect: "none", pullDistantStress: { beyond: 2, weight: ENGLISH_WEIGHT }, allomorphs: [REDUCED_RHOTIC_ARY_ORY] },
      // Spelled like -er: robbery, mockery.
      { type: "suffix", family: "native", hostCondition: LATINATE_VOWEL_HOST, written: "ery", phonemes: ["ɚ", "i:"], syllables: [{ onset: [], nucleus: ["ɚ"], coda: [] }, { onset: [], nucleus: ["i:"], coda: [] }], syllableCount: 2, openFinalNucleusReplacements: OPEN_FINAL_BEFORE_ER_EST },
      { type: "suffix", family: "latin", written: "ian", phonemes: ["i:", "ə", "n"], syllables: [{ onset: [], nucleus: ["i:"], coda: [] }, { onset: [], nucleus: ["ə"], coda: ["n"] }], syllableCount: 2, spelling: DROP_E_BEFORE_I },
      { type: "suffix", family: "latin", written: "ial", phonemes: ["i:", "ə", "l"], syllables: [{ onset: [], nucleus: ["i:"], coda: [] }, { onset: [], nucleus: ["ə"], coda: ["l"] }], syllableCount: 2, spelling: DROP_E_BEFORE_I },
    ]),
    templateWeights: {
      ...lexiconTemplates,
      byRootSyllables: lexiconReference.templates,
    },
  },

  bannedWordFinalCodas: englishBannedWordFinalCodas,
};

if (measuredAffixes.size > 0) {
  throw new Error(`Unknown measured lexicon affixes: ${[...measuredAffixes].join(", ")}`);
}
