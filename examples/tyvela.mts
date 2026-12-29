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
const bySound = (phones: Phoneme[]) => new Map(phones.map(phone => [phone.sound, [phone]]));

function suffix(consonant: string, vowel: string, frequency: number): MorphologyConfig["suffixes"][number] {
  return {
    type: "suffix", written: consonant + vowel, phonemes: [consonant, vowel], syllableCount: 1, frequency,
    syllables: [{ onset: [consonant], nucleus: [vowel], coda: [] }], stressEffect: "none",
  };
}

const language: LanguageConfig = {
  id: "tyvela",
  name: "Tyvelä",
  phonology: {
    phonemes: [...consonants, ...vowels],
    phonemeMaps: { onset: bySound(consonants), nucleus: bySound(vowels), coda: new Map() },
    syllableStructure: { maxOnsetLength: 1, maxNucleusLength: 1, maxCodaLength: 0 },
    invalidClusters: { onset: [], coda: [], boundary: [] },
    // /e/ and /i/ are in neither group, so they go with both.
    vowelHarmony: { groups: [["a", "o", "u"], ["æ", "ø", "y"]] },
    sonorityHierarchy: {
      mannerOfArticulation: { stop: 1, sibilant: 2, nasal: 3, liquid: 4 }, placeOfArticulation: {}, voicedBonus: 0, tenseBonus: 0,
    },
    stress: { rule: "first" },
  },
  root: {
    engine: "phonotactics",
    generationWeights: {
      onsetLength: { monosyllabic: [[1, 1]], followingNucleus: [[1, 1]], default: [[1, 1]] },
      codaLength: {
        monosyllabic: {}, monosyllabicDefault: [[0, 1]], polysyllabicNonzero: [],
        zeroWeightEndOfWord: 1, zeroWeightMidWord: 1,
      },
      boundaryPolicy: { equalSonorityDrop: 0, risingCodaDrop: 0 },
    },
  },
  targets: {
    phonemeLengthWeights: [[4, 2], [6, 1]],
    phonemeToSyllableWeights: { 4: [[2, 1]], 6: [[3, 1]] },
  },
  // These are the forms after a neutral root. After /a o u/ they are /na/ and /ko/.
  morphology: {
    enabled: true, prefixes: [], suffixes: [suffix("n", "æ", 2), suffix("k", "ø", 1)],
    secondSuffixes: { næ: { kø: 0.25 } },
    templateWeights: { bare: 1, suffixed: 1, prefixed: 0, both: 0 },
  },
  pronunciation: {},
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
