/**
 * English root data modules.
 *
 * Each export is one piece of English: an inventory's legality, its length
 * weights, its stress rules. The English language config assembles them.
 */
import soundTables from "./data/american/e2-engine-tables-v2.json" with { type: "json" };
import stressTable from "./data/american/fitted-stress-v1.json" with { type: "json" };
import { lexiconReference } from "./lexicon-reference.js";
import type { FittedEngineTables } from "../core/engines/fitted-data.js";
import type { FittedStressTable } from "../core/fitted-stress-data.js";
import {
  defaultFallbackBridgeOnsets,
  type BoundaryClusterConstraintRule,
  type ClusterConstraint,
  type ClusterLimits,
  type CodaConstraints,
  type FittedStressRules,
  type GenerationWeights,
  type HiatusPolicy,
  type LanguageConfig,
  type RootRepetitionPolicy,
  type SonorityConstraints,
  type SonorityHierarchy,
  type UnstressedRootNuclei,
} from "./language.js";
import {
  VOICED_BONUS,
  TENSE_BONUS,
  ONSET_LENGTH_MONOSYLLABIC,
  ONSET_LENGTH_FOLLOWING_NUCLEUS,
  ONSET_LENGTH_DEFAULT,
  ONSET_LENGTH_LONG,
  CODA_LENGTH_MONOSYLLABIC,
  CODA_LENGTH_MONOSYLLABIC_DEFAULT,
  CODA_ZERO_WEIGHT_END_OF_WORD,
  CODA_ZERO_WEIGHT_MID_WORD,
  CODA_LENGTH_POLYSYLLABIC_NONZERO,
  EQUAL_SONORITY_DROP_CHANCE,
  RISING_CODA_BOUNDARY_DROP_CHANCE,
} from "./weights.js";
import {
  sonorityToMannerOfArticulation,
  sonorityToPlaceOfArticulation,
} from "../elements/phonemes.js";

/** Longest English onset and coda before cluster limits apply. */
export const ENGLISH_MAX_ONSET_LENGTH = 3;
export const ENGLISH_MAX_CODA_LENGTH = 4;

const OBSTRUENT_MANNERS: NonNullable<BoundaryClusterConstraintRule["coda"]["manner"]> =
  ["stop", "fricative", "sibilant", "affricate"];

/** Rule-based cross-syllable constraints for English coda→onset boundaries. */
const ENGLISH_BOUNDARY_CLUSTER_RULES: BoundaryClusterConstraintRule[] = [
  // /ŋ/ may only be followed by velars (e.g. /k/, /g/ in current inventory).
  { mode: "allow-only", coda: { sounds: ["ŋ"] }, onset: { place: ["velar"] } },

  // /ʒ/ and /ð/ are strongly disfavored before stop onsets.
  { mode: "ban", coda: { sounds: ["ʒ", "ð"] }, onset: { manner: ["stop"] } },

  // Same-place stop sequences with opposite voicing are disallowed.
  { mode: "ban", coda: { manner: ["stop"] }, onset: { manner: ["stop"] }, relation: { place: "same", voiced: "different" } },

  // Bilabial nasal + velar stop boundaries are disallowed.
  { mode: "ban", coda: { sounds: ["m"] }, onset: { manner: ["stop"], place: ["velar"] } },

  // Inside a root, /h/ follows no consonant but /n/ (inherit, enhance). After
  // many of them the spelling reads as one sound (`s`+`h`, `t`+`h`, `p`+`h`,
  // `g`+`h`, `c`+`h`) or loses a letter (`sh`+`h`→`sh`) (#418, #514). After the
  // rest, dictionary roots have /h/ only in compounds, the adhere family, abhor,
  // and single words such as philharmonic and horehound. Root rules do not reach
  // prefix and compound joins (mishap, hothouse, uphill).
  { mode: "ban", coda: {}, onset: { sounds: ["h"] }, except: [["n", "h"]] },
  // Rare across a syllable join, and spelling dedup hides it by erasing a letter
  // that belonged to a different sound (`k`+`ch`→`ch`) (#418).
  { mode: "ban", coda: { sounds: ["k"] }, onset: { sounds: ["tʃ"] } },

  // Root-internal voicing restrictions (#485).
  { mode: "ban", coda: {}, onset: { sounds: ["ʒ", "ð"] } },
  {
    mode: "ban",
    coda: { manner: OBSTRUENT_MANNERS, voiced: false },
    onset: { manner: OBSTRUENT_MANNERS, voiced: true },
    except: [["s", "b"], ["s", "d"], ["s", "g"]],
  },
  {
    mode: "ban",
    coda: { manner: OBSTRUENT_MANNERS, voiced: true },
    onset: { sounds: ["p", "t", "k", "f", "θ", "s", "ʃ", "tʃ"] },
    except: [["b", "s"], ["d", "s"]],
  },
  {
    mode: "ban",
    coda: { sounds: ["g", "z", "v", "ð", "ʒ", "dʒ"] },
    onset: { sounds: ["v", "z", "dʒ"] },
    except: [["g", "z"]],
  },
  { mode: "ban", coda: { sounds: ["m"] }, onset: { sounds: ["v", "dʒ"] } },
];

