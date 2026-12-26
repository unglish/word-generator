/** The affixes varieties of English share, and the sound and spelling rules where one joins a root. */
import { expandAffixes, type AffixFamily, type FamilyAffix, type FamilySpellingRule } from "./affix-families.js";
import { freezeSettings } from "./copy-settings.js";
import type { EnglishVariety } from "./english-variety.js";
import {
  defaultFallbackBridgeOnsets,
  type Affix,
  type AffixSyllable,
  type BoundarySyllableCondition,
  type BoundaryTransform,
  type MorphologyConfig,
  type MorphophonemicRule,
  type OpenFinalNucleusReplacement,
  type SyllableWeight,
} from "./language.js";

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
/** A root ending in one vowel letter and then `last`. The u of "qu" is not a vowel letter: quitting. */
const oneVowelThen = (last: string) => new RegExp(`(^|[^aeiou]|qu)([aeiou])(${last})$`, "i");
const WEAK_IC: readonly BoundarySyllableCondition[] = [
  { stress: ["unstressed"], nucleus: { sounds: ["ɪ"] }, coda: { sounds: ["k"] } },
];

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

/** Rules that keep a root's last vowel short in writing: hop, hopping. */
function shortVowelSpelling({ doublingVowels, rhoticVowels }: EnglishVariety) {
  const stressedShort: readonly BoundarySyllableCondition[] = [
    { stress: ["primary"], nucleus: { sounds: [...doublingVowels, ...rhoticVowels] } },
    { stress: ["secondary"], nucleus: { sounds: doublingVowels } },
  ];
  const stressedShortThen = (coda: string) => stressedShort.map((condition) => ({ ...condition, coda: { sounds: [coda] } }));
  const doubleConsonant: BoundaryTransform = {
    name: "double-consonant",
    match: oneVowelThen("[bdfglmnprtz]"),
    replace: "$1$2$3$3",
    blockedBy: ["drop-silent-e"],
    boundarySyllable: stressedShort,
  };
  const doubleVoicelessS: BoundaryTransform = {
    ...doubleConsonant, name: "double-voiceless-s", match: oneVowelThen("s"), boundarySyllable: stressedShortThen("s"),
  };
  const hardCToCk: BoundaryTransform = {
    ...doubleConsonant, name: "hard-c-to-ck", match: oneVowelThen("c"), replace: "$&k", boundarySyllable: stressedShortThen("k"),
  };
  const hardCToCkBeforeSoft: BoundaryTransform = {
    name: "hard-c-to-ck-before-soft",
    match: oneVowelThen("c"),
    replace: "$&k",
    blockedBy: ["drop-silent-e", "merge-vowel-e"],
    affixMatch: /^[eiy]/i,
    boundarySyllable: [{ nucleus: { sounds: [...doublingVowels, "ə"] }, coda: { sounds: ["k"] } }],
  };
  return {
    doubleConsonant,
    /** Rebuttal and glottal, but medal and petal. Before r the letter stays single: choral. */
    doubleBeforeAl: { ...doubleConsonant, name: "double-before-al", match: oneVowelThen("(?<!e)[dt]|[bfglmnp]") },
    doubleVoicelessS,
    voicedSToZz: { ...doubleVoicelessS, name: "voiced-s-to-zz", replace: "$1$2zz", boundarySyllable: stressedShortThen("z") },
    hardCToCk,
    unstressedIcToIck: { ...hardCToCk, name: "unstressed-ic-to-ick", match: /[^aeiou]ic$/i, boundarySyllable: WEAK_IC },
    hardCToCkBeforeSoft,
    hardCToKBeforeSoft: {
      ...hardCToCkBeforeSoft, name: "hard-c-to-k-before-soft", match: /c$/i, replace: "k", boundarySyllable: [{ coda: { sounds: ["k"] } }],
    },
  } satisfies Record<string, BoundaryTransform>;
}

