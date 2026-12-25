import soundTables from "./data/british/e2-engine-tables-v2.json" with { type: "json" };
import pairBigrams from "./data/british/fitted-pair-bigram-v2.json" with { type: "json" };
import pairJoins from "./data/british/fitted-pair-join-v1.json" with { type: "json" };
import pairTrigrams from "./data/british/fitted-pair-trigram-v2.json" with { type: "json" };
import stressTable from "./data/british/fitted-stress-v1.json" with { type: "json" };
import suffixCounts from "./data/british/fitted-suffixes-v1.json" with { type: "json" };
import { lexiconReference } from "./data/british/lexicon-reference.js";
import type { FittedEngineTables } from "../core/engines/fitted-data.js";
import type { FittedStressTable } from "../core/fitted-stress-data.js";
import type { FittedSpellings } from "../core/writers/fitted-tables.js";
import { britishVowels } from "../elements/british-vowels.js";
import { englishConsonants, englishInventory } from "../elements/english-inventory.js";
import { englishVariety } from "./english-variety.js";
import type { BoundarySyllableCondition, BoundaryTransform, LanguageConfig } from "./language.js";

/** One letter spells each of these, unlike the long vowels of *bee* and *day*. */
const SHORT = ["ɪ", "ɛ", "æ", "ʌ", "ʊ", "ɒ"];
/** The vowels of *near*, *square*, *cure* and *nurse*, which stand only before an "r". */
const BEFORE_R = ["ɪə", "ɛə", "ʊə", "ɜ"];
/**
 * Doubles the l of *travel*. *Docile* keeps a single l, because it has just
 * lost a silent e, and so does any word in -eal: *realest*.
 */
const DOUBLE_WEAK_L: BoundaryTransform = {
  name: "double-weak-l",
  match: /([eiou]|(?<!e)a)l$/i,
  replace: "$1ll",
  blockedBy: ["drop-silent-e"],
  boundarySyllable: [{ stress: ["unstressed"], nucleus: { sounds: ["ə", "ɪ"] }, coda: { sounds: ["l"] } }],
};
const WEAK_ER: readonly BoundarySyllableCondition[] = [{ stress: ["unstressed"], nucleus: { sounds: ["ə"] }, coda: { sounds: ["r"] } }];
const ALL_BUT_R = englishConsonants.map(({ sound }) => sound).filter((sound) => sound !== "r");

/**
 * British English: British spelling and a Southern British accent.
 *
 * ```ts
 * import { createGenerator } from "@unglish/word-generator";
 * import { britishEnglishConfig } from "@unglish/word-generator/british-english";
 *
 * const { generateWord } = createGenerator(britishEnglishConfig);
 * ```
 */
export const britishEnglishConfig: LanguageConfig = englishVariety({
  id: "en-GB",
  name: "British English",

  ...englishInventory(britishVowels),
  // One letter can also write the vowels of star, war and prefer.
  doublingVowels: [...SHORT, "ɑ", "ɔ", "ɜ"],
  checkedVowels: [...SHORT, ...BEFORE_R],
  longVowels: ["i:", "u", "eɪ", "aɪ", "əʊ", "aʊ", "ɔɪ", "ɑ", "ɔ", ...BEFORE_R],
  rhoticVowels: [],
  weakEr: ["ə", "r"],
  stressedEr: ["ɜ", "r"],
  lotVowel: "ɒ",
  cureVowel: "ʊə",

  yOnsets: [
    // Cute, few, music, pure, huge, beauty and view.
    ...["k", "f", "m", "p", "h", "b", "v"].map((consonant) => [consonant, "j"]),
    // Tune, due, new, value and assume.
    ...["t", "d", "n", "l", "s"].map((consonant) => [consonant, "j"]),
    // Stew and spew.
    ["s", "t", "j"], ["s", "p", "j"],
  ],
  bannedRimes: [
    // A short vowel lengthened before an "r" that speakers later dropped: car, north, nurse.
    { nucleus: SHORT, coda: ["r"] },
    { nucleus: BEFORE_R, coda: ALL_BUT_R, followingOnset: true },
  ],
  // American English has these sounds after "er", which is one vowel there: perhaps, worthy and version.
  allowedJoins: [["r", "h"], ["r", "ð"]],
  ownCodas: [["r", "ʒ"]],
  medialOnsetDrops: [{ onset: "h", afterOpen: ["ʌ", "ʊ", "ɒ"] }],
  // The dictionary form already has the weak vowels that speakers use.
  vowelReduction: [],
  prevocalicOnly: ["r"],

  fullAryOry: false,
  izeSpelling: "ise",
  suffixSpelling: {
    // Travelling, dialled and jewellery, but finalist and specialise.
    "double-weak-l": { rule: DOUBLE_WEAK_L, affixes: /^(?:ing|ed|er|est|able|ery)$/ },
    // Marvellous and libellous, but scandalous and perilous.
    "double-weak-el": { rule: { ...DOUBLE_WEAK_L, name: "double-weak-el", match: /(e)l$/i }, affixes: /^ous$/ },
    // Humorous, vaporise and honorary, but colourful and favourable.
    "our-to-or": { rule: { name: "our-to-or", match: /our$/i, replace: "or", boundarySyllable: WEAK_ER }, affixes: /^(?:ous|ise|ary)$/ },
    // Skilful and instalment.
    "single-l": { rule: { name: "single-l", match: /ll$/i, replace: "l" }, affixes: /^(?:ful|ment)$/ },
  },
  // Shares are counts among the 20,848 fitted roots that spell the first sound on its own.
  initialSpellings: [
    { letters: "gn", sound: "n", mostShare: { longer: 3 / 417 } },
    { letters: "kh", sound: "k", avoid: ["ch"], mostShare: { oneSyllable: 1 / 289, longer: 2 / 1720 } },
    { letters: "pf", sound: "f" },
    { letters: "ph", sound: "f", mostShare: { oneSyllable: 7 / 222 } },
  ],

  lexicon: lexiconReference,
  fittedRoots: soundTables as FittedEngineTables,
  fittedSpellings: { bigrams: pairBigrams, trigrams: pairTrigrams, joins: pairJoins } as FittedSpellings,
  fittedStress: stressTable as unknown as FittedStressTable,
  fittedSuffixes: suffixCounts,
});