export const englishFittedRoots = soundTables as FittedEngineTables;

export const englishInvalidClusters: LanguageConfig["invalidClusters"] = {
  onset: [],
  coda: [],
  boundary: [],
};

export const englishSonorityHierarchy: SonorityHierarchy = {
  mannerOfArticulation: sonorityToMannerOfArticulation,
  placeOfArticulation: sonorityToPlaceOfArticulation,
  voicedBonus: VOICED_BONUS,
  tenseBonus: TENSE_BONUS,
};

export const englishGenerationWeights: GenerationWeights = {
  onsetLength: {
    rootInitial: lexiconReference.initialOnsetLengths,
    monosyllabic: ONSET_LENGTH_MONOSYLLABIC,
    followingNucleus: ONSET_LENGTH_FOLLOWING_NUCLEUS,
    default: ONSET_LENGTH_DEFAULT,
    long: ONSET_LENGTH_LONG,
  },
  codaLength: {
    rootFinal: { counts: lexiconReference.finalCodaCounts, lengths: lexiconReference.finalCodaLengths },
    monosyllabic: CODA_LENGTH_MONOSYLLABIC,
    monosyllabicDefault: CODA_LENGTH_MONOSYLLABIC_DEFAULT,
    polysyllabicNonzero: CODA_LENGTH_POLYSYLLABIC_NONZERO,
    zeroWeightEndOfWord: CODA_ZERO_WEIGHT_END_OF_WORD,
    zeroWeightMidWord: CODA_ZERO_WEIGHT_MID_WORD,
  },
  boundaryPolicy: {
    equalSonorityDrop: EQUAL_SONORITY_DROP_CHANCE,
    risingCodaDrop: RISING_CODA_BOUNDARY_DROP_CHANCE,
  },
};

export const englishHiatusPolicy: HiatusPolicy = {
  // Two vowels in a row (radio, create) as often as audited roots of the same shape have them.
  vowelPairs: lexiconReference.vowelPairs,
  // Every other medial boundary keeps a consonant.
  planGuardProbability: 98,
  // Rare-but-nonzero post-vowel glide onsets (CMU-aligned direction).
  postVowelGlideMultiplier: 0.08,
  fallbackBridgeOnsets: defaultFallbackBridgeOnsets(),
};

export const englishRootRepetition: RootRepetitionPolicy = {
  minimumNucleusSyllables: 3,
  tripleNucleusMultiplier: 0.2,
  tripleReductionMultiplier: 0.2,
  matchingCodaMultiplier: 0.3,
  matchingCodaOverrides: {
    l: 0.02,
    n: 0.45,
    s: 0.8,
    ʃ: 0.8,
    p: 1,
    b: 1,
    v: 1,
    "tʃ": 1,
    "dʒ": 1,
  },
  // Avoid diverting weight into rhotic rimes and already common coda starts.
  preserveCodaInitials: ["r", "s", "z", "ŋ"],
};

// The audited CMU roots favor /ə/ and /ɪ/ at unstressed edges. Keep separate
// rates by position: medial syllables already have ample weak vowels.
export const englishUnstressedRootNuclei: UnstressedRootNuclei = {
  preserveCodaInitials: ["r"],
  finalByCoda: [
    { source: "ə", target: "i:", coda: [], probability: 55 },
    { source: "i:", target: "ə", coda: ["l", "d"], probability: 85, preserveAfter: ["f"] },
    { source: "i:", target: "ɪ", coda: ["s", "t"], probability: 85, beforeNeutralSuffix: true },
    ...["n", "l", "m", "s"].map(sound => ({
      source: "i:", target: "ə", coda: [sound], probability: 85, beforeNeutralSuffix: true,
    })),
    { source: "i:", target: "ɪ", coda: ["v"], probability: 85, beforeNeutralSuffix: true },
  ],
  // The fitted stress draw already leaves weak vowels unstressed at the
  // dictionary's rate; edge alternations on top of it over-correct.
  initial: [],
  final: [],
};

