import { lexiconReference } from "./lexicon-reference.js";
import {
  ENGLISH_MAX_CODA_LENGTH,
  ENGLISH_MAX_ONSET_LENGTH,
  englishBannedWordFinalCodas,
  englishClusterConstraint,
  englishClusterLimits,
  englishClusterWeights,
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
import { englishDoublingRealizations } from "../elements/graphemes/doubling.js";
import { oneLetterWords } from "../elements/graphemes/diphthongs.js";
import { shortVowelsBeforeK } from "../elements/graphemes/stops.js";
import { FULL_SHORT_NUCLEI } from "../elements/phonemes.js";
import {
  DEFAULT_ROOT_REPAIRS,
  defaultFallbackBridgeOnsets,
  type Affix,
  type AllomorphVariant,
  type BoundarySyllableCondition,
  type BoundaryTransform,
  type GapSpelling,
  type LanguageConfig,
  type LetterContextRespelling,
  type MedialOnsetDoubling,
  type OpenFinalNucleusReplacement,
} from "./language.js";

// ---------------------------------------------------------------------------
// Shared boundary transforms
// ---------------------------------------------------------------------------

const Y_TO_I: BoundaryTransform = { name: "y-to-i", match: /([^aeiou])y$/i, replace: "$1i" };
/** Consonant+y before `-s` → root `…i` and the `-es` spelling (`cries`), not `-is`. */
const Y_TO_I_ES: BoundaryTransform = { ...Y_TO_I, affixWritten: "es" };
// A root's final e before a vowel suffix (#604 W5). Each transform names the
// role the e plays, read from the root's last letters and final syllable
// (`readFinalE`), so the join drops only a silent e.
/** A silent e drops before a vowel (`make` → `making`, `cure` → `cured`). */
const DROP_FINAL_E: BoundaryTransform = { name: "drop-silent-e", match: /e$/i, replace: "", finalE: ["silent"] };
/** A softening e drops before e, i or y (`changing`) and stays before a, o or u (`changeable`; #545). */
const DROP_SOFTENING_E: BoundaryTransform = { ...DROP_FINAL_E, finalE: ["softening"], affixMatch: /^[eiy]/i };
/**
 * A vowel's own e merges with a suffix's e (`agree` → `agreed`, `free` →
 * `freer`, `die` → `died`) and stays before other vowels (`agreeing`, `toeing`).
 */
const MERGE_VOWEL_E: BoundaryTransform = { name: "merge-vowel-e", match: /e$/i, replace: "", finalE: ["vowel"], affixMatch: /^e/i };
/** Rhotic `re` after a consonant letter becomes `er` before a vowel (`centre` → `centering`; #549). */
const RHOTIC_RE_TO_ER: BoundaryTransform = { name: "rhotic-re-to-er", match: /re$/i, replace: "er", finalE: ["rhotic"] };
/**
 * The final-e joins, before `y-to-i`: a merged `ye` leaves consonant + y,
 * which then takes i (`frye` + `ed` → `fried`, not `fryed`).
 */
const FINAL_E: BoundaryTransform[] = [DROP_FINAL_E, DROP_SOFTENING_E, MERGE_VOWEL_E, RHOTIC_RE_TO_ER];
/**
 * A trailing e after a consonant in a closed root is a silent marker. Its
 * suffixes (`-ist -ism -ian -ial -s`) start with e or i, so a softening e drops too.
 */
const DROP_SILENT_E: BoundaryTransform = {
  name: "drop-silent-e",
  match: /([b-df-hj-np-tv-z])e$/i,
  replace: "$1",
  boundarySyllable: [{ coda: {} }],
  affixMatch: /^[aeiou]/i,
};
/**
 * Full short vowels: one vowel letter before a final consonant reads short,
 * so a vowel suffix must double the consonant to keep that reading. These are
 * the checked vowels (`bed`, `kidnap`) and the lot/thought vowels that a single
 * `o` or `a` spells in American English (`stop` /stɑp/, `dog`). Long vowels
 * and diphthongs are left out: their one-letter spelling already reads long
 * before a vowel (`bated`, not `batted`, for /beɪt/). Schwa is left out because
 * a reduced vowel does not double (`gallop` → `galloped`).
 */
const STRESSED_SHORT: readonly BoundarySyllableCondition[] = [
  { stress: ["primary"], nucleus: { sounds: [...FULL_SHORT_NUCLEI, "ɚ"] } },
  { stress: ["secondary"], nucleus: { sounds: FULL_SHORT_NUCLEI } },
];
/**
 * Double a root-final single consonant after a single vowel letter before a
 * vowel suffix only when the root's final syllable is stressed and its vowel
 * is short: `commit` → `committed`, `stop` → `stopping`; `visit` → `visited`,
 * `letter` → `lettered`. Monosyllabic roots carry primary stress.
 *
 * - Primary stress also doubles after /ɚ/, the r-coloured vowel
 *   (`occur` → `occurred`, `refer` → `referred`).
 * - Secondary stress doubles after a full short vowel (`kidnapped`,
 *   `handicapped`, `zigzagged`), not after /ɚ/ (#476: secondary stress on a
 *   reduced vowel).
 * - An unstressed final syllable never doubles, as in American spelling
 *   (`worshiped`, `traveled`; British `travelled` doubles `l`).
 */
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
/** Before e or i, final -ic keeps /k/ with ck even without stress (picnicked). */
const UNSTRESSED_IC_TO_ICK: BoundaryTransform = {
  ...HARD_C_TO_CK,
  name: "unstressed-ic-to-ick",
  match: /([^aeiou]ic)$/i,
  boundarySyllable: [{ stress: ["unstressed"], nucleus: { sounds: ["ɪ"] }, coda: { sounds: ["k"] } }],
};

/**
 * A c for /k/ that ends the root as written, and that the two rules above
 * left before e, i or y, would read /s/ (#604 W5). As the hard-c rule does
 * inside a root, it becomes ck after a short single vowel letter (`frolic` +
 * ing → `frolicking`, at any stress) and k otherwise (`miereac` + ed →
 * `miereaked`). A c that an e followed in the root is the writer's to spell,
 * so a dropped e blocks it. An `-ity` root's c has already become s.
 */
const HARD_C_TO_CK_BEFORE_SOFT: BoundaryTransform = {
  name: "hard-c-to-ck-before-soft",
  match: /(^|[^aeiou])[aeiou]c$/i,
  replace: "$&k",
  blockedBy: ["drop-silent-e", "merge-vowel-e"],
  affixMatch: /^[eiy]/i,
  boundarySyllable: [{ nucleus: { sounds: shortVowelsBeforeK }, coda: { sounds: ["k"] } }],
};
const HARD_C_TO_K_BEFORE_SOFT: BoundaryTransform = {
  ...HARD_C_TO_CK_BEFORE_SOFT,
  name: "hard-c-to-k-before-soft",
  match: /c$/i,
  replace: "k",
  boundarySyllable: [{ coda: { sounds: ["k"] } }],
};
const HARD_C_BEFORE_SOFT: BoundaryTransform[] = [HARD_C_TO_CK_BEFORE_SOFT, HARD_C_TO_K_BEFORE_SOFT];

/**
 * Open root-final /ə/ and /ɑ/ spell `-a` (nouns like *sofa*, *drama*, *spa*),
 * which almost never take English productive vowel-initial suffixes (`-ed`,
 * `-er`, `-est`, `-ery`, `-ing`, `-able`; CMU ordinary has only *subpoenaed*
 * and *subpoenaing*, zero `-aable`, and zero `-Caer`). Re-pick incompatible
 * open finals into productive English verb/adjective open-final vowels so the
 * writer spells natural joins (`-ied`, `-ered`, `-ier`, `-iest`, `-ying`,
 * `-ering`, `-iable`, `-erable`) instead of `a+V` boundaries, while leaving
 * bare words, `-s` plurals, and legitimate root-internal `ae` untouched.
 */
const STRESSED_OPEN_A_REPLACEMENTS: OpenFinalNucleusReplacement = {
  sources: ["ɑ"],
  stress: ["primary", "secondary"],
  replacements: [["i:", 35], ["eɪ", 25], ["u", 20], ["ɔ", 10], ["ɚ", 10]],
};
const OPEN_FINAL_BEFORE_ED: readonly OpenFinalNucleusReplacement[] = [
  // Unstressed open-final shares from fitted CMU roots (`i:-$` 2222 vs `ɚ-$` 1311).
  { sources: ["ə", "ɑ"], stress: ["unstressed"], replacements: [["i:", 63], ["ɚ", 37]] },
  STRESSED_OPEN_A_REPLACEMENTS,
];
const OPEN_FINAL_BEFORE_ER_EST: readonly OpenFinalNucleusReplacement[] = [
  // Favor `-y` (`/i:/` → `-ier`/`-iest`) over `/ɚ/` to match CMU `-ier` (166) vs `-erer/-orer` (29).
  { sources: ["ə", "ɑ"], stress: ["unstressed"], replacements: [["i:", 85], ["ɚ", 15]] },
  STRESSED_OPEN_A_REPLACEMENTS,
];
const OPEN_FINAL_BEFORE_ING: readonly OpenFinalNucleusReplacement[] = [
  // Match CMU ordinary `-(er|or|ar)ing` (269) vs `-Cying` (113).
  { sources: ["ə", "ɑ"], stress: ["unstressed"], replacements: [["ɚ", 70], ["i:", 30]] },
  STRESSED_OPEN_A_REPLACEMENTS,
];
const OPEN_FINAL_BEFORE_ABLE: readonly OpenFinalNucleusReplacement[] = [
  // Match CMU ordinary `-(er|or|ar)able` (34) vs `-Ciable` (25).
  { sources: ["ə", "ɑ"], stress: ["unstressed"], replacements: [["ɚ", 58], ["i:", 42]] },
  STRESSED_OPEN_A_REPLACEMENTS,
];

/**
 * `-ary` and `-ory` after a stressed root syllable: reduced /ɚ.i:/ as in
 * *binary* and *factory*, so no two stressed syllables meet at the join
 * (#477, #631). After an unstressed one the base keeps a full vowel with
 * secondary stress, as in *military* and *category*.
 */
const REDUCED_RHOTIC_ARY_ORY: AllomorphVariant = {
  boundarySyllable: { stress: ["primary", "secondary"] },
  phonemes: ["ɚ", "i:"],
  syllables: [
    { onset: [], nucleus: ["ɚ"], coda: [] },
    { onset: [], nucleus: ["i:"], coda: [] },
  ],
  syllableCount: 2,
};

/**
 * Latinate vowel-initial suffixes attach to a closed root syllable or a final
 * /ɚ/ (*famous*, *active*, *popularity*, *military*), not to another open
 * vowel: no *sofa-ous* or *-ity* after open /ə/ (#462). A root that fails is
 * given a native or consonant-initial suffix instead.
 */
const LATINATE_VOWEL_HOST: readonly BoundarySyllableCondition[] = [{ coda: {} }, { nucleus: { sounds: ["ɚ"] } }];

/** Doubling-suffix joins (`-ing`, `-ed`, `-er`, `-est`, `-able`); /z/ after a stressed short vowel takes `zz` (#529). */
const BT_DOUBLE: BoundaryTransform[] = [DOUBLE_CONSONANT, DOUBLE_VOICELESS_S, VOICED_S_TO_ZZ, HARD_C_TO_CK];
/** Final e and doubling — used by i-initial `-ing` (keep final y). */
const BT_E_DOUBLE: BoundaryTransform[] = [...FINAL_E, ...BT_DOUBLE, UNSTRESSED_IC_TO_ICK, ...HARD_C_BEFORE_SOFT];
/** Final e, then hard c: `-ive`, `-ity` and `-ize`. */
const BT_E: BoundaryTransform[] = [...FINAL_E, ...HARD_C_BEFORE_SOFT];
/** Final e, y→i, then hard c: non-i Latinate suffixes. */
const BT_Y_E: BoundaryTransform[] = [...FINAL_E, Y_TO_I, ...HARD_C_BEFORE_SOFT];
/** Final e, y→i, then doubling — the `-ed`/`-er`/`-est` cluster. */
const BT_Y_E_DOUBLE: BoundaryTransform[] = [...FINAL_E, Y_TO_I, ...BT_DOUBLE, UNSTRESSED_IC_TO_ICK, ...HARD_C_BEFORE_SOFT];
const BT_ABLE: BoundaryTransform[] = [...FINAL_E, Y_TO_I, ...BT_DOUBLE];
/** A closed root's silent e, then hard c: `-ist`, `-ism`, `-ian` and `-ial`. */
const BT_SILENT_E: BoundaryTransform[] = [DROP_SILENT_E, ...HARD_C_BEFORE_SOFT];
/** Plural/3sg `-s`; its `-es` form also takes `zz` after a stressed short vowel (*quizzes*). */
const BT_S: BoundaryTransform[] = [Y_TO_I_ES, DROP_SILENT_E, VOICED_S_TO_ZZ];

/**
 * Nucleus phonemes whose e-digraph magic-e splits (ie, ye → i_e; ue → u_e;
 * ae → a_e; oe → o_e; aue → au_e). /i:/ ie is left whole: split, it read
 * /aɪ/ (vutice → vutiek, as in shriek; urlifeful → urliefful, as in chief).
 */
const SPLIT_VOWELS = ["aɪ", "u", "eɪ", "əʊ", "ɑ"];
const FINAL_Y_VOWEL = { phoneme: "i:", spellings: ["y"] };
const GOAT_SPLIT_CODAS = ["b", "d", "k", "l", "m", "n", "p", "s", "t", "v", "z"];

/**
 * A root-final double consonant before a suffix starting with the same letter
 * keeps two letters, not three (full + ly → fully; #474: melillly, yaffful).
 */
function collapseDoubleBefore(letter: string): BoundaryTransform {
  return { name: "collapse-triple-letter", match: new RegExp(`${letter}${letter}$`, "i"), replace: letter };
}
/** y→i, then the triple-letter collapse — non-i suffixes starting with a consonant. */
const btYJoin = (suffixWritten: string): BoundaryTransform[] => [Y_TO_I, collapseDoubleBefore(suffixWritten[0])];

import {
  PHONEME_LENGTH_WEIGHTS_LEXICON,
  PHONEME_TO_SYLLABLE_WEIGHTS_LEXICON,
  LETTER_LENGTH_TARGETS,
} from "./weights.js";
import {
  phonemes,
  phonemeMaps,
} from "../elements/phonemes.js";
import { graphemes, graphemeMaps } from "../elements/graphemes/index.js";
import { HELD_CODAS } from "../elements/graphemes/open-reading.js";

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

// Reserve most of the measured -tion weight for a chance at -ction/-ption.
// Failed hosts redraw within the family. The three linked forms share the
// remaining weight in the ratio of ordinary CMU spellings (#462).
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
  return affixes.flatMap(affix => {
    if (!Object.hasOwn(measuredAffixFrequencies, affix.written)) {
      throw new Error(`Missing measured lexicon frequency for ${affix.type} "${affix.written}"`);
    }
    measuredAffixes.delete(affix.written);
    const measured = { ...affix, frequency: measuredAffixFrequencies[affix.written] };
    return affix.written === "tion" ? nominalizations(measured) : [measured];
  });
}

