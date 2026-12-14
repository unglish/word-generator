/**
 * English root data modules.
 *
 * Each export is one piece of English: an inventory's legality, its length
 * weights, its stress rules. The English language config assembles them.
 */
import { lexiconReference } from "./lexicon-reference.js";
import {
  defaultFallbackBridgeOnsets,
  type BoundaryClusterConstraintRule,
  type ClusterConstraint,
  type ClusterLimits,
  type ClusterWeights,
  type CodaConstraints,
  type GenerationWeights,
  type HiatusPolicy,
  type LanguageConfig,
  type RootRepetitionPolicy,
  type SonorityConstraints,
  type SonorityHierarchy,
  type StressRules,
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
  FINAL_S_CHANCE,
  EQUAL_SONORITY_DROP_CHANCE,
  RISING_CODA_BOUNDARY_DROP_CHANCE,
  NASAL_STOP_EXTENSION_CHANCE,
  HAS_ONSET_START_OF_WORD,
  HAS_ONSET_AFTER_CODA,
  HAS_CODA_MONOSYLLABIC,
  HAS_CODA_END_OF_WORD,
  HAS_CODA_MID_WORD,
} from "./weights.js";
import {
  ENGLISH_PARTIAL_QUANTITY_ANALYSIS,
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

  // Rare/impossible across a syllable join in English; spelling dedup then
  // hides them by erasing a letter that belonged to a different sound (#418):
  // /ʃ.h/ (`sh`+`h`→`sh`) and /k.tʃ/ (`k`+`ch`→`ch`).
  // A coda whose letter pairs with the onset `h` reads as one digraph inside a
  // root (`s`+`h`, `t`+`h`, `p`+`h`, `g`+`h`, `c`+`h`), and /θ/ or /tʃ/ doubles
  // or loses the `h`. English has these only at prefix and compound joins
  // (mishap, hothouse, uphill), which root rules do not reach (#514).
  { mode: "ban", coda: { sounds: ["ʃ", "s", "z", "ʒ", "t", "p", "g", "k", "θ", "tʃ"] }, onset: { sounds: ["h"] } },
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
  probability: {
    hasOnsetStartOfWord: HAS_ONSET_START_OF_WORD,
    hasOnsetAfterCoda: HAS_ONSET_AFTER_CODA,
    hasCodaMonosyllabic: HAS_CODA_MONOSYLLABIC,
    hasCodaEndOfWord: HAS_CODA_END_OF_WORD,
    hasCodaMidWord: HAS_CODA_MID_WORD,
    finalS: FINAL_S_CHANCE,
    nasalStopExtension: NASAL_STOP_EXTENSION_CHANCE,
  },
  boundaryPolicy: {
    equalSonorityDrop: EQUAL_SONORITY_DROP_CHANCE,
    risingCodaDrop: RISING_CODA_BOUNDARY_DROP_CHANCE,
  },
};

export const englishHiatusPolicy: HiatusPolicy = {
  // Legacy plans can rarely create a V.V boundary. Profiled root edges
  // reserve a consonant per medial boundary when this guard is enabled.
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
  initial: [
    { source: "ɑ", target: "ə", probability: 57 },
    { source: "ɔ", target: "ə", probability: 50 },
    { source: "æ", target: "ɪ", probability: 36 },
    { source: "ɛ", target: "ɪ", probability: 30 },
    { source: "eɪ", target: "ɪ", probability: 55 },
    { source: "u", target: "ə", probability: 42 },
    { source: "aɪ", target: "ɪ", probability: 27 },
    { source: "ʊ", target: "ə", probability: 50 },
  ],
  final: [
    { source: "ɚ", target: "ə", probability: 42 },
    { source: "əʊ", target: "ə", probability: 65 },
    { source: "i:", target: "ɪ", probability: 59 },
    { source: "ɑ", target: "ə", probability: 77 },
    { source: "ɔ", target: "ə", probability: 70 },
    { source: "eɪ", target: "ə", probability: 87 },
    { source: "æ", target: "ə", probability: 73 },
    { source: "u", target: "ə", probability: 65 },
    { source: "aɪ", target: "ə", probability: 72 },
    { source: "aʊ", target: "ə", probability: 78 },
    { source: "ʊ", target: "ə", probability: 70 },
    { source: "ɛ", target: "ɪ", probability: 50 },
  ],
};

export const englishClusterConstraint: ClusterConstraint = {
  rules: ENGLISH_BOUNDARY_CLUSTER_RULES,
  repair: "drop-coda",
};