export const englishClusterConstraint: ClusterConstraint = {
  rules: ENGLISH_BOUNDARY_CLUSTER_RULES,
  repair: "drop-coda",
};

/** Consonant + "y", as in cute, few, music, pure, huge, beauty and view. */
const ENGLISH_Y_ONSETS = ["k", "f", "m", "p", "h", "b", "v"].map((consonant) => [consonant, "j"]);

export const englishCodaConstraints: CodaConstraints = {
  bannedCodas: ["h"],
  allowedFinal: [
    "p", "b", "t", "d", "k", "g",
    "f", "v", "s", "z", "ʃ", "ʒ",
    "tʃ", "dʒ",
    "m", "n", "ŋ",
    "l", "r", "θ", "ð",
  ],
  voicingAgreement: true,
  homorganicNasalStop: true,
  bannedNucleusCodaCombinations: [
    {
      nucleus: ["ɚ"],
      coda: ["ŋ"],
    },
    // Inside a root /ŋ/ follows only short vowels (sing, bang, sung, song).
    // Of CMU's 45,904 ordinary words only faring puts one of these vowels
    // before it; the rest of CMU has names and loans (Cheung, Jung, Heinke) (#463).
    {
      nucleus: ["i:", "u", "eɪ", "aɪ", "aʊ", "əʊ", "ɔɪ", "ɜ", "ʊ"],
      coda: ["ŋ"],
    },
    // The rhotic vowels already carry the r-colouring. CMU has ER + R only
    // across affix and compound joins (overrule, interracial); inside a root
    // the /r/ merges into the vowel (stirring /ɚ ɪ ŋ/, furry /ɚ i/).
    {
      nucleus: ["ɚ"],
      coda: ["r"],
      followingOnset: true,
    },
    // English has almost no /ʊ/ before a coda /n/ or /m/. A following onset
    // is fine (woman) (#500).
    {
      nucleus: ["ʊ"],
      coda: ["n", "m"],
    },
  ],
  // An /r/ onset before an r-coloured rime (drur /drɚ/, trurl /trɚl/, brert
  // /brɛrt/) is rare in English roots: CMU has a few word-final cases
  // (terror, mirror, rear, roar) and almost none inside a word (#497).
  bannedOnsetRimeCombinations: [
    { onsetFinal: ["r"], nucleus: ["ɚ"], coda: ["r"] },
  ],
  // The vowels of cute, cure, document and occupy. Dictionary roots put another
  // vowel after these onsets in 9 of 523 syllables. Of these vowels only /ə/ can
  // precede /ŋ/, and it can't be stressed, so /ŋ/ is banned too.
  wholeOnsetRimes: [
    { onsets: ENGLISH_Y_ONSETS, nuclei: ["u", "ʊ", "ə", "ɚ"], bannedCoda: ["ŋ"] },
    // Language, penguin, linguist and linguine: all 36 ordinary CMU words with /ŋgw/
    // have these vowels around it. Most other /gw/ words are compounds (dogwood).
    { onsets: [["g", "w"]], nuclei: ["ɪ", "ə", "i:"], after: { nuclei: ["æ", "ɪ", "ɛ"], codaFinal: ["ŋ"] } },
  ],
};