/**
 * `legacy`'s medial onset doubler (#604 W6). A fitted writer's tables already
 * double, so English leaves it out and only {@link legacyEnglishConfig} runs it.
 */
const legacyMedialOnset: MedialOnsetDoubling = {
  nucleusSpellings: { "æ": "a", "ɛ": "e", "ɪ": "i", "ʌ": "u" },
  consonants: ["b", "d", "f", "g", "l", "m", "n", "p", "s", "t"],
  probability: { two: 45, three: 28, longer: 0 },
  closureSpellings: {
    nucleusSpellings: { "æ": "a", "ɛ": "e", "ɪ": "i", "ʌ": "u", "ɑ": "o" },
    forms: [
      { phoneme: "k", from: ["c", "k"], beforeVowelLetters: ["a", "e", "i", "u", "y"],
        probability: { two: 100, three: 100, longer: 100 }, probabilityByVowelLetters: { a: 15 },
        allowBeforeTenseFinal: FINAL_Y_VOWEL },
      { phoneme: "tʃ", from: ["ch"], beforeVowelLetters: ["e", "i", "u", "y"],
        probability: { two: 88, three: 88, longer: 88 }, allowBeforeTenseFinal: FINAL_Y_VOWEL },
      // In budget the e following dg belongs to the vowel.
      { phoneme: "dʒ", from: ["g", "j"], beforeVowelLetters: ["e", "eo"], requireFollowingConsonant: true,
        probability: { two: 69, three: 40, longer: 0 } },
    ],
  },
};

