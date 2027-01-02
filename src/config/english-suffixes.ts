/** The affixes varieties of English share, and the sound and spelling rules where one joins a root. */
import type { EnglishVariety } from "./english-variety.js";
import type {
  Affix, AffixForm, AffixSyllable, Allomorph, BoundaryTransform, MorphologyConfig, OpenFinalNucleusReplacement, SoundRule, StressEffect, SyllableCondition, TemplateWeights,
} from "./language.js";

// ---------------------------------------------------------------------------
// Spelling
// ---------------------------------------------------------------------------

/** A spelling change, and the suffixes it happens before. */
export type SpellingRule = readonly [suffixes: string, rule: BoundaryTransform];

/** Join any root and leave its stress alone: walking, robbery. */
const NATIVE = "ing ed er est ery able";
/** From Latin and French: parental, publicity. */
const LATIN = "ation ution ous ive al ity ize ise ary ory";
/** Like `LATIN`, but the e of -re stays: *ogre*, *ogrism*. */
const LATIN_I = "ition ist ism ian ial";
/** Suffixes that start with a letter that softens a c or g. */
const SOFTENING = "ing ed er est ery ition ive ity ist ize ise ism ian ial";
const CONSONANT = "ly ness ment ful less";

/** A root ending in one vowel letter and then `last`. The u of "qu" is not a vowel letter: quitting. */
const oneVowelThen = (last: string) => new RegExp(`(^|[^aeiou]|qu)([aeiou])(${last})$`, "i");
const endsIn = (...sounds: string[]): readonly SyllableCondition[] => [{ coda: { sounds } }];
const WEAK_IC: readonly SyllableCondition[] = [{ stress: ["unstressed"], nucleus: { sounds: ["ɪ"] }, coda: { sounds: ["k"] } }];
/** A consonant and "le" for a final "uhl" sound: fable, gentle. */
const FINAL_LE = { match: /([^aeiouyl])le$/i, boundarySyllable: [{ nucleus: { sounds: ["ə"] }, coda: { sounds: ["l"] } }] };

/** In the order they apply. */
function spellingRules({ doublingVowels, rhoticVowels, suffixSpelling = [] }: EnglishVariety): readonly SpellingRule[] {
  const stressedShort = (coda?: string): readonly SyllableCondition[] => [
    { stress: ["primary"], nucleus: { sounds: [...doublingVowels, ...rhoticVowels] }, ...(coda && { coda: { sounds: [coda] } }) },
    { stress: ["secondary"], nucleus: { sounds: doublingVowels }, ...(coda && { coda: { sounds: [coda] } }) },
  ];
  const keptE = { blockedBy: ["drop-silent-e"] };
  return [
    // Dropping the e would strand the l: fable, fabulous.
    ["al ous", { name: "le-to-ul", ...FINAL_LE, replace: "$1ul" }],
    ["ly", { name: "drop-le", ...FINAL_LE, replace: "$1" }],
    // Basic, basically. English makes one exception: publicly.
    ["ly", { name: "ic-to-ical", match: /ic$/i, replace: "ical", boundarySyllable: WEAK_IC }],
    [`${NATIVE} ${LATIN} ${LATIN_I} tion sion`, { name: "drop-silent-e", match: /e$/i, replace: "", finalE: ["silent"] }],
    [SOFTENING, { name: "drop-silent-e", match: /e$/i, replace: "", finalE: ["softening"] }],
    ["ed er est ery", { name: "merge-vowel-e", match: /e$/i, replace: "", finalE: ["vowel"] }],
    [`${NATIVE} ${LATIN}`, { name: "rhotic-re-to-er", match: /re$/i, replace: "er", finalE: ["rhotic"] }],
    ["tion", { name: "k-before-tion", match: /(?:ck|ch|qu|kh|k)$/i, replace: "c", boundarySyllable: endsIn("k") }],
    ["tion", { name: "pp-before-tion", match: /pp$/i, replace: "p" }],
    // A stressed "eye" keeps its y before a consonant: shyness, but shied.
    [CONSONANT, { name: "keep-y", match: /y$/i, replace: "y", boundarySyllable: [{ stress: ["primary", "secondary"], nucleus: { sounds: ["aɪ"] } }] }],
    // English keeps the y before i: carrying, but carried.
    [`${CONSONANT} ed er est ery able ation ution ous al ary ory`, { name: "y-to-i", match: /([^aeiou])y$/i, replace: "$1i", blockedBy: ["keep-y"] }],
    ["s", { name: "y-to-i", match: /([^aeiou])y$/i, replace: "$1i", affixWritten: "es" }],
    ["s", {
      name: "drop-silent-e", match: /([b-df-hj-np-tv-z])e$/i, replace: "$1", boundarySyllable: [{ coda: { manner: ["sibilant", "affricate"] } }],
    }],
    [NATIVE, { name: "double-consonant", match: oneVowelThen("[bdfglmnprtz]"), replace: "$1$2$3$3", ...keptE, boundarySyllable: stressedShort() }],
    // Rebuttal and glottal, but medal and petal. Before r the letter stays single: choral.
    ["al", { name: "double-before-al", match: oneVowelThen("(?<!e)[dt]|[bfglmnp]"), replace: "$1$2$3$3", ...keptE, boundarySyllable: stressedShort() }],
    [`${NATIVE} al`, { name: "double-voiceless-s", match: oneVowelThen("s"), replace: "$1$2$3$3", ...keptE, boundarySyllable: stressedShort("s") }],
    [`${NATIVE} s`, { name: "voiced-s-to-zz", match: oneVowelThen("s"), replace: "$1$2zz", ...keptE, boundarySyllable: stressedShort("z") }],
    [NATIVE, { name: "hard-c-to-ck", match: oneVowelThen("c"), replace: "$&k", ...keptE, boundarySyllable: stressedShort("k") }],
    ["ing ed er est ery", { name: "unstressed-ic-to-ick", match: /[^aeiou]ic$/i, replace: "$&k", ...keptE, boundarySyllable: WEAK_IC }],
    [SOFTENING, {
      name: "hard-c-to-ck-before-soft", match: oneVowelThen("c"), replace: "$&k", blockedBy: ["drop-silent-e", "merge-vowel-e"],
      boundarySyllable: [{ nucleus: { sounds: [...doublingVowels, "ə"] }, coda: { sounds: ["k"] } }],
    }],
    [SOFTENING, { name: "hard-c-to-k-before-soft", match: /c$/i, replace: "k", blockedBy: ["drop-silent-e", "merge-vowel-e"], boundarySyllable: endsIn("k") }],
    ...([["ful", "f"], ["ly less", "l"], ["ment", "m"], ["ness", "n"], ["sion", "s"]] as const).map(([suffixes, letter]): SpellingRule =>
      [suffixes, { name: "collapse-triple-letter", match: new RegExp(`${letter}${letter}$`, "i"), replace: letter }]),
    ["sion", { name: "single-before-sion", match: /([nl])\1$/i, replace: "$1" }],
    ...suffixSpelling,
  ];
}