export const englishClusterLimits: ClusterLimits = {
  maxOnset: 3,
  maxCoda: 3,
  codaAppendants: ["s", "z"],
  attestedCodas: [
    // Liquid + obstruent
    ["l","p"],["l","b"],["l","t"],["l","d"],["l","k"],["l","f"],["l","v"],["l","s"],["l","z"],["l","θ"],["l","ʃ"],["l","tʃ"],["l","dʒ"],
    ["r","p"],["r","b"],["r","t"],["r","d"],["r","k"],["r","g"],["r","f"],["r","v"],["r","s"],["r","z"],["r","θ"],["r","ʃ"],["r","tʃ"],["r","dʒ"],
    // Liquid + nasal
    ["l","m"],["r","m"],["r","n"],["r","l"],
    // Nasal + homorganic stop
    ["m","p"],["m","b"],["n","t"],["n","d"],["ŋ","k"],
    // Nasal + fricative
    ["m","s"],["m","z"],["m","θ"],["n","s"],["n","z"],["n","θ"],["ŋ","s"],["ŋ","z"],["ŋ","θ"],
    // Nasal + affricate
    ["n","tʃ"],["n","dʒ"],
    // Obstruent + s/z
    ["p","s"],["b","z"],["t","s"],["d","z"],["k","s"],["g","z"],["f","s"],["v","z"],["θ","s"],
    // Stop + stop
    ["p","t"],["k","t"],
    // Fricative + stop
    ["f","t"],["s","p"],["s","t"],["s","k"],
    // Stop + θ
    ["p","θ"],
    // Fricative + θ
    ["f","θ"],
    // 3-consonant codas
    ["l","p","s"],["l","t","s"],["l","d","s"],["l","k","s"],["l","v","z"],["l","θ","s"],["l","p","t"],["l","f","θ"],
    ["r","p","s"],["r","t","s"],["r","d","s"],["r","k","s"],["r","v","z"],["r","θ","s"],
    ["m","p","s"],["n","t","s"],["n","d","s"],["ŋ","k","s"],["ŋ","k","θ"],
    ["k","s","t"],["k","t","s"],["f","t","s"],["s","t","s"],["s","p","s"],["s","k","s"],
    ["n","tʃ","t"],["n","dʒ","d"],
    // 4-consonant codas
    ["l","p","t","s"],["l","f","θ","s"],["ŋ","k","θ","s"],["k","s","t","s"],
  ],
  attestedOnsets: [
    ["p","l"],["p","r"],["b","l"],["b","r"],["t","r"],["d","r"],
    ["k","l"],["k","r"],["g","l"],["g","r"],["f","l"],["f","r"],
    ["θ","r"],["ʃ","r"],["t","w"],["k","w"],["s","w"],
    ["s","l"],["s","m"],["s","n"],["s","p"],["s","t"],["s","k"],
    ["s","p","l"],["s","p","r"],["s","t","r"],["s","k","r"],["s","k","w"],
    ["g","w"],
    ...ENGLISH_Y_ONSETS,
  ],
};

// Right rimes attested after medial /ŋk/ in the aligned English roots.
// Prefer /ʃ/ for /ən/ (as in function). Keep onset clusters such as /st/ intact.
export const englishMedialOnsetAlternations: LanguageConfig["medialOnsetAlternations"] = [
  { coda: ["ŋ", "k"], source: "s", target: "ʃ", rimes: [["ə", "n"], ["ə", "s"]] },
  { coda: ["ŋ", "k"], source: "s", target: "t", rimes: [["aɪ"], ["ɪ", "v"], ["ɚ"], ["ɪ"], ["ə"], ["ə", "m"]] },
];

// The aligned dictionary has one /ŋk.s…/ join (prankster). Leave the
// singleton /s/ draws that can become /t/ or /ʃ/ after vowel repair intact.
export const englishMedialCodaDrops: LanguageConfig["medialCodaDrops"] = [{
  coda: ["ŋ", "k"], onsetInitial: "s", probability: 98,
  keepBefore: [
    ["s", "t", "ɚ"],
    ...englishMedialOnsetAlternations.flatMap(rule => rule.rimes.map(rime => [rule.source, ...rime])),
  ],
}];

// No dictionary root has an /h/ right after one of these vowels.
export const englishMedialOnsetDrops: LanguageConfig["medialOnsetDrops"] = [
  { onset: "h", afterOpen: ["ʌ", "ʊ"] },
];

export const englishSonorityConstraints: SonorityConstraints = {
  exempt: ["s"],
};

// Hard bans for word-final /bs bz gs gz/.
export const englishBannedWordFinalCodas: readonly (readonly string[])[] = [
  ["b", "s"],
  ["b", "z"],
  ["g", "s"],
  ["g", "z"],
];

export const englishStress: FittedStressRules = {
  fitted: stressTable as unknown as FittedStressTable,
  nucleus: {
    stressedNucleusBan: ["ə"],
    secondaryStressBan: ["ə", "ɚ"],
  },
};
