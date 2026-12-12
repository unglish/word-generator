import { inventorySonorityLevels } from "../utils/sonority.js";
import { Phoneme } from "../types.js";
import { VOICED_BONUS, TENSE_BONUS } from "../config/weights.js";

/** Partial phonological quantity model; unspecified vowels retain explicit unknowns. */
export const ENGLISH_PARTIAL_QUANTITY_ANALYSIS =
  "english-legacy-partial-quantity-v1";

/** Full vowels whose single-letter spellings read short in closed syllables. */
export const FULL_SHORT_NUCLEI = ["ɪ", "ɛ", "æ", "ʌ", "ʊ", "ɑ", "ɔ", "ɜ"] as const;

export const sonorityToMannerOfArticulation = {
  highVowel: 9,
  midVowel: 8.5,
  lowVowel: 8,
  glide: 7,
  liquid: 6,
  nasal: 5,
  lateralApproximant: 6,
  sibilant: 4,
  fricative: 3,
  affricate: 2,
  stop: 1,
};

export const sonorityToPlaceOfArticulation = {
  // Vowel places of articulation
  front: 0.25,
  central: 0,
  back: -0.25,

  // Consonants:
  bilabial: -0.5, // Lower sonority: Complete closure, less airflow
  labiodental: -0.3, // Slightly higher sonority than bilabials due to less constriction
  dental: -0.2, // Generally lower sonority, but slightly higher than labiodentals
  alveolar: 0, // Baseline sonority for consonants, balance between closure and openness
  velar: 0.1, // Higher than alveolar but lower than palatal
  postalveolar: 0.2, // Higher sonority due to slightly more open articulation
  "labial-velar": 0.2, // Relatively high sonority due to the combination of articulations
  palatal: 0.3, // Even higher sonority, more resonant cavity
  glottal: 0.5, // H sounds
};

export const forwardnessToPlaceOfArticulation = {
  // Vowel places of articulation
  front: 9, // High forwardness due to tongue position towards the front of the mouth
  central: 5, // Intermediate forwardness as the tongue is centrally positioned
  back: 2, // Lower forwardness due to tongue retraction towards the back of the mouth

  // Consonants:
  bilabial: 8, // High forwardness as these are articulated with the lips at the front of the mouth
  labiodental: 7, // Slightly less forward than bilabial, but still high as it involves the lips and teeth
  dental: 6, // Intermediate forwardness, involving the tongue against the teeth
  alveolar: 5, // Similar forwardness to dental, involving the tongue near the front of the mouth
  postalveolar: 4, // Slightly less forward as it involves the area just behind the alveolar ridge
  palatal: 3, // Less forward due to the tongue's contact with the hard palate
  "labial-velar": 4, // Complex articulation with a mix of forward (labial) and back (velar) elements
  velar: 2, // Low forwardness as it involves the back of the tongue against the soft palate
  glottal: 1, // Lowest forwardness, involving the glottis in the throat
};