/** Spelling rules where a suffix joins, in the order they apply. */
const suffixSpelling = (short: ReturnType<typeof shortVowelSpelling>) => ({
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
  "double-consonant": { rule: short.doubleConsonant, affixes: STARTS_WITH_VOWEL },
  "double-before-al": { rule: short.doubleBeforeAl, affixes: /^al$/ },
  "double-voiceless-s": { rule: short.doubleVoicelessS, affixes: STARTS_WITH_VOWEL },
  "voiced-s-to-zz": { rule: short.voicedSToZz, affixes: STARTS_WITH_VOWEL },
  "hard-c-to-ck": { rule: short.hardCToCk, affixes: STARTS_WITH_VOWEL },
  "unstressed-ic-to-ick": { rule: short.unstressedIcToIck, affixes: STARTS_WITH_VOWEL },
  "hard-c-to-ck-before-soft": { rule: short.hardCToCkBeforeSoft, affixes: STARTS_WITH_VOWEL },
  "hard-c-to-k-before-soft": { rule: short.hardCToKBeforeSoft, affixes: STARTS_WITH_VOWEL },
  "collapse-ff": collapseDoubleBefore("f"),
  "collapse-ll": collapseDoubleBefore("l"),
  "collapse-mm": collapseDoubleBefore("m"),
  "collapse-nn": collapseDoubleBefore("n"),
  "collapse-ss": collapseDoubleBefore("s"),
  "single-before-sion": { rule: { name: "single-before-sion", match: /([nl])\1$/i, replace: "$1" } },
}) satisfies Record<string, FamilySpellingRule>;

type SuffixSpelling = keyof ReturnType<typeof suffixSpelling>;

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

const suffixSounds = ({ lotVowel }: EnglishVariety) => ({
  "soften-k": SOFTEN_K,
  /** Before most suffixes only a weak -ic softens: criticize, but monarchist. */
  "soften-weak-ic": { ...SOFTEN_K, name: "ic-velar-softening", boundarySyllable: WEAK_IC },
  "shorten-igh": shortenVowel("ity-diphthong-flattening", "aɪ", "igh|ig(?=n)|ie|ei|i", "ɪ", "i"),
  "shorten-ay": shortenVowel("ity-shorten-ay", "eɪ", "[ae]igh|eig(?=n)|ai|ay|ei|a", "æ", "a"),
  "shorten-ee": shortenVowel("ity-shorten-ee", "i:", "ee|ea|ie|ei|ey|e|i|y", "ɛ", "e"),
  "shorten-oh": shortenVowel("ity-shorten-oh", "əʊ", "ough|eau|oa|ow|oe|ou|oh|au|o", lotVowel, "o"),
}) satisfies Record<string, MorphophonemicRule>;

const suffixFamilies = ({ rhoticVowels }: EnglishVariety) => ({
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
    hostCondition: [{ coda: {} }, ...(rhoticVowels.length ? [{ nucleus: { sounds: rhoticVowels } }] : [])],
    spelling: ["le-to-ul", ...FINAL_E, "y-to-i", ...HARD_C_BEFORE_SOFT],
  },
}) satisfies Record<string, AffixFamily<SuffixSpelling>>;

type EnglishSuffix = FamilyAffix<
  keyof ReturnType<typeof suffixFamilies>, SuffixSpelling, keyof ReturnType<typeof suffixSounds>
>;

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

type OpenFinalChoice = OpenFinalNucleusReplacement["replacements"][number];

const erChoice = ([vowel, ...coda]: EnglishVariety["weakEr"], weight: number): OpenFinalChoice =>
  coda.length ? [vowel, weight, coda] : [vowel, weight];

/** Swap a weak "uh" or an open "ah" that ends the root before a suffix that starts with a vowel. */
function replaceOpenFinal({ stressedEr }: EnglishVariety, weak: OpenFinalChoice[]): OpenFinalNucleusReplacement[] {
  return [
    { sources: ["ə", "ɑ"], stress: ["unstressed"], replacements: weak },
    {
      sources: ["ɑ"], stress: ["primary", "secondary"],
      replacements: [["i:", 35], ["eɪ", 25], ["u", 20], ["ɔ", 10], erChoice(stressedEr, 10)],
    },
  ];
}