/**
 * `legacy`'s whole-word spellings for common words (#604 W6). A fitted
 * writer's tables hold them, so only {@link legacyEnglishConfig} uses them.
 */
const legacyGapSpellings: GapSpelling[] = [
  { name: "be", phonemes: ["b", "i:"], replacement: "be", targetLayer: "grapheme" },
  { name: "he", phonemes: ["h", "i:"], replacement: "he", targetLayer: "grapheme" },
  { name: "me", phonemes: ["m", "i:"], replacement: "me", targetLayer: "grapheme" },
  { name: "we", phonemes: ["w", "i:"], replacement: "we", targetLayer: "grapheme" },
  { name: "to", phonemes: ["t", "u"], replacement: "to", weight: 85, targetLayer: "grapheme" },
  { name: "two", phonemes: ["t", "u"], replacement: "two", weight: 15, targetLayer: "grapheme" },
  { name: "do", phonemes: ["d", "u"], replacement: "do", targetLayer: "grapheme" },
  { name: "you", phonemes: ["j", "u"], replacement: "you", targetLayer: "grapheme" },
  { name: "any", phonemes: ["ɛ", "n", "i:"], replacement: "any", hyphenated: "a&shy;ny", targetLayer: "grapheme" },
  { name: "people", phonemes: ["p", "i:", "p", "ə", "l"], replacement: "people", hyphenated: "peo&shy;ple", targetLayer: "spellingRule" },
  { name: "would", phonemes: ["w", "ʊ", "d"], replacement: "would", targetLayer: "spellingRule" },
  { name: "could", phonemes: ["k", "ʊ", "d"], replacement: "could", targetLayer: "spellingRule" },
  { name: "who", phonemes: ["h", "u"], replacement: "who", targetLayer: "grapheme" },
  { name: "when", phonemes: ["w", "ɛ", "n"], replacement: "when", targetLayer: "grapheme" },
  { name: "which", phonemes: ["w", "ɪ", "tʃ"], replacement: "which", targetLayer: "grapheme" },
  { name: "what", phonemes: ["w", "ɑ", "t"], replacement: "what", targetLayer: "grapheme" },
];