export const phonemes: Phoneme[] = [
  // High Vowels
  {
    sound: "i:",
    mannerOfArticulation: "highVowel",
    tense: true,
    nucleus: 133,
    startWord: 3,
    midWord: 1,
    endWord: 9,
    voiced: true,
    placeOfArticulation: "front",
  }, // sheep
  {
    sound: "ɪ",
    nuclearQuantity: { analysis: ENGLISH_PARTIAL_QUANTITY_ANALYSIS, moras: 1 },
    mannerOfArticulation: "highVowel",
    tense: false,
    nucleus: 330,
    startWord: 3,
    midWord: 15,
    endWord: 1,
    voiced: true,
    placeOfArticulation: "front",
  }, // sit — open final edge banned via checked-vowel contract

  // Mid Vowels
  {
    sound: "ɛ",
    nuclearQuantity: { analysis: ENGLISH_PARTIAL_QUANTITY_ANALYSIS, moras: 1 },
    mannerOfArticulation: "midVowel",
    tense: false,
    nucleus: 331,
    startWord: 4,
    midWord: 3,
    endWord: 1,
    voiced: true,
    placeOfArticulation: "front",
  }, // let — open final edge banned via checked-vowel contract
  // Weight 560 (was 457): primary-stressed schwa, including every standalone
  // monosyllable, is re-picked, so lexical schwa survives only in unstressed
  // syllables of polysyllables. See docs/lexical-realization.md, "Schwa weight".
  {
    sound: "ə",
    nuclearQuantity: { analysis: ENGLISH_PARTIAL_QUANTITY_ANALYSIS, moras: 1 },
    mannerOfArticulation: "midVowel",
    tense: false,
    nucleus: 560,
    startWord: 5,
    midWord: 11,
    endWord: 1,
    voiced: true,
    placeOfArticulation: "central",
  }, // sofa
  {
    sound: "ɜ",
    mannerOfArticulation: "midVowel",
    tense: false,
    nucleus: 41,
    startWord: 4,
    midWord: 1,
    endWord: 1,
    voiced: true,
    placeOfArticulation: "central",
  }, // bed, said, execute
  {
    sound: "ɚ",
    mannerOfArticulation: "midVowel",
    tense: false,
    nucleus: 131,
    startWord: 1,
    midWord: 2,
    endWord: 6,
    voiced: true,
    placeOfArticulation: "central",
  }, // her, letter

  // Low Vowels
  {
    sound: "æ",
    nuclearQuantity: { analysis: ENGLISH_PARTIAL_QUANTITY_ANALYSIS, moras: 1 },
    mannerOfArticulation: "lowVowel",
    tense: false,
    nucleus: 121,
    startWord: 11,
    midWord: 6,
    endWord: 1,
    voiced: true,
    placeOfArticulation: "front",
  }, // apple, hat, map — open final edge banned via checked-vowel contract
  {
    sound: "ɑ",
    mannerOfArticulation: "lowVowel",
    tense: true,
    nucleus: 187,
    startWord: 7,
    midWord: 3,
    endWord: 1,
    voiced: true,
    placeOfArticulation: "back",
  }, // father
  {
    sound: "ɔ",
    mannerOfArticulation: "lowVowel",
    tense: true,
    nucleus: 97,
    startWord: 6,
    midWord: 2,
    endWord: 1,
    voiced: true,
    placeOfArticulation: "back",
  }, // ball
  {
    sound: "ʊ",
    nuclearQuantity: { analysis: ENGLISH_PARTIAL_QUANTITY_ANALYSIS, moras: 1 },
    mannerOfArticulation: "highVowel",
    tense: true,
    nucleus: 57,
    startWord: 2,
    midWord: 2,
    endWord: 0,
    // English words almost never open with /ʊ/ (#500).
    nucleusWordPosition: { initial: 0, medial: 2, final: 0 },
    voiced: true,
    placeOfArticulation: "back",
  }, // book — forbidden only at the literal open base-word edges
  {
    sound: "u",
    mannerOfArticulation: "highVowel",
    tense: true,
    nucleus: 80,
    startWord: 4,
    midWord: 2,
    endWord: 2,
    voiced: true,
    placeOfArticulation: "back",
  }, // blue
  {
    sound: "ʌ",
    nuclearQuantity: { analysis: ENGLISH_PARTIAL_QUANTITY_ANALYSIS, moras: 1 },
    mannerOfArticulation: "midVowel",
    tense: false,
    nucleus: 150,
    startWord: 5,
    midWord: 2,
    endWord: 1,
    voiced: true,
    placeOfArticulation: "central",
  }, // cup — open final edge banned via checked-vowel contract

  // Diphthongs (typically treated as mid or low vowels)
  {
    sound: "eɪ",
    nuclearQuantity: { analysis: ENGLISH_PARTIAL_QUANTITY_ANALYSIS, moras: 2 },
    mannerOfArticulation: "midVowel",
    tense: true,
    nucleus: 139,
    startWord: 4,
    midWord: 2,
    endWord: 1,
    voiced: true,
    placeOfArticulation: "front",
  }, // day, late, gate
  {
    sound: "aɪ",
    nuclearQuantity: { analysis: ENGLISH_PARTIAL_QUANTITY_ANALYSIS, moras: 2 },
    mannerOfArticulation: "midVowel",
    tense: true,
    nucleus: 127,
    startWord: 3,
    midWord: 2,
    endWord: 1,
    voiced: true,
    placeOfArticulation: "front",
  }, // fly, time, rhyme
  {
    sound: "əʊ",
    nuclearQuantity: { analysis: ENGLISH_PARTIAL_QUANTITY_ANALYSIS, moras: 2 },
    mannerOfArticulation: "midVowel",
    tense: true,
    nucleus: 90,
    startWord: 2,
    midWord: 2,
    endWord: 8,
    voiced: true,
    placeOfArticulation: "back",
  }, // globe, show, blow
  {
    sound: "ɔɪ",
    nuclearQuantity: { analysis: ENGLISH_PARTIAL_QUANTITY_ANALYSIS, moras: 2 },
    mannerOfArticulation: "midVowel",
    tense: true,
    nucleus: 12,
    startWord: 2,
    midWord: 2,
    endWord: 2,
    voiced: true,
    placeOfArticulation: "front",
  }, // boy, join, coin
  {
    sound: "aʊ",
    nuclearQuantity: { analysis: ENGLISH_PARTIAL_QUANTITY_ANALYSIS, moras: 2 },
    mannerOfArticulation: "midVowel",
    tense: true,
    nucleus: 18,
    startWord: 1,
    midWord: 1,
    endWord: 6,
    voiced: true,
    placeOfArticulation: "back",
  }, // cow (/kaʊ/) or how (/haʊ/)

  // Triphthongs
  // Triphthongs removed — they decompose naturally into diphthong + /ə/
  // across syllable boundaries (e.g. "fire" = /faɪ.ə/, "hour" = /aʊ.ə/).

  // Glides
  {
    sound: "j",
    mannerOfArticulation: "glide",
    onset: 62,
    coda: 0,
    startWord: 14,
    midWord: 4,
    endWord: 1,
    voiced: true,
    placeOfArticulation: "palatal",
  }, // yes — onset only, diphthongs are nuclei
  {
    sound: "w",
    mannerOfArticulation: "glide",
    onset: 120,
    coda: 0,
    startWord: 10,
    midWord: 2,
    endWord: 2,
    voiced: true,
    placeOfArticulation: "labial-velar",
  }, // wow — onset only, diphthongs are nuclei

  // Liquids
  {
    sound: "l",
    mannerOfArticulation: "liquid",
    onset: 200,
    coda: 200,
    startWord: 5,
    midWord: 5,
    endWord: 8,
    voiced: true,
    placeOfArticulation: "alveolar",
  }, // lid
  {
    sound: "r",
    mannerOfArticulation: "liquid",
    onset: 330,
    coda: 155,
    startWord: 5,
    midWord: 3,
    endWord: 10,
    voiced: true,
    placeOfArticulation: "postalveolar",
  }, // rank

  // Nasals
  {
    sound: "m",
    mannerOfArticulation: "nasal",
    onset: 109,
    coda: 193,
    startWord: 14,
    midWord: 3,
    endWord: 9,
    voiced: true,
    placeOfArticulation: "bilabial",
  }, // mouse
  {
    sound: "n",
    mannerOfArticulation: "nasal",
    onset: 400,
    coda: 460,
    startWord: 3,
    midWord: 2,
    endWord: 10,
    voiced: true,
    placeOfArticulation: "alveolar",
  }, // notice
  // Coda weight keeps total /ŋ/ near its CMU share now that /æŋ/ is permitted.
  {
    sound: "ŋ",
    mannerOfArticulation: "nasal",
    onset: 0,
    coda: 44,
    medialCodaMultiplier: 1.3,
    startWord: 0,
    midWord: 2,
    endWord: 36,
    voiced: true,
    placeOfArticulation: "velar",
  }, // bring

  // Voiceless Fricatives
  {
    sound: "f",
    mannerOfArticulation: "fricative",
    onset: 92,
    coda: 92,
    startWord: 13,
    midWord: 2,
    endWord: 3,
    voiced: false,
    placeOfArticulation: "labiodental",
  }, // fish
  {
    sound: "θ",
    mannerOfArticulation: "fricative",
    onset: 30,
    coda: 30,
    startWord: 2,
    midWord: 2,
    endWord: 2,
    voiced: false,
    placeOfArticulation: "dental",
  }, // think
  {
    sound: "h",
    mannerOfArticulation: "fricative",
    onset: 188,
    coda: 0,
    startWord: 9,
    midWord: 1,
    endWord: 0,
    voiced: false,
    placeOfArticulation: "glottal",
  }, // he

  // Voiced Fricatives
  {
    sound: "v",
    mannerOfArticulation: "fricative",
    onset: 191,
    coda: 17,
    startWord: 5,
    midWord: 2,
    endWord: 6,
    voiced: true,
    placeOfArticulation: "labiodental",
  }, // victor
  // /ð/ is common in function words ("the", "this") but relatively sparse in
  // lexicon-style type distributions. Downweight to reduce "the" trigram bias.
  // Only function words start with /ð/, so it never opens a word (#511).
  {
    sound: "ð",
    mannerOfArticulation: "fricative",
    onset: 25,
    coda: 10,
    startWord: 0,
    midWord: 1,
    endWord: 1,
    voiced: true,
    placeOfArticulation: "dental",
  }, // this

  // Sibilants
  {
    sound: "z",
    mannerOfArticulation: "sibilant",
    onset: 55,
    coda: 88,
    medialCodaMultiplier: 0.08,
    startWord: 3,
    midWord: 7,
    endWord: 7,
    voiced: true,
    placeOfArticulation: "alveolar",
  }, // zebra
  {
    sound: "ʒ",
    mannerOfArticulation: "sibilant",
    onset: 5,
    coda: 3,
    startWord: 0,
    midWord: 6,
    endWord: 0,
    voiced: true,
    placeOfArticulation: "postalveolar",
  }, // measure
  {
    sound: "s",
    mannerOfArticulation: "sibilant",
    onset: 259,
    coda: 110,
    startWord: 13,
    midWord: 2,
    endWord: 13,
    voiced: false,
    placeOfArticulation: "alveolar",
  }, // see
  {
    sound: "ʃ",
    mannerOfArticulation: "sibilant",
    onset: 50,
    coda: 97,
    startWord: 5,
    midWord: 2,
    endWord: 7,
    voiced: false,
    placeOfArticulation: "postalveolar",
  }, // she

  // Affricates
  {
    sound: "tʃ",
    voiced: false,
    placeOfArticulation: "postalveolar",
    mannerOfArticulation: "affricate",
    onset: 51,
    coda: 51,
    startWord: 6,
    midWord: 2,
    endWord: 2,
  }, // chat
  {
    sound: "dʒ",
    voiced: true,
    placeOfArticulation: "postalveolar",
    mannerOfArticulation: "affricate",
    onset: 56,
    coda: 37,
    startWord: 7,
    midWord: 3,
    endWord: 3,
  }, // judge

  // Voiceless Stops
  {
    sound: "p",
    voiced: false,
    placeOfArticulation: "bilabial",
    mannerOfArticulation: "stop",
    onset: 83,
    coda: 41,
    startWord: 7,
    midWord: 9,
    endWord: 5,
  }, // pop
  {
    sound: "t",
    voiced: false,
    placeOfArticulation: "alveolar",
    mannerOfArticulation: "stop",
    onset: 220,
    coda: 75,
    startWord: 4,
    midWord: 8,
    endWord: 8,
  }, // top
  {
    sound: "k",
    voiced: false,
    placeOfArticulation: "velar",
    mannerOfArticulation: "stop",
    onset: 152,
    coda: 95,
    startWord: 4,
    midWord: 10,
    endWord: 10,
  }, // cat

  // Voiced Stops
  {
    sound: "b",
    voiced: true,
    placeOfArticulation: "bilabial",
    mannerOfArticulation: "stop",
    onset: 140,
    coda: 100,
    startWord: 14,
    midWord: 3,
    endWord: 3,
  }, // bob
  {
    sound: "d",
    voiced: true,
    placeOfArticulation: "alveolar",
    mannerOfArticulation: "stop",
    onset: 221,
    coda: 145,
    startWord: 5,
    midWord: 3,
    endWord: 8,
  }, // dog
  {
    sound: "g",
    voiced: true,
    placeOfArticulation: "velar",
    mannerOfArticulation: "stop",
    onset: 119,
    coda: 70,
    startWord: 5,
    midWord: 4,
    endWord: 4,
  }, // go
];

