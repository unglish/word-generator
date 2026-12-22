import { lexiconReference } from "./lexicon-reference.js";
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
  englishStress,
  englishUnstressedRootNuclei,
} from "./english-roots.js";
import {
  PHONEME_LENGTH_WEIGHTS_LEXICON,
  PHONEME_TO_SYLLABLE_WEIGHTS_LEXICON,
} from "./weights.js";
import { FULL_SHORT_NUCLEI, phonemes, phonemeMaps } from "../elements/phonemes.js";
import {
  DEFAULT_ROOT_REPAIRS,
  defaultFallbackBridgeOnsets,
  type Affix,
  type AllomorphVariant,
  type BoundarySyllableCondition,
  type BoundaryTransform,
  type LanguageConfig,
  type OpenFinalNucleusReplacement,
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
const FINAL_E: BoundaryTransform[] = [DROP_FINAL_E, DROP_SOFTENING_E, MERGE_VOWEL_E, RHOTIC_RE_TO_ER];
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
const DOUBLE_CONSONANT: BoundaryTransform = {
  name: "double-consonant",
  match: /([^aeiou])([aeiou])([bdfglmnprt])$/i,
  replace: "$1$2$3$3",
  blockedBy: ["drop-silent-e"],
  boundarySyllable: STRESSED_SHORT,
};
const DOUBLE_VOICELESS_S: BoundaryTransform = {
  ...DOUBLE_CONSONANT,
  name: "double-voiceless-s",
  match: /([^aeiou])([aeiou])(s)$/i,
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
  match: /([^aeiou][aeiou]c)$/i,
  replace: "$1k",
  boundarySyllable: STRESSED_SHORT.map((condition) => ({ ...condition, coda: { sounds: ["k"] } })),
};
const UNSTRESSED_IC_TO_ICK: BoundaryTransform = {
  ...HARD_C_TO_CK,
  name: "unstressed-ic-to-ick",
  match: /([^aeiou]ic)$/i,
  boundarySyllable: [{ stress: ["unstressed"], nucleus: { sounds: ["ɪ"] }, coda: { sounds: ["k"] } }],
};
const HARD_C_TO_CK_BEFORE_SOFT: BoundaryTransform = {
  name: "hard-c-to-ck-before-soft",
  match: /(^|[^aeiou])[aeiou]c$/i,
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
const HARD_C_BEFORE_SOFT: BoundaryTransform[] = [HARD_C_TO_CK_BEFORE_SOFT, HARD_C_TO_K_BEFORE_SOFT];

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

const BT_DOUBLE: BoundaryTransform[] = [DOUBLE_CONSONANT, DOUBLE_VOICELESS_S, VOICED_S_TO_ZZ, HARD_C_TO_CK];
const BT_E_DOUBLE: BoundaryTransform[] = [...FINAL_E, ...BT_DOUBLE, UNSTRESSED_IC_TO_ICK, ...HARD_C_BEFORE_SOFT];
const BT_E: BoundaryTransform[] = [...FINAL_E, ...HARD_C_BEFORE_SOFT];
const BT_Y_E: BoundaryTransform[] = [...FINAL_E, Y_TO_I, ...HARD_C_BEFORE_SOFT];
const BT_Y_E_DOUBLE: BoundaryTransform[] = [...FINAL_E, Y_TO_I, ...BT_DOUBLE, UNSTRESSED_IC_TO_ICK, ...HARD_C_BEFORE_SOFT];
const BT_ABLE: BoundaryTransform[] = [...FINAL_E, Y_TO_I, ...BT_DOUBLE];
const BT_SILENT_E: BoundaryTransform[] = [DROP_SILENT_E, ...HARD_C_BEFORE_SOFT];
const BT_S: BoundaryTransform[] = [Y_TO_I_ES, DROP_SILENT_E, VOICED_S_TO_ZZ];

function collapseDoubleBefore(letter: string): BoundaryTransform {
  return { name: "collapse-triple-letter", match: new RegExp(`${letter}${letter}$`, "i"), replace: letter };
}
const btYJoin = (suffixWritten: string): BoundaryTransform[] => [Y_TO_I, collapseDoubleBefore(suffixWritten[0])];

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

function nominalizations(tion: Affix): Affix[] {
  const linkedWeight = tion.frequency / 10;
  function linked(written: string, vowel: string, count: number): Affix {
    return {
      type: "suffix", written, hostGroup: "nominalization", hostCondition: LATINATE_VOWEL_HOST,
      frequency: linkedWeight * count / (731 + 61 + 31),
      phonemes: [vowel, ...tion.phonemes],
      syllables: [{ onset: [], nucleus: [vowel], coda: [] }, ...tion.syllables!],
      syllableCount: 2, stressEffect: "primary-no-clash",
      boundaryTransforms: written === "ition" ? BT_SILENT_E : BT_Y_E,
    };
  }
  return [
    { ...tion, frequency: tion.frequency - linkedWeight },
    linked("ation", "eɪ", 731), linked("ition", "ɪ", 61), linked("ution", "u", 31),
  ];
}

function withLexiconAffixFrequencies(affixes: Omit<Affix, "frequency">[]): Affix[] {
  return affixes.flatMap((affix) => {
    if (!Object.hasOwn(measuredAffixFrequencies, affix.written)) {
      throw new Error(`Missing measured lexicon frequency for ${affix.type} "${affix.written}"`);
    }
    measuredAffixes.delete(affix.written);
    const measured = { ...affix, frequency: measuredAffixFrequencies[affix.written] };
    return affix.written === "tion" ? nominalizations(measured) : [measured];
  });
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
  writer: "fitted-pair-trigram",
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
  forbidOpenCheckedFinal: true,
  codaConstraints: englishCodaConstraints,
  clusterLimits: englishClusterLimits,

  writtenFormConstraints: {
    oneLetterWords: ONE_LETTER_WORDS,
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
      // A u reads as "w" before another vowel letter (quick, suave), but uu reads as one vowel (vacuum).
      { name: "w-before-u", phoneme: "w", forms: ["qu", "u"], hardBefore: ["u"] },
    ],
  },
  fallbackSpellings: { "ɜ": "e" },

  sonorityConstraints: englishSonorityConstraints,

  morphology: {
    enabled: true,
    // Dictionary roots with these unstressed endings rarely or never take -ed
    // or -ing, so redirect them to -s. Stressed endings (resist) and
    // monosyllables (sing) have separate keys. Roots in -y are often verbs at
    // two syllables (carry) but rarely at three or more (family). Counts come
    // from evaluation/corpus/english-inflections-v1.json, where -y is one row.
    fittedInflections: {
      targets: ["ed", "ing"],
      alternative: "s",
      onlyContexts: [
        "rime U ɪ ŋ", "rime U ɪ k", "rime U ɪ v", "rime U ɪ s t", "rime U ɪ d", "rime U ə d",
        "rime U ə n t", "rime U ə m", "syllable U ʃ ə n", "rime 2 U i:", "rime 3+ U i:",
        "rime U ə",
      ],
      skipIfIncomplete: true,
      counts: {
        "rime U ɪ ŋ": [0, 34], // ceiling
        "rime U ɪ k": [1, 131], // music, panic
        "rime U ɪ v": [0, 34], // native
        "rime U ɪ s t": [0, 69], // artist
        "rime U ɪ d": [0, 4], // pyramid
        "rime U ə d": [0, 17], // orchid
        "rime U ə n t": [12, 174], // student, patent
        "rime U ə m": [9, 82], // album, blossom
        "syllable U ʃ ə n": [50, 467], // station, mention
        "rime 2 U i:": [77, 173], // party, carry
        "rime 3+ U i:": [17, 297], // family, remedy
        "rime U ə": [2, 116], // camera, sofa
      },
      oddsByFinal: {},
      // Zero where the dictionary has no -ed or -ing. The others undo the
      // smoothing, so each ending keeps the dictionary's own share.
      oddsByRime: {
        "rime U ɪ ŋ": 0, "rime U ɪ v": 0, "rime U ɪ s t": 0, "rime U ɪ d": 0, "rime U ə d": 0,
        "rime U ɪ k": 0.0721, "rime U ə n t": 0.494, "rime U ə m": 0.46,
        "rime 2 U i:": 0.924, "rime 3+ U i:": 0.568, "rime U ə": 0.1376,
      },
      oddsBySyllable: { "syllable U ʃ ə n": 0.801 },
    },
    boundaryPolicy: {
      enablePrefixRootFallback: false,
      enableRootSuffixFallback: false,
      fallbackBridgeOnsets: defaultFallbackBridgeOnsets(),
    },
    morphophonemicPolicy: { preserveClusterLegality: true },
    prefixes: withLexiconAffixFrequencies([
      { type: "prefix", written: "un", phonemes: ["ʌ", "n"], syllables: [{ onset: [], nucleus: ["ʌ"], coda: ["n"] }], syllableCount: 1, stressEffect: "secondary" },
      { type: "prefix", written: "re", phonemes: ["r", "ɪ"], syllables: [{ onset: ["r"], nucleus: ["ɪ"], coda: [] }], syllableCount: 1, stressEffect: "secondary" },
      { type: "prefix", written: "dis", phonemes: ["d", "ɪ", "s"], syllables: [{ onset: ["d"], nucleus: ["ɪ"], coda: ["s"] }], syllableCount: 1, stressEffect: "secondary" },
      { type: "prefix", written: "pre", phonemes: ["p", "r", "i:"], syllables: [{ onset: ["p", "r"], nucleus: ["i:"], coda: [] }], syllableCount: 1, stressEffect: "secondary" },
      { type: "prefix", written: "over", phonemes: ["əʊ", "v", "ɚ"], syllables: [{ onset: [], nucleus: ["əʊ"], coda: [] }, { onset: ["v"], nucleus: ["ɚ"], coda: [] }], syllableCount: 2, stressEffect: "primary" },
      { type: "prefix", written: "out", phonemes: ["aʊ", "t"], syllables: [{ onset: [], nucleus: ["aʊ"], coda: ["t"] }], syllableCount: 1, stressEffect: "primary" },
      { type: "prefix", written: "mis", phonemes: ["m", "ɪ", "s"], syllables: [{ onset: ["m"], nucleus: ["ɪ"], coda: ["s"] }], syllableCount: 1, stressEffect: "secondary" },
      { type: "prefix", written: "in", phonemes: ["ɪ", "n"], syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["n"] }], syllableCount: 1, stressEffect: "secondary", allomorphs: [{ phonologicalCondition: { position: "following", place: ["bilabial"] }, phonemes: ["ɪ", "m"], syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["m"] }], syllableCount: 1, written: "im" }] },
    ]),
    suffixes: withLexiconAffixFrequencies([
      { type: "suffix", written: "ing", phonemes: ["ɪ", "ŋ"], syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["ŋ"] }], syllableCount: 1, stressEffect: "none", boundaryTransforms: BT_E_DOUBLE, openFinalNucleusReplacements: OPEN_FINAL_BEFORE_ING },
      {
        type: "suffix", written: "tion", phonemes: ["ʃ", "ə", "n"], syllables: [{ onset: ["ʃ"], nucleus: ["ə"], coda: ["n"] }], syllableCount: 1, stressEffect: "attract-preceding",
        hostGroup: "nominalization", hostCondition: [{ coda: { sounds: ["k", "p"] } }],
        boundaryTransforms: [
          DROP_FINAL_E,
          { name: "k-before-tion", match: /(?:ck|ch|qu|kh|k)$/i, replace: "c", boundarySyllable: [{ coda: { sounds: ["k"] } }] },
          { name: "pp-before-tion", match: /pp$/i, replace: "p" },
        ],
      },
      {
        type: "suffix", written: "sion", phonemes: ["ʃ", "ə", "n"], syllables: [{ onset: ["ʃ"], nucleus: ["ə"], coda: ["n"] }], syllableCount: 1, stressEffect: "attract-preceding",
        hostGroup: "nominalization", hostCondition: [{ coda: { sounds: ["n", "l"] } }],
        boundaryTransforms: [DROP_FINAL_E, collapseDoubleBefore("s"), { name: "single-before-sion", match: /([nl])\1$/i, replace: "$1" }],
      },
      { type: "suffix", written: "ly", phonemes: ["l", "i:"], syllables: [{ onset: ["l"], nucleus: ["i:"], coda: [] }], syllableCount: 1, stressEffect: "none", boundaryTransforms: btYJoin("ly") },
      {
        type: "suffix", written: "ed", phonemes: ["d"], syllables: [], syllableCount: 0, stressEffect: "none",
        boundaryTransforms: BT_Y_E_DOUBLE,
        openFinalNucleusReplacements: OPEN_FINAL_BEFORE_ED,
        allomorphs: [
          { phonologicalCondition: { position: "preceding", voiced: false }, phonemes: ["t"], syllables: [], syllableCount: 0 },
          { phonologicalCondition: { position: "preceding", voiced: true }, phonemes: ["d"], syllables: [], syllableCount: 0 },
          { phonologicalCondition: { position: "preceding", manner: ["stop"], place: ["alveolar"] }, phonemes: ["ɪ", "d"], syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["d"] }], syllableCount: 1, written: "ed" },
        ],
      },
      { type: "suffix", written: "ness", phonemes: ["n", "ə", "s"], syllables: [{ onset: ["n"], nucleus: ["ə"], coda: ["s"] }], syllableCount: 1, stressEffect: "none", boundaryTransforms: btYJoin("ness") },
      { type: "suffix", written: "er", phonemes: ["ɚ"], syllables: [{ onset: [], nucleus: ["ɚ"], coda: [] }], syllableCount: 1, stressEffect: "none", boundaryTransforms: BT_Y_E_DOUBLE, openFinalNucleusReplacements: OPEN_FINAL_BEFORE_ER_EST },
      { type: "suffix", written: "est", phonemes: ["ɪ", "s", "t"], syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["s", "t"] }], syllableCount: 1, stressEffect: "none", boundaryTransforms: BT_Y_E_DOUBLE, openFinalNucleusReplacements: OPEN_FINAL_BEFORE_ER_EST },
      { type: "suffix", written: "ment", phonemes: ["m", "ə", "n", "t"], syllables: [{ onset: ["m"], nucleus: ["ə"], coda: ["n", "t"] }], syllableCount: 1, stressEffect: "none", boundaryTransforms: btYJoin("ment") },
      { type: "suffix", written: "able", phonemes: ["ə", "b", "ə", "l"], syllables: [{ onset: [], nucleus: ["ə"], coda: [] }, { onset: ["b"], nucleus: ["ə"], coda: ["l"] }], syllableCount: 2, stressEffect: "none", boundaryTransforms: BT_ABLE, openFinalNucleusReplacements: OPEN_FINAL_BEFORE_ABLE },
      { type: "suffix", written: "ful", phonemes: ["f", "ə", "l"], syllables: [{ onset: ["f"], nucleus: ["ə"], coda: ["l"] }], syllableCount: 1, stressEffect: "none", boundaryTransforms: btYJoin("ful") },
      { type: "suffix", written: "less", phonemes: ["l", "ə", "s"], syllables: [{ onset: ["l"], nucleus: ["ə"], coda: ["s"] }], syllableCount: 1, stressEffect: "none", boundaryTransforms: btYJoin("less") },
      { type: "suffix", written: "ous", phonemes: ["ə", "s"], syllables: [{ onset: [], nucleus: ["ə"], coda: ["s"] }], syllableCount: 1, stressEffect: "attract-preceding", boundaryTransforms: BT_Y_E, hostCondition: LATINATE_VOWEL_HOST },
      { type: "suffix", written: "ive", phonemes: ["ɪ", "v"], syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["v"] }], syllableCount: 1, stressEffect: "attract-preceding", boundaryTransforms: BT_E, hostCondition: LATINATE_VOWEL_HOST },
      { type: "suffix", written: "al", phonemes: ["ə", "l"], syllables: [{ onset: [], nucleus: ["ə"], coda: ["l"] }], syllableCount: 1, stressEffect: "attract-preceding", boundaryTransforms: BT_Y_E, hostCondition: LATINATE_VOWEL_HOST },
      {
        type: "suffix",
        written: "ity",
        phonemes: ["ɪ", "t", "i:"],
        syllables: [{ onset: [], nucleus: ["ɪ"], coda: [] }, { onset: ["t"], nucleus: ["i:"], coda: [] }],
        syllableCount: 2,
        stressEffect: "attract-preceding",
        boundaryTransforms: BT_E,
        hostCondition: LATINATE_VOWEL_HOST,
        morphophonemicRules: [
          {
            name: "ity-velar-softening",
            priority: 10,
            phonologicalCondition: { position: "preceding", voiced: false, manner: ["stop"], place: ["velar"] },
            replaceSound: "s",
            writtenMatch: /(c|k|ck)$/i,
            writtenReplace: "s",
          },
          {
            name: "ity-diphthong-flattening",
            target: "nucleus",
            priority: 20,
            phonologicalCondition: { position: "preceding", sounds: ["aɪ"] },
            replaceSound: "ɪ",
            writtenMatch: /ine$/i,
            writtenReplace: "in",
          },
        ],
      },
      {
        type: "suffix", written: "s", phonemes: ["z"], syllables: [], syllableCount: 0, stressEffect: "none",
        boundaryTransforms: BT_S,
        allomorphs: [
          { phonologicalCondition: { position: "preceding", voiced: false }, phonemes: ["s"], syllables: [], syllableCount: 0 },
          { phonologicalCondition: { position: "preceding", voiced: true }, phonemes: ["z"], syllables: [], syllableCount: 0 },
          { phonologicalCondition: { position: "preceding", manner: ["sibilant", "affricate"] }, phonemes: ["ɪ", "z"], syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["z"] }], syllableCount: 1, written: "es" },
        ],
      },
      { type: "suffix", written: "ist", phonemes: ["ɪ", "s", "t"], syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["s", "t"] }], syllableCount: 1, stressEffect: "none", boundaryTransforms: BT_SILENT_E, hostCondition: LATINATE_VOWEL_HOST },
      { type: "suffix", written: "ize", phonemes: ["aɪ", "z"], syllables: [{ onset: [], nucleus: ["aɪ"], coda: ["z"] }], syllableCount: 1, stressEffect: "none", boundaryTransforms: BT_E, hostCondition: LATINATE_VOWEL_HOST },
      { type: "suffix", written: "ism", phonemes: ["ɪ", "z", "ə", "m"], syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["z"] }, { onset: [], nucleus: ["ə"], coda: ["m"] }], syllableCount: 2, stressEffect: "none", boundaryTransforms: BT_SILENT_E, hostCondition: LATINATE_VOWEL_HOST },
      { type: "suffix", written: "ary", phonemes: ["ɛ", "r", "i:"], syllables: [{ onset: [], nucleus: ["ɛ"], coda: ["r"], stress: "secondary" }, { onset: [], nucleus: ["i:"], coda: [] }], syllableCount: 2, stressEffect: "none", boundaryTransforms: BT_Y_E, allomorphs: [REDUCED_RHOTIC_ARY_ORY], hostCondition: LATINATE_VOWEL_HOST },
      { type: "suffix", written: "ory", phonemes: ["ɔ", "r", "i:"], syllables: [{ onset: [], nucleus: ["ɔ"], coda: ["r"], stress: "secondary" }, { onset: [], nucleus: ["i:"], coda: [] }], syllableCount: 2, stressEffect: "none", boundaryTransforms: BT_Y_E, allomorphs: [REDUCED_RHOTIC_ARY_ORY], hostCondition: LATINATE_VOWEL_HOST },
      { type: "suffix", written: "ery", phonemes: ["ɚ", "i:"], syllables: [{ onset: [], nucleus: ["ɚ"], coda: [] }, { onset: [], nucleus: ["i:"], coda: [] }], syllableCount: 2, stressEffect: "none", boundaryTransforms: BT_Y_E, openFinalNucleusReplacements: OPEN_FINAL_BEFORE_ER_EST, hostCondition: LATINATE_VOWEL_HOST },
      { type: "suffix", written: "ian", phonemes: ["i:", "ə", "n"], syllables: [{ onset: [], nucleus: ["i:"], coda: [] }, { onset: [], nucleus: ["ə"], coda: ["n"] }], syllableCount: 2, stressEffect: "attract-preceding", boundaryTransforms: BT_SILENT_E, hostCondition: LATINATE_VOWEL_HOST },
      { type: "suffix", written: "ial", phonemes: ["i:", "ə", "l"], syllables: [{ onset: [], nucleus: ["i:"], coda: [] }, { onset: [], nucleus: ["ə"], coda: ["l"] }], syllableCount: 2, stressEffect: "attract-preceding", boundaryTransforms: BT_SILENT_E, hostCondition: LATINATE_VOWEL_HOST },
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