export const englishCodaConstraints: CodaConstraints = {
  bannedCodas: ["h"],
  allowedFinal: [
    "p", "b", "t", "d", "k", "g",
    "f", "v", "s", "z", "ʃ", "ʒ",
    "tʃ", "dʒ",
    "m", "n", "ŋ",
    "l", "r", "θ",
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
};

export const englishClusterLimits: ClusterLimits = {
  maxOnset: 3,
  maxCoda: 3,
  codaAppendants: ["s", "z"],
  onsetPrependers: ["s"],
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
  ],
};

// Right rimes attested after medial /ŋk/ in the aligned English roots.
// Prefer /ʃ/ for /ən/ (as in function). Keep onset clusters such as /st/ intact.
export const englishMedialOnsetAlternations: LanguageConfig["medialOnsetAlternations"] = [
  { coda: ["ŋ", "k"], source: "s", target: "ʃ", rimes: [["ə", "n"], ["ə", "s"]] },
  { coda: ["ŋ", "k"], source: "s", target: "t", rimes: [["aɪ"], ["ɪ", "v"], ["ɚ"], ["ɪ"], ["ə"], ["ə", "m"]] },
];

export const englishSonorityConstraints: SonorityConstraints = {
  risingOnset: true,
  fallingCoda: true,
  minSonorityGap: 0,
  exempt: ["s", "z"],
};

// Hard bans for word-final /bs bz gs gz/ (also kept as near-zero legacy weights below).
export const englishBannedWordFinalCodas: readonly (readonly string[])[] = [
  ["b", "s"],
  ["b", "z"],
  ["g", "s"],
  ["g", "z"],
];

export const englishClusterWeights: ClusterWeights = {
  boundary: {
    m: { t: 0.035, d: 0.06 },
    n: { p: 0.16, k: 0.28, g: 0.16 },
    ŋ: { k: 13, g: 42 },
    t: { p: 0.12, k: 0.09 },
    d: { g: 0.075 },
  },
  onset: {
    // /dr/ onset cluster is ~2.5× over-represented vs CMU; reduce probability.
    // CMU has tr 3× more common than dr — our generator produces them equally.
    // "d" suppresses /d/ as the INITIATING consonant of a 2-consonant onset cluster
    // (requires the cluster.length===0 && maxLength>=2 path in selectPhoneme).
    // "d,r" keeps the existing multiplier for the second slot (belt-and-suspenders).
    "d": 0.38,
    "d,r": 0.38,
  },
  coda: {
    final: {
      "t,s": 0.12,      // Relaxed from near-zero to recover under-represented codas
      "t,z": 0.12,
      "n,s": 0.12,
      "n,z": 0.12,
      "d,s": 0.06,
      "d,z": 0.06,
      "b,s": 0.0001,    // Legacy soft weight; hard ban is bannedWordFinalCodas
      "b,z": 0.0001,
      "g,s": 0.0001,
      "g,z": 0.0001,
    },
    nonFinal: {
      "t,s": 0.75,    // Loosened to improve CMU alignment for common sequences
      "t,z": 0.75,
      "n,s": 0.75,
      "n,z": 0.75,
      "d,s": 0.35,
      "d,z": 0.35,
      "b,s": 0.4,
      "b,z": 0.4,
      "g,s": 0.4,
      "g,z": 0.4,
    },
  },
};

export const englishStress: StressRules = {
  syllableWeight: {
    type: "moraic",
    analysis: ENGLISH_PARTIAL_QUANTITY_ANALYSIS,
    coda: "weight-by-position",
    unknown: "legacy-segment-count",
  },
  primary: {
    type: "ot",
    otConfig: {
      constraints: [
        { name: "WSP", weight: 3 },
        { name: "ALIGN-LEFT", weight: 6.5 },
        { name: "ALIGN-RIGHT", weight: 1 },
        // Final rhotics are usually unstressed; keep occasional primary
        // stress on lexical -er (e.g. occur).
        { name: "NONFINALITY", weight: 12, nucleusWeightAdjustments: { "ɚ": 5.5 } },
        { name: "NONINITIAL", weight: 8.5 },
      ],
      noise: 4,
    },
  },
  secondary: {
    enabled: true,
    probability: 32,
    heavyWeight: 70,
    lightWeight: 30,
    candidateWindow: "first-three",
    // Full short vowels often retain secondary stress at a root ending
    // (handicap, zigzag). That stress also survives into their spelling.
    finalNucleusProbabilities: { "ɛ": 65, "æ": 65, "ʌ": 65, "ɑ": 65, "ɔ": 65 },
  },
  rhythmic: {
    enabled: true,
    probability: 40,
    requireUnstressedNeighbors: true,
  },
  nucleus: {
    stressedNucleusBan: ["ə"],
    secondaryStressBan: ["ə", "ɚ"],
  },
};