// ---------------------------------------------------------------------------
// Sounds
// ---------------------------------------------------------------------------

/** Keeps the root's c in writing: opaque, opacity. */
const SOFTEN_K: SoundRule = {
  name: "velar-softening", target: "edge", source: { voiced: false, manner: ["stop"], place: ["velar"] }, replaceSound: "s",
  writtenMatch: /(?:c?ke?|[ck]h|que?|c)$/i, writtenReplace: "c",
};
/** Before most suffixes only a weak -ic softens: criticize, but monarchist. */
const SOFTEN_WEAK_IC: readonly SoundRule[] = [{ ...SOFTEN_K, boundarySyllable: WEAK_IC }];

/** Shorten a root's last vowel, and write it with one letter: vain, vanity. */
const shortenVowel = (long: string, spellings: string, short: string, letter: string): SoundRule => ({
  name: `shorten-${letter}`, target: "nucleus", source: { sounds: [long] }, boundarySyllable: [{ coda: {} }], replaceSound: short,
  writtenMatch: new RegExp(`(?:${spellings})(?=[^aeiouy]+(?:u?e)?$)`, "i"), writtenReplace: letter,
});

/** Swap a weak "uh" or an open "ah" that ends the root before a suffix that starts with a vowel: how often "er" and "ee" take the place of a weak one. */
function openFinal({ weakEr, stressedEr }: EnglishVariety, weights: { er: number; ee: number }): readonly OpenFinalNucleusReplacement[] {
  const er = ([vowel, ...coda]: EnglishVariety["weakEr"], weight: number) => [vowel, weight, coda] as const;
  // The more common one comes first, which decides the seeds that get it.
  const weak = [er(weakEr, weights.er), ["i:", weights.ee] as const].sort((a, b) => b[1] - a[1]);
  return [
    { sources: ["ə", "ɑ"], stress: ["unstressed"], replacements: weak },
    { sources: ["ɑ"], stress: ["primary", "secondary"], replacements: [["i:", 35], ["eɪ", 25], ["u", 20], ["ɔ", 10], er(stressedEr, 10)] },
  ];
}

// ---------------------------------------------------------------------------
// Affixes
// ---------------------------------------------------------------------------

type Sounds = AffixForm["sounds"];
type OwnAffix = Omit<Affix, "frequency">;