export const phonemeMaps = {
  onset: new Map<string, Phoneme[]>(),
  nucleus: new Map<string, Phoneme[]>(),
  coda: new Map<string, Phoneme[]>(),
};

for (const position of ["onset", "nucleus", "coda"] as const) {
  for (const phoneme of phonemes) {
    const weight = phoneme[position];
    if (weight !== undefined && weight > 0) {
      const bucket = phonemeMaps[position].get(phoneme.sound) ?? [];
      if (bucket.length === 0) phonemeMaps[position].set(phoneme.sound, bucket);
      bucket.push(phoneme);
    }
  }
}

export const sonorityLevels = inventorySonorityLevels(phonemes, {
  mannerOfArticulation: sonorityToMannerOfArticulation,
  placeOfArticulation: sonorityToPlaceOfArticulation,
  voicedBonus: VOICED_BONUS,
  tenseBonus: TENSE_BONUS,
});

export const invalidBoundaryClusters: RegExp[] = [/rɜ/, /ɜr/, /ʃh/, /sʃ/, /ʒs/];

const invalidGeneralClusters: RegExp[] = [
  ...invalidBoundaryClusters,
  /fn/,
  /t[ðn]/,
  /[θð]n/,
  /mw/,
  /k[nbf]/,
  /d[tpnmg]/,
  /pb/,
  /[ʒl]r/,
  /^.*.?[ðŋhʃ].?.*$/, // invalid in any position of a string at least 2 characters long
];

export const invalidOnsetClusters: RegExp[] = [
  ...invalidGeneralClusters,
  /^[wrlvznmjhʃ].{1,2}/, //invalid in 1st position when followed by 1-2 characters
  /^.[wzgdbθhvʃsf]/, // invalid in 2nd position
  /[^s]k/, // matches 'k' when it's not immediately preceded by 's'
  /t[θd]/,
  /dl/,
  /dʒ./,
  /pn/,
  /^sr/,
];

export const invalidCodaClusters: RegExp[] = [
  ...invalidGeneralClusters,
  /vsk$/,
  /.?[kθð](?![szd])$/,
  /lv(?![zd])$/,
  /[fʃ](?![zdt])/,
  /m[tvg]/,
  /[vlstd]g/,
  /.*sp/,
  /t[pb]/,
  /pk/,
  /n[bmp]/,
  /td/,
  /nzt/,
  /lnd/,
  /dʒt/,
  /sn/,
  /.*.?v$/,
  /.*.?mp$/,
  /.*.?b$/,
  /.*?[jw]$/,
  /[szʒ]l$/,
  /[wðf]r$/,
  /[θðf]rl$/,
];
