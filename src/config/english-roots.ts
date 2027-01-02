/** The sounds and root rules that varieties of English share. */
import type { EnglishVariety } from "./english-variety.js";
import type { BoundaryRule, FittedRootConfig, PhonologyConfig, RootRules } from "./language.js";

const OBSTRUENTS = ["stop", "fricative", "sibilant", "affricate"] as const;

/** Sound sequences written with a space between their sounds and a comma between sequences. */
const clusters = (list: string): readonly (readonly string[])[] => list.split(", ").map((cluster) => cluster.split(" "));

const boundaryRules = ({ allowedJoins = [] }: EnglishVariety): readonly BoundaryRule[] => [
  { mode: "allow-only", coda: { sounds: ["ŋ"] }, onset: { place: ["velar"] } },
  { mode: "ban", coda: { sounds: ["ʒ", "ð"] }, onset: { manner: ["stop"] } },
  { mode: "ban", coda: { manner: ["stop"] }, onset: { manner: ["stop"] }, relation: { place: "same", voiced: "different" } },
  { mode: "ban", coda: { sounds: ["m"] }, onset: { manner: ["stop"], place: ["velar"] } },
  // Inside a root, /h/ follows no consonant but /n/ (inherit, enhance). After many of them
  // the spelling reads as one sound (s+h, t+h, p+h) or loses a letter (sh+h) (#418, #514).
  { mode: "ban", coda: {}, onset: { sounds: ["h"] }, except: [["n", "h"], ...allowedJoins] },
  // Rare across a join, and the spelling k+ch hides it (#418).
  { mode: "ban", coda: { sounds: ["k"] }, onset: { sounds: ["tʃ"] } },
  // Voicing inside a root (#485).
  { mode: "ban", coda: {}, onset: { sounds: ["ʒ", "ð"] }, except: allowedJoins },
  { mode: "ban", coda: { manner: OBSTRUENTS, voiced: false }, onset: { manner: OBSTRUENTS, voiced: true }, except: [["s", "b"], ["s", "d"], ["s", "g"]] },
  {
    mode: "ban", coda: { manner: OBSTRUENTS, voiced: true }, onset: { sounds: ["p", "t", "k", "f", "θ", "s", "ʃ", "tʃ"] },
    except: [["b", "s"], ["d", "s"]],
  },
  { mode: "ban", coda: { sounds: ["g", "z", "v", "ð", "ʒ", "dʒ"] }, onset: { sounds: ["v", "z", "dʒ"] }, except: [["g", "z"]] },
  { mode: "ban", coda: { sounds: ["m"] }, onset: { sounds: ["v", "dʒ"] } },
];

export const englishPhonology = (variety: EnglishVariety): PhonologyConfig => ({
  phonemes: variety.phonemes,
  clusterLimits: {
    maxOnset: 3,
    maxCoda: 3,
    codaAppendants: ["s", "z"],
    attestedOnsets: [
      ...clusters("p l, p r, b l, b r, t r, d r, k l, k r, g l, g r, f l, f r, θ r, ʃ r, t w, k w, s w, g w, s l, s m, s n, s p, s t, s k"),
      ...clusters("s p l, s p r, s t r, s k r, s k w"),
      ...variety.yOnsets,
    ],
    attestedCodas: [
      ...clusters("l p, l b, l t, l d, l k, l f, l v, l s, l z, l θ, l ʃ, l tʃ, l dʒ, l m"),
      ...clusters("r p, r b, r t, r d, r k, r g, r f, r v, r s, r z, r θ, r ʃ, r tʃ, r dʒ, r m, r n, r l"),
      ...clusters("m p, m b, n t, n d, ŋ k, m s, m z, m θ, n s, n z, n θ, ŋ s, ŋ z, ŋ θ, n tʃ, n dʒ"),
      ...clusters("p s, b z, t s, d z, k s, g z, f s, v z, θ s, p t, k t, f t, s p, s t, s k, p θ, f θ"),
      ...clusters("l p s, l t s, l d s, l k s, l v z, l θ s, l p t, l f θ, r p s, r t s, r d s, r k s, r v z, r θ s"),
      ...clusters("m p s, n t s, n d s, ŋ k s, ŋ k θ, k s t, k t s, f t s, s t s, s p s, s k s, n tʃ t, n dʒ d"),
      ...clusters("l p t s, l f θ s, ŋ k θ s, k s t s"),
      ...variety.ownCodas ?? [],
    ],
  },
  sonority: {
    mannerOfArticulation: {
      highVowel: 9, midVowel: 8.5, lowVowel: 8, glide: 7, liquid: 6, lateralApproximant: 6, nasal: 5, sibilant: 4, fricative: 3, affricate: 2, stop: 1,
    },
    placeOfArticulation: {
      front: 0.25, central: 0, back: -0.25,
      bilabial: -0.5, labiodental: -0.3, dental: -0.2, alveolar: 0, velar: 0.1, postalveolar: 0.2, "labial-velar": 0.2, palatal: 0.3, glottal: 0.5,
    },
    voicedBonus: 0.5,
    tenseBonus: 0.25,
    exempt: ["s"],
    equalSonorityDrop: 90,
    risingCodaDrop: 25,
  },
  boundaryRules: boundaryRules(variety),
  codaConstraints: {
    allowedFinal: ["p", "b", "t", "d", "k", "g", "f", "v", "s", "z", "ʃ", "ʒ", "tʃ", "dʒ", "m", "n", "ŋ", "l", "r", "θ", "ð"],
    voicingAgreement: true,
    homorganicNasalStop: true,
    bannedNucleusCodaCombinations: [
      ...variety.bannedRimes,
      // Inside a root /ŋ/ follows only short vowels: sing, bang, sung, song (#463).
      { nucleus: [...variety.longVowels, "ʊ"], coda: ["ŋ"] },
      // English has almost no /ʊ/ before a coda /n/ or /m/. A following onset is fine: woman (#500).
      { nucleus: ["ʊ"], coda: ["n", "m"] },
    ],
    // Roots such as *drur* and *brert* are rare in English (#497).
    bannedOnsetRimeCombinations: [{ onsetFinal: ["r"], nucleus: variety.rhoticVowels, coda: ["r"] }],
    wholeOnsetRimes: [
      // The vowels of cute, cure, document and occupy. Of these only /ə/ can precede /ŋ/, and it can't be stressed.
      { onsets: variety.yOnsets, nuclei: ["u", "ʊ", "ə", variety.cureVowel], bannedCoda: ["ŋ"] },
      // Language, penguin, linguist and linguine. Most other /gw/ words are compounds: dogwood.
      { onsets: [["g", "w"]], nuclei: ["ɪ", "ə", "i:"], after: { nuclei: ["æ", "ɪ", "ɛ"], codaFinal: ["ŋ"] } },
    ],
  },
  checkedVowels: variety.checkedVowels,
  bannedWordFinalCodas: clusters("b s, b z, g s, g z"),
  medialOnsetDrops: variety.medialOnsetDrops,
  stressBans: { primaryBan: ["ə"], secondaryBan: ["ə", ...variety.rhoticVowels] },
});

