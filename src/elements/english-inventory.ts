import type { Phoneme } from "../types.js";

/** Weights for where in a word a sound stands. A zero at an edge keeps it from there. */
type Places = readonly [start: number, middle: number, end: number];

export function vowel(
  sound: string, mannerOfArticulation: "highVowel" | "midVowel" | "lowVowel", placeOfArticulation: "front" | "central" | "back",
  tense: boolean, nucleus: number, [startWord, midWord, endWord]: Places = [1, 1, 1],
): Phoneme {
  return { sound, mannerOfArticulation, placeOfArticulation, tense, voiced: true, nucleus, startWord, midWord, endWord };
}

function consonant(
  sound: string, mannerOfArticulation: Phoneme["mannerOfArticulation"], placeOfArticulation: Phoneme["placeOfArticulation"], voiced: boolean,
  weights: Pick<Phoneme, "onset" | "coda" | "medialCodaMultiplier">, [startWord, midWord, endWord]: Places,
): Phoneme {
  return { sound, mannerOfArticulation, placeOfArticulation, voiced, ...weights, startWord, midWord, endWord };
}

/** The consonants every variety of English shares. */
export const englishConsonants: readonly Phoneme[] = [
  consonant("j", "glide", "palatal", true, { onset: 62 }, [14, 4, 1]), // yes
  consonant("w", "glide", "labial-velar", true, { onset: 120 }, [10, 2, 2]), // wow
  consonant("l", "liquid", "alveolar", true, { onset: 200, coda: 200 }, [5, 5, 8]), // lid
  consonant("r", "liquid", "postalveolar", true, { onset: 330, coda: 155 }, [5, 3, 10]), // rank
  consonant("m", "nasal", "bilabial", true, { onset: 109, coda: 193 }, [14, 3, 9]), // mouse
  consonant("n", "nasal", "alveolar", true, { onset: 400, coda: 460 }, [3, 2, 10]), // notice
  consonant("ŋ", "nasal", "velar", true, { coda: 44, medialCodaMultiplier: 1.3 }, [0, 2, 36]), // bring
  consonant("f", "fricative", "labiodental", false, { onset: 92, coda: 92 }, [13, 2, 3]), // fish
  consonant("θ", "fricative", "dental", false, { onset: 30, coda: 30 }, [2, 2, 2]), // think
  consonant("h", "fricative", "glottal", false, { onset: 188 }, [9, 1, 0]), // he
  consonant("v", "fricative", "labiodental", true, { onset: 191, coda: 17 }, [5, 2, 6]), // victor
  // Only function words such as "the" start with this sound, so it never opens a word (#511).
  consonant("ð", "fricative", "dental", true, { onset: 25, coda: 10 }, [0, 1, 1]), // breathe
  consonant("z", "sibilant", "alveolar", true, { onset: 55, coda: 88, medialCodaMultiplier: 0.08 }, [3, 7, 7]), // zebra
  consonant("ʒ", "sibilant", "postalveolar", true, { onset: 5, coda: 3 }, [0, 6, 1]), // measure
  consonant("s", "sibilant", "alveolar", false, { onset: 259, coda: 110 }, [13, 2, 13]), // see
  consonant("ʃ", "sibilant", "postalveolar", false, { onset: 50, coda: 97 }, [5, 2, 7]), // she
  consonant("tʃ", "affricate", "postalveolar", false, { onset: 51, coda: 51 }, [6, 2, 2]), // chat
  consonant("dʒ", "affricate", "postalveolar", true, { onset: 56, coda: 37 }, [7, 3, 3]), // judge
  consonant("p", "stop", "bilabial", false, { onset: 83, coda: 41 }, [7, 9, 5]), // pop
  consonant("t", "stop", "alveolar", false, { onset: 220, coda: 75 }, [4, 8, 8]), // top
  consonant("k", "stop", "velar", false, { onset: 152, coda: 95 }, [4, 10, 10]), // cat
  consonant("b", "stop", "bilabial", true, { onset: 140, coda: 100 }, [14, 3, 3]), // bob
  consonant("d", "stop", "alveolar", true, { onset: 221, coda: 145 }, [5, 3, 8]), // dog
  consonant("g", "stop", "velar", true, { onset: 119, coda: 70 }, [5, 4, 4]), // go
];
