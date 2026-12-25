import type { Phoneme } from "../types.js";

/** `nucleus` is how many of every thousand vowels in the British roots are this one. */
function vowel(
  sound: string,
  mannerOfArticulation: "highVowel" | "midVowel" | "lowVowel",
  placeOfArticulation: "front" | "central" | "back",
  tense: boolean,
  nucleus: number,
): Phoneme {
  return { sound, mannerOfArticulation, placeOfArticulation, tense, nucleus, voiced: true, startWord: 1, midWord: 1, endWord: 1 };
}

/** Of the British roots only *oomph* begins with the vowel of *book* or *cure*, and none ends with one. */
const INSIDE_ONLY: Pick<Phoneme, "nucleusWordPosition"> = { nucleusWordPosition: { initial: 0, medial: 1, final: 0 } };

export const britishVowels: readonly Phoneme[] = [
  vowel("i:", "highVowel", "front", true, 91), // sheep
  vowel("ɪ", "highVowel", "front", false, 194), // sit
  vowel("ɛ", "midVowel", "front", false, 70), // let
  vowel("æ", "lowVowel", "front", false, 65), // hat
  vowel("ə", "midVowel", "central", false, 236), // sofa, letter
  vowel("ʌ", "midVowel", "central", false, 31), // cup
  vowel("ɜ", "midVowel", "central", true, 16), // nurse
  vowel("u", "highVowel", "back", true, 30), // blue
  { ...vowel("ʊ", "highVowel", "back", false, 10), ...INSIDE_ONLY }, // book
  vowel("ɔ", "lowVowel", "back", true, 24), // law, north
  vowel("ɒ", "lowVowel", "back", false, 51), // lot
  vowel("ɑ", "lowVowel", "back", true, 23), // father, start

  vowel("eɪ", "midVowel", "front", true, 53), // day
  vowel("aɪ", "midVowel", "front", true, 40), // fly
  vowel("ɔɪ", "midVowel", "front", true, 4), // boy
  vowel("əʊ", "midVowel", "back", true, 39), // show
  vowel("aʊ", "midVowel", "back", true, 10), // cow

  // These glide to "uh", and stand only before an "r".
  vowel("ɪə", "midVowel", "central", true, 4), // near
  vowel("ɛə", "midVowel", "central", true, 5), // square, area
  { ...vowel("ʊə", "midVowel", "central", true, 2), ...INSIDE_ONLY }, // cure
];
