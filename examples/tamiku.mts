// Tamiku is invented. Every syllable is a consonant and a vowel, except that /ti/ is forbidden.
import { createGenerator, type LanguageConfig, type Phoneme } from "@unglish/word-generator/core";

const positions = { startWord: 1, midWord: 1, endWord: 1 };
const consonants: Phoneme[] = [
  { ...positions, sound: "p", mannerOfArticulation: "stop", placeOfArticulation: "bilabial", voiced: false, onset: 1 },
  { ...positions, sound: "t", mannerOfArticulation: "stop", placeOfArticulation: "alveolar", voiced: false, onset: 2 },
  { ...positions, sound: "k", mannerOfArticulation: "stop", placeOfArticulation: "velar", voiced: false, onset: 2 },
  { ...positions, sound: "m", mannerOfArticulation: "nasal", placeOfArticulation: "bilabial", voiced: true, onset: 2 },
  { ...positions, sound: "n", mannerOfArticulation: "nasal", placeOfArticulation: "alveolar", voiced: true, onset: 1 },
  { ...positions, sound: "l", mannerOfArticulation: "liquid", placeOfArticulation: "alveolar", voiced: true, onset: 1 },
];
const vowels: Phoneme[] = [
  { ...positions, sound: "a", mannerOfArticulation: "lowVowel", placeOfArticulation: "central", voiced: true, nucleus: 3 },
  { ...positions, sound: "e", mannerOfArticulation: "midVowel", placeOfArticulation: "front", voiced: true, nucleus: 1 },
  { ...positions, sound: "i", mannerOfArticulation: "highVowel", placeOfArticulation: "front", voiced: true, nucleus: 2 },
  { ...positions, sound: "o", mannerOfArticulation: "midVowel", placeOfArticulation: "back", voiced: true, nucleus: 1 },
  { ...positions, sound: "u", mannerOfArticulation: "highVowel", placeOfArticulation: "back", voiced: true, nucleus: 2 },
];

const language: LanguageConfig = {
  id: "tamiku",
  name: "Tamiku",
  phonology: {
    phonemes: [...consonants, ...vowels],
    clusterLimits: { maxOnset: 1, maxCoda: 0 },
    codaConstraints: { bannedOnsetRimeCombinations: [{ onsetFinal: ["t"], nucleus: ["i"] }] },
  },
  root: {
    engine: "phonotactics",
    stress: "penultimate",
    generationWeights: {
      onsetLength: { monosyllabic: [[1, 1]], followingNucleus: [[1, 1]], default: [[1, 1]] },
      codaLength: {
        monosyllabic: {}, monosyllabicDefault: [[0, 1]], polysyllabicNonzero: [],
        zeroWeightEndOfWord: 1, zeroWeightMidWord: 1,
      },
    },
  },
  rootLengths: { 4: { 2: 1 }, 6: { 3: 2 }, 8: { 4: 1 } },
  spelling: { writer: "direct", mapping: { p: "p", t: "t", k: "k", m: "m", n: "n", l: "l", a: "a", e: "e", i: "i", o: "o", u: "u" } },
};

export const tamiku = createGenerator(language);
const word = tamiku.generateWord({ seed: 42 });
console.log(word.written.clean, word.pronunciation);
