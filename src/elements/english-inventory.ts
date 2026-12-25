import type { Phoneme } from "../types.js";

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

/** The consonants every variety of English shares. */
export const englishConsonants: readonly Phoneme[] = [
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
    endWord: 1,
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

/** One variety's sounds: its vowels, then the shared consonants. The maps file each under the syllable positions it can take. */
export function englishInventory(vowels: readonly Phoneme[]) {
  const phonemes = [...vowels, ...structuredClone(englishConsonants)];
  const phonemeMaps = {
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
  return { phonemes, phonemeMaps };
}
