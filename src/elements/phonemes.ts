import type { Phoneme } from "../types.js";
import { englishConsonants, vowel } from "./english-inventory.js";

/** The sounds of American English. */
export const phonemes: readonly Phoneme[] = [
  vowel("i:", "highVowel", "front", true, 133, [3, 1, 9]), // sheep
  vowel("ɪ", "highVowel", "front", false, 330, [3, 15, 1]), // sit
  vowel("ɛ", "midVowel", "front", false, 331, [4, 3, 1]), // let
  vowel("ə", "midVowel", "central", false, 560, [5, 11, 1]), // sofa
  vowel("ɜ", "midVowel", "central", false, 41, [4, 1, 1]), // no dictionary root has it
  vowel("ɚ", "midVowel", "central", false, 131, [1, 2, 6]), // her, letter
  vowel("æ", "lowVowel", "front", false, 121, [11, 6, 1]), // hat
  vowel("ɑ", "lowVowel", "back", true, 187, [7, 3, 1]), // father
  vowel("ɔ", "lowVowel", "back", true, 97, [6, 2, 1]), // ball
  // Almost no English word opens with the vowel of *book*, and none ends with it (#500).
  { ...vowel("ʊ", "highVowel", "back", true, 57, [2, 2, 0]), nucleusWordPosition: { initial: 0, medial: 2, final: 0 } },
  vowel("u", "highVowel", "back", true, 80, [4, 2, 2]), // blue
  vowel("ʌ", "midVowel", "central", false, 150, [5, 2, 1]), // cup
  vowel("eɪ", "midVowel", "front", true, 139, [4, 2, 1]), // day
  vowel("aɪ", "midVowel", "front", true, 127, [3, 2, 1]), // fly
  vowel("əʊ", "midVowel", "back", true, 90, [2, 2, 8]), // show
  vowel("ɔɪ", "midVowel", "front", true, 12, [2, 2, 2]), // boy
  vowel("aʊ", "midVowel", "back", true, 18, [1, 1, 6]), // cow
  ...englishConsonants,
];