/**
 * Rules that only a fitted writer reads; {@link legacyEnglishConfig} leaves them out:
 * - `soft-g` / `soft-g-zh`: g reads soft only before e, i or y (#504).
 * - `hard-ch`: ch for /k/ misreads as /tʃ/ before e, i or y and at root end (#536).
 */
const gReadsHardBefore = [..."abcdfghjklmnopqrstuvwxz"];
const fittedOnlyLetterContexts: LetterContextRespelling[] = [
  { name: "soft-g", phoneme: "dʒ", forms: ["gg", "g"], hardBefore: gReadsHardBefore, replacement: "j" },
  { name: "soft-g-zh", phoneme: "ʒ", forms: ["g"], hardBefore: gReadsHardBefore, replacement: "s" },
  { name: "hard-ch", phoneme: "k", forms: ["ch"], hardBefore: ["e", "i", "y"], atRootEnd: true, replacement: "k" },
];

/**
 * English language configuration built from existing phoneme/grapheme data.
 * Consumed by {@link createGenerator} to produce the default English word generator.
 */
export const englishConfig: LanguageConfig = {
  id: "en",
  name: "English",
  rootEngine: "joint-rime-onset",
  writer: "fitted-pair-trigram",
  rootRepairs: DEFAULT_ROOT_REPAIRS,

  phonemes,
  phonemeMaps,

  graphemes,
  graphemeMaps,
  graphemeConditionAliases: {
    bareSyllableNucleus: {
      syllableShape: {
        onset: "empty",
        coda: "empty",
      },
    },
    // "ea" is not followed by another vowel letter (no "eaed", "eaable").
    notBeforeVowelLetter: {
      notRightGraphemeContext: ["a", "e", "i", "o", "u"],
    },
  },

  invalidClusters: englishInvalidClusters,

  sonorityHierarchy: englishSonorityHierarchy,

  syllableStructure: {
    maxOnsetLength: ENGLISH_MAX_ONSET_LENGTH,
    maxCodaLength: ENGLISH_MAX_CODA_LENGTH,
    maxNucleusLength: 1,
    letterLengthTargets: LETTER_LENGTH_TARGETS,
    // Give preferred lengths the first try, except for a licensed standalone
    // vowel. On disyllables, give longer spellings one extra try some of the time.
    letterLengthRelaxedAfter: {
      1: { 2: 5 },
      bare: {
        1: { 1: 0, 2: 2, 3: 1 },
        2: { 3: 3.35, 4: 2.25, 5: 1.35 },
      },
    },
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
    },
    vowelReduction: {
      enabled: true,
      rules: [
        { source: "ʌ", target: "ə", probability: 85, finalProbability: 95 },
        { source: "ɛ", target: "ɪ", probability: 70, finalProbability: 50 },
        // Allow reduction of unstressed LOT/THOUGHT at lexical and word ends.
        { source: "ɑ", target: "ə", probability: 0, finalProbability: 35 },
        { source: "ɔ", target: "ə", probability: 0, finalProbability: 25 },
        { source: "æ", target: "ə", probability: 40, finalProbability: 30 },
        { source: "ɜ", target: "ə", probability: 75 },
        {
          // roses [ˈɹoʊzɪz] → [ˈɹoʊzəz] — common in casual speech; still applies in open
          // syllables and before unlisted codas such as /z s d t n l/.
          source: "ɪ",
          target: "ə",
          probability: 45,
          // CMU keeps unstressed /ɪ/ before /ŋ/ (99% in final syllables, as in -ing) and mostly
          // before velars and postalveolars and /v/ (final k 82%, ʃ 89%,
          // tʃ 93%, dʒ 70%, v 94%; medial g 77%), so reduction stops there.
          codaModifiers: [{ sounds: ["ŋ", "k", "g", "ʃ", "tʃ", "dʒ", "v"], multiplier: 0 }],
        },
      ],
      reduceSecondaryStress: false,
      // Word-final is lower than medial because final vowels in open syllables
      // retain more perceptual salience, even though English does reduce many
      // finals heavily (sofa → [ˈsoʊfə]). This is a conservative choice that
      // keeps generated words more readable.
      positionalModifiers: {
        wordInitial: 0.70,
        wordMedial: 1.0,
        wordFinal: 0.65,
      },
    },
  },

  // No `medialOnset`: the trigram's tables already double medial onsets, and
  // `legacyEnglishConfig` restores the doubler for `legacy`.
  doubling: {
    enabled: true,
    trigger: "lax-vowel",
    probability: 80,
    maxPerWord: 1,
    neverDouble: ["v", "w", "x", "y", "q", "j", "dʒ", "h", "ŋ", "θ", "ð", "ʒ"],
    finalDoublingOnly: ["f", "s", "l", "z", "k"],
    suppressAfterReduction: true,
    suppressBeforeTense: true,
    unstressedModifier: 0,
    doubledForms: { k: "ck", c: "ck" },
    realizations: englishDoublingRealizations,
    neverDoubleFinal: ["b", "d", "g"],
    // English does not double after "ea": head, heavy, feather (not "headd").
    neverDoubleAfter: ["ea"],
  },

  silentE: {
    enabled: true,
    probability: 35,
    swaps: [
      // /eɪ/ — "a" + e (make, lake, name); also digraph swaps
      { phoneme: "eɪ", from: "a", to: "a" },
      { phoneme: "eɪ", from: "ai", to: "a" },
      { phoneme: "eɪ", from: "ae", to: "a" },
      { phoneme: "eɪ", from: "ea", to: "a" },
      // /iː/ — "e" + e (these, Pete); also digraph swaps
      { phoneme: "i:", from: "e", to: "e" },
      { phoneme: "i:", from: "ee", to: "e" },
      { phoneme: "i:", from: "ea", to: "e" },
      // /aɪ/ — "i" + e (time, life); also digraph swaps
      { phoneme: "aɪ", from: "i", to: "i" },
      { phoneme: "aɪ", from: "igh", to: "i" },
      { phoneme: "aɪ", from: "ie", to: "i" },
      // Open-only mono "ye" still needs a silent-e path for split share.
      { phoneme: "aɪ", from: "ye", to: "i" },
      // /əʊ/ — "o" + e (home, bone); also digraph swaps
      { phoneme: "əʊ", from: "o", to: "o" },
      { phoneme: "əʊ", from: "ow", to: "o" },
      { phoneme: "əʊ", from: "oe", to: "o" },
      // /uː/ — "u" + e (rude, tube); also digraph swaps
      { phoneme: "u", from: "u", to: "u" },
      { phoneme: "u", from: "oo", to: "u" },
      { phoneme: "u", from: "ue", to: "u" },
      // Open-only mono "ew" → silent-e when split share is short.
      { phoneme: "u", from: "ew", to: "u" },
    ],
    excludedCodas: ["w", "j", "h"],
    appendAfter: [
      { sound: "v", probability: 95 },
    ],
    // A split reads long across one consonant (time, tune), not a cluster or a
    // digraph consonant (#470: rinse; snunde, bakadse). /eɪ/ keeps change and
    // paste. For /əʊ/ use the common split shapes (globe, code, smoke, hole,
    // home, bone, hope, dose, note, stove, rose). Keep oa before hard g.
    codaLimit: {
      phonemes: ["aɪ", "eɪ", "i:", "u", "əʊ"],
      clusters: { "eɪ": [["n", "dʒ"], ["s", "t"]] },
      heldCodas: HELD_CODAS,
      singleCodas: { "əʊ": GOAT_SPLIT_CODAS },
    },
  },

  // The trigram's tables hold common-word spellings, so English has no gap
  // spellings; `legacyEnglishConfig` restores them for `legacy`.
  gapSpellings: [],

  spellingRules: [
    {
      name: "nc-to-nk",
      pattern: "nc(?=[^eiyaouhlr]|$)",
      replacement: "nk",
      probability: 100,
      scope: "word",
    },
    {
      // Closed-final /eɪ/ "ae" before hard c (#459 follow-up): magic-e would
      // write "ace" (batace), which reads /eɪs/. Spell the stop "k" so the split
      // gives "ake" (bake). Only the c is rewritten, so "ae" keeps its nucleus
      // alignment for magic-e.
      name: "ae-hard-c-to-k",
      pattern: "(?<=ae)(ck?)$",
      replacement: "k",
      probability: 100,
      scope: "syllable",
      letterRoles: [{ group: 1, segment: "coda" }],
    },
    {
      // Same for hard g: magic-e "age" reads /eɪdʒ/ (bovages). English writes
      // /eɪg/ as "ague" (vague, plague).
      name: "ae-hard-g-to-gue",
      pattern: "(a)(e)(g)$",
      replacement: "$1gue",
      probability: 100,
      scope: "syllable",
      letterRoles: [
        { group: 1, segment: "nucleus" },
        { group: 2, segment: "nucleus" },
        { group: 3, segment: "coda" },
      ],
    },
    {
      // Same for a closed ie or ue (#470): magic-e would write "ice"/"uce" for
      // /aɪk/ /uk/ (bices, mucetuns), which read /s/. Spell the /k/ "k" so the
      // split gives bike, duke. /i:/ ie is never split, so it stays "iek"
      // (/i:k/, as in shriek). The coda sound check leaves a /s/ "c" alone (ice).
      name: "ie-ue-hard-c-to-k",
      pattern: "(?<=[iu]e)(ck?)$",
      replacement: "k",
      probability: 100,
      scope: "syllable",
      letterRoles: [{ group: 1, segment: "coda", sounds: ["k"] }],
    },
    {
      // A split vowel digraph (tiem → time, tyep → type). The vowel letters must
      // spell the nucleus and the consonant a coda: not /j/ + e (yet), coda "ed"
      // (slaed /slæd/), or a nucleus "er" (yer /jɚ/). Not /i:/ ie (#470): split,
      // it read /aɪ/ (vutice); unsplit it reads /i:/ (vutiek, as in shriek).
      name: "magic-e",
      pattern: "([aiouy])(e)([bcdfghjklmnpqrstvwxyz])$",
      replacement: "$1$3e",
      probability: 95,
      scope: "syllable",
      letterRoles: [
        { group: 1, segment: "nucleus", sounds: SPLIT_VOWELS },
        { group: 2, segment: "nucleus", sounds: SPLIT_VOWELS },
        { group: 3, segment: "coda" },
      ],
    },
    {
      // Magic-e's 5% miss leaves a closed /aɪ/ ie or /u/ ue unsplit, which reads
      // /i:/ or /ju/ (#470: cieftow as in chief, atier). Since #470 those are
      // chosen only where magic-e can split them, so finish the split. /i:/ ie
      // (field) is not touched: the sound check keeps it.
      name: "magic-e-ie-ue",
      pattern: "([iu])(e)([bcdfghjklmnpqrstvwxyz])$",
      replacement: "$1$3e",
      probability: 100,
      scope: "syllable",
      letterRoles: [
        { group: 1, segment: "nucleus", sounds: ["aɪ", "u"] },
        { group: 2, segment: "nucleus", sounds: ["aɪ", "u"] },
        { group: 3, segment: "coda" },
      ],
    },
    {
      // The same for closed /aɪ/ ie and /u/ ue (#470): a coda spelled with a
      // final e (ce, se, ze, ve) is already the split marker, which magic-e
      // cannot cross, so drop the digraph's e (fliece → flice, as in ice, five).
      name: "ie-ue-before-e-coda",
      pattern: "([iu])(e)([bcdfgjklmnpqrstvz]e)$",
      replacement: "$1$3",
      probability: 100,
      scope: "syllable",
      letterRoles: [
        { group: 1, segment: "nucleus", sounds: ["aɪ", "u"] },
        { group: 2, segment: "nucleus", sounds: ["aɪ", "u"] },
        { group: 3, segment: "coda" },
      ],
    },
    {
      // A closed "ae" whose coda is one consonant spelled with a final e ("ge",
      // "ce", "gue"), or "nge": that e marks the vowel, so "ae" drops its own e
      // (ataege → atage, snaenge → snange, as in page, pace, vague, range).
      // Other clusters (faelse) would not read /eɪ/ (false), so they fall
      // through to ae-unsplit-to-ai.
      name: "ae-before-e-coda",
      pattern: "(a)(e)([bcdfghjklmnpqrstvwxz]u?e|nge)$",
      replacement: "$1$3",
      probability: 100,
      scope: "syllable",
      letterRoles: [
        { group: 1, segment: "nucleus" },
        { group: 2, segment: "nucleus" },
        { group: 3, segment: "coda" },
      ],
    },
    {
      // A closed "ae" that magic-e left unsplit (#459 follow-up): a coda it
      // cannot cross, such as "ch" (fubaech) or "ssi", or its 5% miss (bepaen).
      // English writes closed /eɪ/ as "ai" there (faith, pain). The role check
      // keeps the third group to coda letters, so it may end in a vowel letter.
      name: "ae-unsplit-to-ai",
      pattern: "(a)(e)([a-z]+)$",
      replacement: "$1i$3",
      probability: 100,
      scope: "syllable",
      letterRoles: [
        { group: 1, segment: "nucleus" },
        { group: 2, segment: "nucleus" },
        { group: 3, segment: "coda" },
      ],
    },
    {
      // oa stays whole across clusters and before hard g. A single suitable
      // coda letter can sit between o and the split marker (boat/hope).
      name: "oa-to-split",
      pattern: "(oa)([bcdklmnpstvz])$",
      replacement: "o$2e",
      probability: 86,
      scope: "syllable",
      skipBeforeVowel: true,
      letterRoles: [
        { group: 1, segment: "nucleus", sounds: ["əʊ"] },
        { group: 2, segment: "coda", sounds: GOAT_SPLIT_CODAS },
      ],
    },
    {
      name: "ew-cluster-simplify",
      pattern: "ew(?=[bcdfghjklmnpqrstvwxyz]{2})",
      replacement: "u",
      probability: 100,
      scope: "syllable",
    },
    {
      name: "ow-cluster-simplify",
      pattern: "(ow)(?=[bcdfghjklmnpqrstvwxyz]{2})",
      replacement: "ou",
      probability: 100,
      scope: "syllable",
      // /aʊ/ is licensed at selection, including in crowds and howls.
      letterRoles: [{ group: 1, segment: "nucleus", sounds: ["əʊ"] }],
    },
    {
      // After a vowel (box, flex), a vowel + ck (necks → nex) or n (jinx)
      // only: English keeps ks after other consonants (desks, milks, works),
      // not sx, lx, rx.
      name: "ks-to-x",
      pattern: "(?<=[aeiouy]c|[aeiouyn])ks",
      replacement: "x",
      probability: 25,
    },
    {
      name: "cx-to-x",
      pattern: "cx",
      replacement: "x",
      probability: 100,
      scope: "word",
    },
    {
      name: "cst-to-xt",
      pattern: "cs(?=t)",
      replacement: "x",
      probability: 100,
      scope: "word",
    },
    {
      name: "gz-to-x",
      pattern: "gz(?=[aeiouy])",
      replacement: "x",
      probability: 85,
      scope: "word",
    },
    {
      name: "sibilant-s-epenthesis",
      pattern: "((?:t?ch)|sh)s",
      replacement: "$1es",
      probability: 100,
      scope: "word",
    },
    {
      // qu before a u-letter vowel would write "quu" (#474: squuce, dilquung).
      // Write the /kw/ as "kw" there instead.
      name: "cw-before-u-to-kw",
      pattern: "cw(?=u)",
      replacement: "kw",
      probability: 100,
      scope: "word",
    },
    {
      name: "cw-to-qu",
      pattern: "cw(?!u)",
      replacement: "qu",
      probability: 100,
      scope: "word",
    },
    {
      name: "no-final-v",
      pattern: "v$",
      replacement: "ve",
      probability: 95,
      scope: "word",
    },
    {
      name: "no-final-j",
      pattern: "j$",
      replacement: "ge",
      probability: 95,
      scope: "word",
    },
    {
      name: "no-final-i",
      pattern: "i$",
      replacement: "y",
      probability: 95,
      scope: "word",
    },
    {
      name: "ngx-to-nks",
      pattern: "ngx",
      replacement: "nks",
      probability: 100,
      scope: "word",
    },
    {
      name: "eng-to-ing",
      pattern: "eng(?=s?$)",
      replacement: "ing",
      probability: 95,
      scope: "word",
    },
    {
      name: "ngk-to-nk",
      pattern: "ng([kc])",
      replacement: "n$1",
      probability: 100,
      scope: "word",
    },
    {
      name: "ckt-to-ct",
      pattern: "ckt",
      replacement: "ct",
      probability: 100,
      scope: "word",
    },
    {
      name: "iy-to-y",
      pattern: "iy",
      replacement: "y",
      probability: 100,
      scope: "word",
    },
    {
      name: "uw-to-w",
      pattern: "uw",
      replacement: "w",
      probability: 100,
      scope: "word",
    },
    {
      name: "iw-to-w",
      pattern: "iw",
      replacement: "w",
      probability: 100,
      scope: "word",
    },
  ],

  clusterConstraint: englishClusterConstraint,
  forbidOpenCheckedFinal: true,
  codaConstraints: englishCodaConstraints,

  clusterLimits: englishClusterLimits,

  writtenFormConstraints: {
    oneLetterWords,
    policy: "preserve-phones",
    maxConsonantGraphemes: 4,
    consonantGraphemes: [
      "tch", "dge", "sch",                    // trigraphs (3 letters → 1 unit)
      "ch", "sh", "th", "ng", "ph", "wh", "ck", // digraphs (2 letters → 1 unit)
    ],
    maxConsonantLetters: 4,
    maxFinalConsonantLetters: 3,
    maxVowelLetters: 2,
    orthographicRepairs: [
      {
        name: "hard-g-silent-u",
        boundaryMatch: /g([eiy])/i,
        insert: "u",
      },
    ],
    hardLetters: [
      {
        // c reads /s/ before e, i or y (#460). Selection only sees the next
        // phoneme, so /k/ → c before a schwa written e or i, /j/ → y, magic-e's
        // e, or an e/i-initial suffix read soft (farcew, winwocive, brice).
        name: "hard-c",
        phoneme: "k",
        letter: "c",
        softBefore: ["e", "i", "y"],
        afterShortVowel: "ck",
        otherwise: "k",
        shortVowels: shortVowelsBeforeK,
        // Root-final /k/ (#469): English ends a word in c almost only in -ic
        // and -ac (panic, maniac). After a consonant or a long vowel it writes
        // k (desk, milk, seek; magic-e gives ke), after another short vowel
        // ck (neck, rock); a final /ks/ the same way (desks, necks; ks-to-x
        // may then write x). A bare final c stays before -tion or an a/o/u
        // suffix (action, medical, fiscal, raucous); a final cs does not.
        rootFinal: { tails: ["s", "se"], keepAfter: ["i", "a"], keepBefore: ["t", "a", "o", "u"] },
        // ck only follows a short single vowel letter: not urck, eack.
        onlyAfterShortVowel: true,
      },
    ],
    letterContexts: [
      { name: "soft-c", phoneme: "s", forms: ["sc", "c"], hardBefore: ["a", "o", "u"], replacement: "s" },
      // The same vowel can be written e/ir or a/ur. Decide from the written form.
      { name: "hard-c-onset", phoneme: "k", forms: ["k"], hardBefore: ["a", "o", "u"], replacement: "c", onsetBefore: ["eɪ", "ɚ"] },
      ...fittedOnlyLetterContexts,
    ],
  },

  sonorityConstraints: englishSonorityConstraints,

  morphology: {
    enabled: true,
    boundaryPolicy: {
      enablePrefixRootFallback: false,
      enableRootSuffixFallback: false,
      fallbackBridgeOnsets: defaultFallbackBridgeOnsets(),
    },
    morphophonemicPolicy: {
      preserveClusterLegality: true,
    },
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
      // y→i applies to every suffix that does not begin with `i` (#458).
      // i-initial suffixes (`-ing`, `-ist`, `-ism`, `-ive`, `-ity`, `-ize`, `-ian`, `-ial`) keep final y.
      { type: "suffix", written: "ing", phonemes: ["ɪ", "ŋ"], syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["ŋ"] }], syllableCount: 1, stressEffect: "none", boundaryTransforms: BT_E_DOUBLE, openFinalNucleusReplacements: OPEN_FINAL_BEFORE_ING },
      { type: "suffix", written: "tion", phonemes: ["ʃ", "ə", "n"], syllables: [{ onset: ["ʃ"], nucleus: ["ə"], coda: ["n"] }], syllableCount: 1, stressEffect: "attract-preceding",
        hostGroup: "nominalization", hostCondition: [{ coda: { sounds: ["k", "p"] } }],
        boundaryTransforms: [
          DROP_FINAL_E,
          { name: "k-before-tion", match: /(?:ck|ch|qu|kh|k)$/i, replace: "c", boundarySyllable: [{ coda: { sounds: ["k"] } }] },
          { name: "pp-before-tion", match: /pp$/i, replace: "p" },
        ],
      },
      { type: "suffix", written: "sion", phonemes: ["ʃ", "ə", "n"], syllables: [{ onset: ["ʃ"], nucleus: ["ə"], coda: ["n"] }], syllableCount: 1, stressEffect: "attract-preceding",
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
        // electric → electricity style softening and divine → divinity style flattening.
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
            // TODO(issue-15): Restrict this rule to aligned orthographic contexts
            // (e.g., ...ine -> ...in) so phoneme flattening does not over-apply.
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
      // New suffixes — absent from original config but well-represented in CMU dictionary
      { type: "suffix", written: "ist", phonemes: ["ɪ", "s", "t"], syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["s", "t"] }], syllableCount: 1, stressEffect: "none", boundaryTransforms: BT_SILENT_E, hostCondition: LATINATE_VOWEL_HOST },
      { type: "suffix", written: "ize", phonemes: ["aɪ", "z"], syllables: [{ onset: [], nucleus: ["aɪ"], coda: ["z"] }], syllableCount: 1, stressEffect: "none", boundaryTransforms: BT_E, hostCondition: LATINATE_VOWEL_HOST },
      { type: "suffix", written: "ism", phonemes: ["ɪ", "z", "ə", "m"], syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["z"] }, { onset: [], nucleus: ["ə"], coda: ["m"] }], syllableCount: 2, stressEffect: "none", boundaryTransforms: BT_SILENT_E, hostCondition: LATINATE_VOWEL_HOST },
      // Nominal derivational suffixes — well-represented in CMU but missing from original config
      { type: "suffix", written: "ary", phonemes: ["ɛ", "r", "i:"], syllables: [{ onset: [], nucleus: ["ɛ"], coda: ["r"], stress: "secondary" }, { onset: [], nucleus: ["i:"], coda: [] }], syllableCount: 2, stressEffect: "none", boundaryTransforms: BT_Y_E, allomorphs: [REDUCED_RHOTIC_ARY_ORY], hostCondition: LATINATE_VOWEL_HOST },
      { type: "suffix", written: "ory", phonemes: ["ɔ", "r", "i:"], syllables: [{ onset: [], nucleus: ["ɔ"], coda: ["r"], stress: "secondary" }, { onset: [], nucleus: ["i:"], coda: [] }], syllableCount: 2, stressEffect: "none", boundaryTransforms: BT_Y_E, allomorphs: [REDUCED_RHOTIC_ARY_ORY], hostCondition: LATINATE_VOWEL_HOST },
      // Model the reduced rhotic in -ery directly so vowel reduction cannot turn it into /ɪr/ (#477).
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
  clusterWeights: englishClusterWeights,
};

