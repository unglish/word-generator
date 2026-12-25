import soundTables from "./data/american/e2-engine-tables-v2.json" with { type: "json" };
import pairBigrams from "./data/american/fitted-pair-bigram-v2.json" with { type: "json" };
import pairJoins from "./data/american/fitted-pair-join-v1.json" with { type: "json" };
import pairTrigrams from "./data/american/fitted-pair-trigram-v2.json" with { type: "json" };
import stressTable from "./data/american/fitted-stress-v1.json" with { type: "json" };
import suffixCounts from "./data/american/fitted-suffixes-v1.json" with { type: "json" };
import stackedSuffixes from "./data/american/stacked-suffixes-v1.json" with { type: "json" };
import { lexiconReference } from "./data/american/lexicon-reference.js";
import { configSections } from "../core/config-sections.js";
import type { FittedEngineTables } from "../core/engines/fitted-data.js";
import type { FittedStressTable } from "../core/fitted-stress-data.js";
import type { FittedSpellings } from "../core/writers/fitted-tables.js";
import { FULL_SHORT_NUCLEI, phonemeMaps, phonemes } from "../elements/phonemes.js";
import { englishVariety, type EnglishVariety, type StackedSuffixes } from "./english-variety.js";
import type { LanguageConfig } from "./language.js";

export const americanEnglish: EnglishVariety = {
  id: "en",
  name: "English",

  phonemes,
  phonemeMaps,
  doublingVowels: [...FULL_SHORT_NUCLEI],
  checkedVowels: ["ɪ", "ɛ", "æ", "ʌ", "ʊ"],
  longVowels: ["i:", "u", "eɪ", "aɪ", "əʊ", "aʊ", "ɔɪ"],
  rhoticVowels: ["ɚ"],
  weakEr: ["ɚ"],
  stressedEr: ["ɚ"],
  lotVowel: "ɑ",
  cureVowel: "ɚ",

  // Cute, few, music, pure, huge, beauty and view.
  yOnsets: ["k", "f", "m", "p", "h", "b", "v"].map((consonant) => [consonant, "j"]),
  bannedRimes: [
    { nucleus: ["ɚ", "ɜ"], coda: ["ŋ"] },
    // The rhotic vowels already carry the r-colouring. CMU has ER + R only
    // across affix and compound joins (overrule, interracial); inside a root
    // the /r/ merges into the vowel (stirring /ɚ ɪ ŋ/, furry /ɚ i/).
    { nucleus: ["ɚ"], coda: ["r"], followingOnset: true },
  ],
  // No dictionary root has an /h/ right after one of these vowels.
  medialOnsetDrops: [{ onset: "h", afterOpen: ["ʌ", "ʊ"] }],
  vowelReduction: [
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

  fullAryOry: true,
  izeSpelling: "ize",
  // Shares are counts among the 20,848 fitted roots that spell the first sound on its own (#619).
  initialSpellings: [
    { letters: "gn", sound: "n", mostShare: { longer: 3 / 444 } },
    { letters: "kh", sound: "k", avoid: ["ch"], mostShare: { oneSyllable: 1 / 290, longer: 2 / 1719 } },
    { letters: "pf", sound: "f" },
    { letters: "ph", sound: "f", mostShare: { oneSyllable: 7 / 222 } },
  ],
  fallbackSpellings: { "ɜ": "e" },

  lexicon: lexiconReference,
  fittedRoots: soundTables as FittedEngineTables,
  fittedSpellings: { bigrams: pairBigrams, trigrams: pairTrigrams, joins: pairJoins } as FittedSpellings,
  fittedStress: stressTable as unknown as FittedStressTable,
  fittedSuffixes: suffixCounts,
  stackedSuffixes: stackedSuffixes as StackedSuffixes,
};

/**
 * American English, the language of the package's `generateWord`. Consumed by {@link createGenerator}.
 */
export const englishConfig: LanguageConfig = englishVariety(americanEnglish);

/**
 * The built-in generator's own copy of these settings. It is made here because
 * a bundled app can edit `englishConfig` before it loads that generator.
 */
export const builtInEnglish = configSections(englishConfig);