export function englishRoot({ lexicon, weakEr, fittedRoots, fittedStress }: EnglishVariety): RootRules & { readonly engine: "joint-rime-onset" } & FittedRootConfig {
  // The endings that dictionary roots have after /ŋk/ and this onset: function, sanction, sanctify.
  const medialOnsetAlternations = [
    { coda: ["ŋ", "k"], source: "s", target: "ʃ", rimes: clusters("ə n, ə s") },
    { coda: ["ŋ", "k"], source: "s", target: "t", rimes: [weakEr, ...clusters("aɪ, ɪ v, ɪ, ə, ə m")] },
  ];
  return {
    engine: "joint-rime-onset",
    fittedRoots,
    fittedStress,
    initialOnsetLengths: lexicon.initialOnsetLengths,
    finalCodaCounts: lexicon.finalCodaCounts,
    finalCodaLengths: lexicon.finalCodaLengths,
    vowelPairs: lexicon.vowelPairs,
    generationWeights: {
      onsetLength: {
        monosyllabic: [[0, 5], [1, 100], [2, 200], [3, 150]],
        followingNucleus: [[0, 0], [1, 675], [2, 125], [3, 80]],
        default: [[0, 30], [1, 675], [2, 125], [3, 80]],
        long: [[0, 150], [1, 675], [2, 60], [3, 20]],
      },
      codaLength: {
        monosyllabic: {
          0: [[0, 10], [1, 100], [2, 200], [3, 150]],
          1: [[0, 20], [1, 150], [2, 150], [3, 100]],
          2: [[0, 15], [1, 200], [2, 100], [3, 50]],
          3: [[0, 30], [1, 300], [2, 50], [3, 20]],
        },
        monosyllabicDefault: [[0, 150], [1, 200], [2, 30], [3, 10]],
        polysyllabicNonzero: [[1, 3000], [2, 900], [3, 100]],
        zeroWeightEndOfWord: 1200,
        // About 79% of stressed and 92% of unstressed medial syllables are open (#640).
        zeroWeightMidWord: 18000,
      },
    },
    hiatusPolicy: { planGuardProbability: 98, fallbackBridgeOnsets: [["h", 100]] },
    rootRepetition: {
      tripleNucleusMultiplier: 0.2,
      matchingCodaMultiplier: 0.3,
      matchingCodaOverrides: { l: 0.02, n: 0.45, s: 0.8, ʃ: 0.8, p: 1, b: 1, v: 1, tʃ: 1, dʒ: 1 },
      preserveCodaInitials: ["r", "s", "z", "ŋ"],
    },
    // The dictionary has one root with /ŋk/ before another /s/ onset: prankster.
    medialCodaDrops: [{
      coda: ["ŋ", "k"], onsetInitial: "s", probability: 98,
      keepBefore: [["s", "t", ...weakEr], ...medialOnsetAlternations.flatMap(({ source, rimes }) => rimes.map((rime) => [source, ...rime]))],
    }],
    medialOnsetAlternations,
    unstressedFinalNuclei: {
      preserveCodaInitials: ["r"],
      alternations: [
        { source: "ə", target: "i:", coda: [], probability: 55 },
        { source: "i:", target: "ə", coda: ["l", "d"], probability: 85, preserveAfter: ["f"] },
        { source: "i:", target: "ɪ", coda: ["s", "t"], probability: 85, beforeNeutralSuffix: true },
        ...["n", "l", "m", "s"].map((sound) => ({ source: "i:", target: "ə", coda: [sound], probability: 85, beforeNeutralSuffix: true })),
        { source: "i:", target: "ɪ", coda: ["v"], probability: 85, beforeNeutralSuffix: true },
      ],
    },
  };
}