/** The prefixes and suffixes of one variety, each as common as its dictionary makes it. */
export function englishMorphology(variety: EnglishVariety): MorphologyConfig {
  const { lexicon, longVowels, rhoticVowels, weakEr, fullAryOry, izeSpelling } = variety;
  const frequencies: Record<string, number> = { ...lexicon.affixFrequencies };
  const secondSuffixes: Record<string, Record<string, number>> = {};
  for (const [first, seconds] of Object.entries(variety.stackedSuffixes?.pairs ?? {})) {
    for (const count of Object.values(seconds)) frequencies[first] += count;
    secondSuffixes[first] = Object.fromEntries(Object.entries(seconds).map(([second, count]) => [second, count / frequencies[first]]));
  }
  const byRootSyllables = Object.fromEntries(Object.entries(lexicon.templates).map(([syllables, counts]) =>
    [syllables, { ...counts, suffixed: counts.suffixed + (variety.stackedSuffixes?.rootSyllables[syllables] ?? 0) }]));
  const unused = new Set(Object.keys(frequencies));
  function withLexiconFrequencies<T extends Pick<Affix, "type" | "written">>(affixes: T[]): (T & Pick<Affix, "frequency">)[] {
    return affixes.map((affix) => {
      if (!Object.hasOwn(frequencies, affix.written)) {
        throw new Error(`Missing measured lexicon frequency for ${affix.type} "${affix.written}"`);
      }
      unused.delete(affix.written);
      return { ...affix, frequency: frequencies[affix.written] };
    });
  }

  const weight: SyllableWeight = { longVowels, ...(rhoticVowels.length ? { rhoticVowels } : {}) };
  const beforeErEst = replaceOpenFinal(variety, [["i:", 85], erChoice(weakEr, 15)]);
  /** The weak "er" of letter, after the consonants that start its syllable. */
  const weakErAfter = (...onset: string[]): AffixSyllable => ({ onset, nucleus: [weakEr[0]], coda: weakEr.slice(1) });
  const finalEe: AffixSyllable = { onset: [], nucleus: ["i:"], coda: [] };
  const weakEry = { phonemes: [...weakEr, "i:"], syllables: [weakErAfter(), finalEe], syllableCount: 2 };
  /** -ary or -ory. A full vowel still weakens after a stressed syllable. */
  const aryOry = (vowel: string): Pick<Affix, "phonemes" | "syllables" | "syllableCount" | "allomorphs"> => fullAryOry ? {
    phonemes: [vowel, "r", "i:"],
    syllables: [{ onset: [], nucleus: [vowel], coda: ["r"], stress: "secondary" }, finalEe],
    syllableCount: 2,
    allomorphs: [{ boundarySyllable: { stress: ["primary", "secondary"] }, ...weakEry }],
  } : weakEry;

  const prefixes = withLexiconFrequencies<Omit<Affix, "frequency">>([
    { type: "prefix", written: "un", phonemes: ["ʌ", "n"], syllables: [{ onset: [], nucleus: ["ʌ"], coda: ["n"] }], syllableCount: 1, stressEffect: "secondary" },
    { type: "prefix", written: "re", phonemes: ["r", "ɪ"], syllables: [{ onset: ["r"], nucleus: ["ɪ"], coda: [] }], syllableCount: 1, stressEffect: "secondary" },
    { type: "prefix", written: "dis", phonemes: ["d", "ɪ", "s"], syllables: [{ onset: ["d"], nucleus: ["ɪ"], coda: ["s"] }], syllableCount: 1, stressEffect: "secondary" },
    { type: "prefix", written: "pre", phonemes: ["p", "r", "i:"], syllables: [{ onset: ["p", "r"], nucleus: ["i:"], coda: [] }], syllableCount: 1, stressEffect: "secondary" },
    { type: "prefix", written: "over", phonemes: ["əʊ", "v", ...weakEr], syllables: [{ onset: [], nucleus: ["əʊ"], coda: [] }, weakErAfter("v")], syllableCount: 2, stressEffect: "primary" },
    { type: "prefix", written: "out", phonemes: ["aʊ", "t"], syllables: [{ onset: [], nucleus: ["aʊ"], coda: ["t"] }], syllableCount: 1, stressEffect: "primary" },
    { type: "prefix", written: "mis", phonemes: ["m", "ɪ", "s"], syllables: [{ onset: ["m"], nucleus: ["ɪ"], coda: ["s"] }], syllableCount: 1, stressEffect: "secondary" },
    { type: "prefix", written: "in", phonemes: ["ɪ", "n"], syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["n"] }], syllableCount: 1, stressEffect: "secondary", allomorphs: [{ phonologicalCondition: { position: "following", place: ["bilabial"] }, phonemes: ["ɪ", "m"], syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["m"] }], syllableCount: 1, written: "im" }] },
  ]);
  const families = suffixFamilies(variety);
  const ownSpelling = variety.suffixSpelling ?? {};
  const withOwnSpelling = (family: AffixFamily<SuffixSpelling>): AffixFamily<string> =>
    ({ ...family, spelling: [...family.spelling, ...Object.keys(ownSpelling)] });
  const suffixes = expandAffixes<keyof typeof families, string, keyof ReturnType<typeof suffixSounds>>(
    {
      spelling: { ...suffixSpelling(shortVowelSpelling(variety)), ...ownSpelling },
      sounds: suffixSounds(variety),
      families: { native: withOwnSpelling(families.native), latin: withOwnSpelling(families.latin) },
    },
    withLexiconFrequencies<Omit<EnglishSuffix, "frequency">>([
      { type: "suffix", family: "native", written: "ing", phonemes: ["ɪ", "ŋ"], syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["ŋ"] }], syllableCount: 1, openFinalNucleusReplacements: replaceOpenFinal(variety, [erChoice(weakEr, 70), ["i:", 30]]) },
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
        openFinalNucleusReplacements: replaceOpenFinal(variety, [["i:", 63], erChoice(weakEr, 37)]),
        allomorphs: [
          { phonologicalCondition: { position: "preceding", voiced: false }, phonemes: ["t"], syllables: [], syllableCount: 0 },
          { phonologicalCondition: { position: "preceding", voiced: true }, phonemes: ["d"], syllables: [], syllableCount: 0 },
          { phonologicalCondition: { position: "preceding", manner: ["stop"], place: ["alveolar"] }, phonemes: ["ɪ", "d"], syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["d"] }], syllableCount: 1, written: "ed" },
        ],
      },
      { type: "suffix", family: "native", written: "ness", phonemes: ["n", "ə", "s"], syllables: [{ onset: ["n"], nucleus: ["ə"], coda: ["s"] }], syllableCount: 1 },
      { type: "suffix", family: "native", written: "er", phonemes: [...weakEr], syllables: [weakErAfter()], syllableCount: 1, openFinalNucleusReplacements: beforeErEst },
      { type: "suffix", family: "native", written: "est", phonemes: ["ɪ", "s", "t"], syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["s", "t"] }], syllableCount: 1, openFinalNucleusReplacements: beforeErEst },
      { type: "suffix", family: "native", written: "ment", phonemes: ["m", "ə", "n", "t"], syllables: [{ onset: ["m"], nucleus: ["ə"], coda: ["n", "t"] }], syllableCount: 1 },
      { type: "suffix", family: "native", written: "able", phonemes: ["ə", "b", "ə", "l"], syllables: [{ onset: [], nucleus: ["ə"], coda: [] }, { onset: ["b"], nucleus: ["ə"], coda: ["l"] }], syllableCount: 2, withoutSpelling: ["unstressed-ic-to-ick", ...HARD_C_BEFORE_SOFT], openFinalNucleusReplacements: replaceOpenFinal(variety, [erChoice(weakEr, 58), ["i:", 42]]) },
      { type: "suffix", family: "native", written: "ful", phonemes: ["f", "ə", "l"], syllables: [{ onset: ["f"], nucleus: ["ə"], coda: ["l"] }], syllableCount: 1 },
      { type: "suffix", family: "native", written: "less", phonemes: ["l", "ə", "s"], syllables: [{ onset: ["l"], nucleus: ["ə"], coda: ["s"] }], syllableCount: 1 },
      { type: "suffix", family: "latin", written: "ous", phonemes: ["ə", "s"], syllables: [{ onset: [], nucleus: ["ə"], coda: ["s"] }], syllableCount: 1, skipLightSyllable: weight },
      { type: "suffix", family: "latin", written: "ive", phonemes: ["ɪ", "v"], syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["v"] }], syllableCount: 1 },
      { type: "suffix", family: "latin", written: "al", stressedNucleus: "æ", spelling: ["le-to-ul", ...FINAL_E, "y-to-i", ...HARD_C_BEFORE_SOFT, "double-before-al", "double-voiceless-s"], phonemes: ["ə", "l"], syllables: [{ onset: [], nucleus: ["ə"], coda: ["l"] }], syllableCount: 1, skipLightSyllable: weight },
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
      { type: "suffix", family: "latin", written: izeSpelling, phonemes: ["aɪ", "z"], syllables: [{ onset: [], nucleus: ["aɪ"], coda: ["z"] }], syllableCount: 1, stressEffect: "none", sounds: ["soften-weak-ic"] },
      { type: "suffix", family: "latin", written: "ism", phonemes: ["ɪ", "z", "ə", "m"], syllables: [{ onset: [], nucleus: ["ɪ"], coda: ["z"] }, { onset: [], nucleus: ["ə"], coda: ["m"] }], syllableCount: 2, stressEffect: "none", spelling: DROP_E_BEFORE_I, sounds: ["soften-weak-ic"] },
      { type: "suffix", family: "latin", written: "ary", ...aryOry("ɛ"), stressEffect: "none", pullDistantStress: { beyond: 2, weight } },
      { type: "suffix", family: "latin", written: "ory", ...aryOry("ɔ"), stressEffect: "none", pullDistantStress: { beyond: 2, weight } },
      // Spelled like -er: robbery, mockery.
      { type: "suffix", family: "native", hostCondition: families.latin.hostCondition, written: "ery", ...weakEry, openFinalNucleusReplacements: beforeErEst },
      { type: "suffix", family: "latin", written: "ian", phonemes: ["i:", "ə", "n"], syllables: [{ onset: [], nucleus: ["i:"], coda: [] }, { onset: [], nucleus: ["ə"], coda: ["n"] }], syllableCount: 2, spelling: DROP_E_BEFORE_I },
      { type: "suffix", family: "latin", written: "ial", phonemes: ["i:", "ə", "l"], syllables: [{ onset: [], nucleus: ["i:"], coda: [] }, { onset: [], nucleus: ["ə"], coda: ["l"] }], syllableCount: 2, spelling: DROP_E_BEFORE_I },
    ]).flatMap((suffix) => suffix.written === "tion" ? nominalizations(suffix) : [suffix]),
  );
  if (unused.size > 0) throw new Error(`Unknown measured lexicon affixes: ${[...unused].join(", ")}`);

  const templates = { bare: 0, suffixed: 0, prefixed: 0, both: 0 };
  for (const counts of Object.values(byRootSyllables)) {
    for (const template of ["bare", "suffixed", "prefixed", "both"] as const) templates[template] += counts[template];
  }
  return {
    enabled: true,
    // Choose each suffix by the root's length and ending, from dictionary
    // counts (docs/fitted-suffixes.md). A lexicon's root lengths are solved
    // with this choice on, so solve them again when it changes. Frozen, because
    // the table is too large to copy for every config and generator.
    fittedSuffixes: freezeSettings({ ...variety.fittedSuffixes, ...(variety.stackedSuffixes && { balance: variety.stackedSuffixes.balance }) }),
    ...(variety.stackedSuffixes && { secondSuffixes }),
    boundaryPolicy: {
      enablePrefixRootFallback: false,
      enableRootSuffixFallback: false,
      fallbackBridgeOnsets: defaultFallbackBridgeOnsets(),
    },
    morphophonemicPolicy: { preserveClusterLegality: true },
    prefixes,
    suffixes,
    templateWeights: { ...templates, byRootSyllables },
  };
}