/** An affix's sounds, with a space between them and a dot between its syllables. */
function syllables(list: string, vowels: ReadonlySet<string>, stress?: "secondary"): readonly AffixSyllable[] {
  return list.split(" . ").map((syllable, i) => {
    const sounds = syllable.split(" ");
    const at = sounds.findIndex((sound) => vowels.has(sound));
    return { onset: sounds.slice(0, at), nucleus: [sounds[at]], coda: sounds.slice(at + 1), ...(i === 0 && { stress }) };
  });
}

function ownAffixes(variety: EnglishVariety): { prefixes: OwnAffix[]; suffixes: OwnAffix[] } {
  const { longVowels, rhoticVowels } = variety;
  const vowels = new Set(variety.phonemes.flatMap(({ sound, nucleus }) => nucleus ? [sound] : []));
  const say = (list: string, stress?: "secondary") => syllables(list, vowels, stress);
  const er = variety.weakEr.join(" ");
  const weight = { longVowels, rhoticVowels };
  const rules = spellingRules(variety);
  const needsConsonant: readonly SyllableCondition[] = [{ coda: {} }, ...(rhoticVowels.length ? [{ nucleus: { sounds: rhoticVowels } }] : [])];

  const prefix = (written: string, sounds: string, kind: "primary" | "secondary", allomorphs?: readonly Allomorph[]): OwnAffix =>
    ({ written, sounds: say(sounds), stressEffect: { kind }, allomorphs });
  const suffix = (written: string, sounds: string | Sounds, stressEffect: StressEffect, own?: Partial<OwnAffix>): OwnAffix => ({
    written, sounds: typeof sounds === "string" ? say(sounds) : sounds, stressEffect,
    boundaryTransforms: rules.flatMap(([suffixes, rule]) => suffixes.split(" ").includes(written) ? [rule] : []), ...own,
  });
  const native = (written: string, sounds: string | Sounds, own?: Partial<OwnAffix>) => suffix(written, sounds, { kind: "none" }, own);
  const latin = (written: string, sounds: string, stressEffect: StressEffect, own?: Partial<OwnAffix>) =>
    suffix(written, sounds, stressEffect, { hostCondition: needsConsonant, ...own });
  const consonant = (sound: string): Sounds => ({ consonants: [sound] });
  const voiceless = { voiced: false };

  const pull: StressEffect = { kind: "attract-preceding" };
  const pullHeavy: StressEffect = { kind: "attract-preceding", skipLight: weight };
  const linked = (written: string, sounds: string) =>
    latin(written, sounds, { kind: "primary", clearBefore: true }, { hostGroup: "nominalization" });
  /** -ary or -ory. A full vowel still weakens after a stressed syllable. */
  const aryOry = (written: string, vowel: string): OwnAffix => latin(written, `${er} . i:`, { kind: "pull-distant", beyond: 2, weight }, variety.fullAryOry ? {
    sounds: say(`${vowel} r . i:`, "secondary"),
    allomorphs: [{ written, sounds: say(`${er} . i:`), syllable: { stress: ["primary", "secondary"] } }],
  } : {});
  const beforeEr = { openFinalNucleusReplacements: openFinal(variety, { er: 15, ee: 85 }) };

  return {
    prefixes: [
      prefix("un", "ʌ n", "secondary"),
      prefix("re", "r ɪ", "secondary"),
      prefix("dis", "d ɪ s", "secondary"),
      prefix("pre", "p r i:", "secondary"),
      prefix("over", `əʊ . v ${er}`, "primary"),
      prefix("out", "aʊ t", "primary"),
      prefix("mis", "m ɪ s", "secondary"),
      prefix("in", "ɪ n", "secondary", [{ written: "im", sounds: say("ɪ m"), neighbor: { place: ["bilabial"] } }]),
    ],
    suffixes: [
      native("ing", "ɪ ŋ", { openFinalNucleusReplacements: openFinal(variety, { er: 70, ee: 30 }) }),
      latin("tion", "ʃ ə n", pull, { hostGroup: "nominalization", hostCondition: endsIn("k", "p") }),
      linked("ation", "eɪ . ʃ ə n"),
      linked("ition", "ɪ . ʃ ə n"),
      linked("ution", "u . ʃ ə n"),
      latin("sion", "ʃ ə n", pull, { hostGroup: "nominalization", hostCondition: endsIn("n", "l") }),
      native("ly", "l i:"),
      native("ed", consonant("d"), {
        openFinalNucleusReplacements: openFinal(variety, { er: 37, ee: 63 }),
        allomorphs: [
          { written: "ed", sounds: say("ɪ d"), neighbor: { manner: ["stop"], place: ["alveolar"] } },
          { written: "ed", sounds: consonant("t"), neighbor: voiceless },
        ],
      }),
      native("ness", "n ə s"),
      native("er", er, beforeEr),
      native("est", "ɪ s t", beforeEr),
      native("ment", "m ə n t"),
      native("able", "ə . b ə l", { openFinalNucleusReplacements: openFinal(variety, { er: 58, ee: 42 }) }),
      native("ful", "f ə l"),
      native("less", "l ə s"),
      latin("ous", "ə s", pullHeavy),
      latin("ive", "ɪ v", pull),
      latin("al", "ə l", pullHeavy, { stressedNucleus: "æ" }),
      latin("ity", "ɪ . t i:", pull, {
        soundRules: [
          SOFTEN_K,
          shortenVowel("aɪ", "igh|ig(?=n)|ie|ei|i", "ɪ", "i"),
          shortenVowel("eɪ", "[ae]igh|eig(?=n)|ai|ay|ei|a", "æ", "a"),
          shortenVowel("i:", "ee|ea|ie|ei|ey|e|i|y", "ɛ", "e"),
          shortenVowel("əʊ", "ough|eau|oa|ow|oe|ou|oh|au|o", variety.lotVowel, "o"),
        ],
      }),
      native("s", consonant("z"), {
        allomorphs: [
          { written: "es", sounds: say("ɪ z"), neighbor: { manner: ["sibilant", "affricate"] } },
          { written: "s", sounds: consonant("s"), neighbor: voiceless },
        ],
      }),
      latin("ist", "ɪ s t", { kind: "none" }, { soundRules: SOFTEN_WEAK_IC }),
      latin(variety.izeSpelling, "aɪ z", { kind: "none" }, { soundRules: SOFTEN_WEAK_IC }),
      latin("ism", "ɪ z . ə m", { kind: "none" }, { soundRules: SOFTEN_WEAK_IC }),
      aryOry("ary", "ɛ"),
      aryOry("ory", "ɔ"),
      latin("ery", `${er} . i:`, { kind: "none" }, beforeEr),
      latin("ian", "i: . ə n", pull),
      latin("ial", "i: . ə l", pull),
    ],
  };
}

