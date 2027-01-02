// Tyvelä is invented. A root never mixes /a o u/ with /æ ø y/, and its suffixes follow it.
import { createGenerator, type LanguageConfig, type MorphologyConfig, type Phoneme } from "@unglish/word-generator/core";

const positions = { startWord: 1, midWord: 1, endWord: 1 };
const consonants: Phoneme[] = [
  { ...positions, sound: "p", mannerOfArticulation: "stop", placeOfArticulation: "bilabial", voiced: false, onset: 1 },
  { ...positions, sound: "t", mannerOfArticulation: "stop", placeOfArticulation: "alveolar", voiced: false, onset: 2 },
  { ...positions, sound: "k", mannerOfArticulation: "stop", placeOfArticulation: "velar", voiced: false, onset: 2 },
  { ...positions, sound: "s", mannerOfArticulation: "sibilant", placeOfArticulation: "alveolar", voiced: false, onset: 1 },
  { ...positions, sound: "m", mannerOfArticulation: "nasal", placeOfArticulation: "bilabial", voiced: true, onset: 1 },
  { ...positions, sound: "n", mannerOfArticulation: "nasal", placeOfArticulation: "alveolar", voiced: true, onset: 1 },
  { ...positions, sound: "l", mannerOfArticulation: "liquid", placeOfArticulation: "alveolar", voiced: true, onset: 2 },
];
const vowels: Phoneme[] = [
  { ...positions, sound: "a", mannerOfArticulation: "lowVowel", placeOfArticulation: "back", voiced: true, nucleus: 2 },
  { ...positions, sound: "o", mannerOfArticulation: "midVowel", placeOfArticulation: "back", voiced: true, nucleus: 1 },
  { ...positions, sound: "u", mannerOfArticulation: "highVowel", placeOfArticulation: "back", voiced: true, nucleus: 1 },
  { ...positions, sound: "æ", mannerOfArticulation: "lowVowel", placeOfArticulation: "front", voiced: true, nucleus: 2 },
  { ...positions, sound: "ø", mannerOfArticulation: "midVowel", placeOfArticulation: "front", voiced: true, nucleus: 1 },
  { ...positions, sound: "y", mannerOfArticulation: "highVowel", placeOfArticulation: "front", voiced: true, nucleus: 1 },
  { ...positions, sound: "e", mannerOfArticulation: "midVowel", placeOfArticulation: "front", voiced: true, nucleus: 1 },
  { ...positions, sound: "i", mannerOfArticulation: "highVowel", placeOfArticulation: "front", voiced: true, nucleus: 1 },
];

function suffix(consonant: string, vowel: string, frequency: number): MorphologyConfig["suffixes"][number] {
  return {
    written: consonant + vowel, sounds: [{ onset: [consonant], nucleus: [vowel], coda: [] }], stressEffect: { kind: "none" }, frequency,
  };
}

const language: LanguageConfig = {
  id: "tyvela",
  name: "Tyvelä",
  phonology: {
    phonemes: [...consonants, ...vowels],
    clusterLimits: { maxOnset: 1, maxCoda: 0 },
  },
  root: {
    engine: "phonotactics",
    stress: "first",
    // /e/ and /i/ are in neither group, so they go with both.
    vowelHarmony: { groups: [["a", "o", "u"], ["æ", "ø", "y"]] },
    generationWeights: {
      onsetLength: { monosyllabic: [[1, 1]], followingNucleus: [[1, 1]], default: [[1, 1]] },
      codaLength: {
        monosyllabic: {}, monosyllabicDefault: [[0, 1]], polysyllabicNonzero: [],
        zeroWeightEndOfWord: 1, zeroWeightMidWord: 1,
      },
    },
  },
  rootLengths: { 4: { 2: 2 }, 6: { 3: 1 } },
  // These are the forms after a neutral root. After /a o u/ they are /na/ and /ko/.
  morphology: {
    prefixes: [], suffixes: [suffix("n", "æ", 2), suffix("k", "ø", 1)],
    secondSuffixes: { næ: { kø: 0.25 } },
    templateWeights: { bare: 1, suffixed: 1, prefixed: 0, both: 0 },
  },
  spelling: {
    writer: "direct",
    mapping: {
      p: "p", t: "t", k: "k", s: "s", m: "m", n: "n", l: "l",
      a: "a", o: "o", u: "u", æ: "ä", ø: "ö", y: "y", e: "e", i: "i",
    },
  },
};

export const tyvela = createGenerator(language);
for (const seed of [1, 2, 3, 4, 5, 6]) {
  const word = tyvela.generateWord({ seed });
  console.log(word.written.clean, word.pronunciation);
}
