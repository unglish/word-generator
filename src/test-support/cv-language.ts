import type { FixedStressRule, LanguageConfig } from "../config/language.js";
import type { Phoneme } from "../types.js";

const weights = { startWord: 1, midWord: 1, endWord: 1 };
const sounds: readonly Phoneme[] = [
  { ...weights, sound: "m", mannerOfArticulation: "nasal", placeOfArticulation: "bilabial", voiced: true, onset: 3, coda: 1 },
  { ...weights, sound: "k", mannerOfArticulation: "stop", placeOfArticulation: "velar", voiced: false, onset: 1, coda: 1 },
  { ...weights, sound: "a", mannerOfArticulation: "lowVowel", placeOfArticulation: "front", voiced: true, nucleus: 1 },
  { ...weights, sound: "u", mannerOfArticulation: "highVowel", placeOfArticulation: "back", voiced: true, nucleus: 1 },
];

/** The smallest language: roots of two open syllables, such as *kamu*. */
export function cvLanguage(stress: FixedStressRule = "first") {
  return {
    id: "cv", name: "Open syllables",
    phonology: { phonemes: sounds, clusterLimits: { maxOnset: 1, maxCoda: 0 }, sonority: undefined },
    root: {
      engine: "phonotactics", stress,
      generationWeights: {
        onsetLength: { monosyllabic: [[1, 1]], followingNucleus: [[1, 1]], default: [[1, 1]] },
        codaLength: {
          monosyllabic: {}, monosyllabicDefault: [[0, 1]], polysyllabicNonzero: [], zeroWeightEndOfWord: 1, zeroWeightMidWord: 1,
        },
      },
    },
    rootLengths: { 4: { 2: 1 } },
    spelling: { writer: "direct", mapping: { m: "m", k: "k", a: "a", u: "u" } },
  } satisfies LanguageConfig;
}