// ---------------------------------------------------------------------------
// How common each affix is
// ---------------------------------------------------------------------------

/** How many dictionary words the three linked forms of -tion are in. Together they take a tenth of its share. */
const LINKED_TION = { ation: 731, ition: 61, ution: 31 };

/** Dictionary words with each affix, and the chance that each suffix takes a second one. */
function countAffixes({ lexicon, stackedSuffixes }: EnglishVariety) {
  const counts: Record<string, number> = { ...lexicon.affixFrequencies };
  const secondSuffixes: Record<string, Record<string, number>> = {};
  for (const [first, seconds] of Object.entries(stackedSuffixes?.pairs ?? {})) {
    for (const count of Object.values(seconds)) counts[first] += count;
    secondSuffixes[first] = Object.fromEntries(Object.entries(seconds).map(([second, count]) => [second, count / counts[first]]));
  }
  const linked = counts.tion / 10;
  counts.tion -= linked;
  for (const [written, count] of Object.entries(LINKED_TION)) counts[written] = linked * count / (731 + 61 + 31);
  return { counts, secondSuffixes: stackedSuffixes && secondSuffixes };
}

/** The prefixes and suffixes of one variety, each as common as its dictionary makes it. */
export function englishMorphology(variety: EnglishVariety): MorphologyConfig {
  const { lexicon, stackedSuffixes, fittedSuffixes } = variety;
  const { counts, secondSuffixes } = countAffixes(variety);
  const { prefixes, suffixes } = ownAffixes(variety);
  const withFrequency = (affixes: readonly OwnAffix[]): readonly Affix[] => affixes.map((affix) => ({ ...affix, frequency: counts[affix.written] }));
  const templates = Object.entries(lexicon.templates).map(([syllableCount, weights]): [string, TemplateWeights] =>
    [syllableCount, { ...weights, suffixed: weights.suffixed + (stackedSuffixes?.rootSyllables[syllableCount] ?? 0) }]);
  const total = (template: keyof TemplateWeights) => templates.reduce((sum, [, weights]) => sum + weights[template], 0);
  return {
    prefixes: withFrequency(prefixes),
    suffixes: withFrequency(suffixes),
    // Dictionary counts choose each suffix by the root's length and ending (docs/fitted-suffixes.md).
    // A lexicon's root lengths are solved with this choice on, so solve them again when it changes.
    fittedSuffixes: stackedSuffixes ? { ...fittedSuffixes, balance: stackedSuffixes.balance } : fittedSuffixes,
    secondSuffixes,
    templateWeights: { bare: total("bare"), suffixed: total("suffixed"), prefixed: total("prefixed"), both: total("both") },
    templateWeightsByRootSyllables: Object.fromEntries(templates),
  };
}
