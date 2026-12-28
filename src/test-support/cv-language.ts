import type { LanguageConfig, Phoneme, StressRules } from "../index.js";

export function cvLanguage(stress: StressRules = { rule: "first" }): LanguageConfig {
  const weights = { startWord: 1, midWord: 1, endWord: 1 };
  const sounds: Phoneme[] = [
    { ...weights, sound: "m", mannerOfArticulation: "nasal", placeOfArticulation: "bilabial", voiced: true, onset: 3, coda: 1 },
    { ...weights, sound: "k", mannerOfArticulation: "stop", placeOfArticulation: "velar", voiced: false, onset: 1, coda: 1 },
    { ...weights, sound: "a", mannerOfArticulation: "lowVowel", placeOfArticulation: "front", voiced: true, nucleus: 1 },
    { ...weights, sound: "u", mannerOfArticulation: "highVowel", placeOfArticulation: "back", voiced: true, nucleus: 1 },
  ];
  const bySound = (position: "onset" | "nucleus" | "coda") =>
    new Map(sounds.filter(p => p[position]).map(p => [p.sound, [p]]));
  return {
    id: "cv", name: "Open syllables",
    phonology: {
      phonemes: sounds,
      phonemeMaps: { onset: bySound("onset"), nucleus: bySound("nucleus"), coda: bySound("coda") },
      invalidClusters: { onset: [], coda: [], boundary: [] },
      sonorityHierarchy: {
        mannerOfArticulation: { nasal: 2, stop: 1 }, placeOfArticulation: {}, voicedBonus: 0, tenseBonus: 0,
      },
      syllableStructure: { maxOnsetLength: 1, maxNucleusLength: 1, maxCodaLength: 0 },
      stress,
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
    targets: { phonemeLengthWeights: [[4, 1]], phonemeToSyllableWeights: { 4: [[2, 1]] } },
    pronunciation: {},
    spelling: { writer: "direct", mapping: { m: "m", k: "k", a: "a", u: "u" } },
  };
}
