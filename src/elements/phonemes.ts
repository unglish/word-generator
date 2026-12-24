import type { Phoneme } from "../types.js";
import { englishInventory } from "./english-inventory.js";

export { sonorityToMannerOfArticulation, sonorityToPlaceOfArticulation } from "./english-inventory.js";

/** Full vowels whose single-letter spellings read short in closed syllables. */
export const FULL_SHORT_NUCLEI = ["ɪ", "ɛ", "æ", "ʌ", "ʊ", "ɑ", "ɔ", "ɜ"] as const;

export const americanVowels: readonly Phoneme[] = [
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
];

export const { phonemes, phonemeMaps } = englishInventory(americanVowels);