const legacyConstraints = { ...englishConfig.writtenFormConstraints };
delete legacyConstraints.oneLetterWords;

/**
 * English as it was before #604 W6: the `legacy` writer with its medial onset
 * doubler and gap spellings. Its output is byte-identical to the default
 * before the switch. It is kept only so the two writers can be compared, and
 * goes when `legacy` does. It is a whole config that names its writer, not a
 * second channel on {@link englishConfig}.
 */
export const legacyEnglishConfig: LanguageConfig = {
  ...englishConfig,
  syllableStructure: {
    ...englishConfig.syllableStructure,
    letterLengthTargets: { ...LETTER_LENGTH_TARGETS, 1: [2, 4, 6, 8], 2: [4, 6, 8, 10] },
    letterLengthRelaxedAfter: { 1: { 2: 5 } },
  },
  writer: "legacy",
  doubling: { ...englishConfig.doubling!, medialOnset: legacyMedialOnset },
  gapSpellings: legacyGapSpellings,
  writtenFormConstraints: {
    ...legacyConstraints,
    letterContexts: englishConfig.writtenFormConstraints!.letterContexts!
      .filter((context) => !fittedOnlyLetterContexts.includes(context)),
  },
};

if (measuredAffixes.size > 0) {
  throw new Error(`Unknown measured lexicon affixes: ${[...measuredAffixes].join(", ")}`);
}
