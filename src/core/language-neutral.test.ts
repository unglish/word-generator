/** A language gets only the sound rules that its config asks for. */
import { describe, expect, it } from "vitest";
import type { GenerationWeights, LanguageConfig, PhonologyConfig, SonorityRules } from "../config/language.js";
import { createGenerator, englishConfig } from "../index.js";
import { cvLanguage } from "../test-support/cv-language.js";

interface Shape {
  readonly syllables: number;
  readonly onset: number;
  readonly coda: number;
}

/** /m k a u/ in roots whose syllables all have the same shape. */
function language({ syllables, onset, coda }: Shape, changes: Partial<PhonologyConfig> = {}): LanguageConfig {
  const base = cvLanguage();
  const generationWeights: GenerationWeights = {
    onsetLength: { monosyllabic: [[onset, 1]], followingNucleus: [[onset, 1]], default: [[onset, 1]] },
    codaLength: { monosyllabic: {}, monosyllabicDefault: [[coda, 1]], polysyllabicNonzero: coda ? [[coda, 1]] : [], zeroWeightEndOfWord: Number(!coda), zeroWeightMidWord: Number(!coda) },
  };
  return {
    ...base, rootLengths: { [syllables * (onset + 1 + coda)]: { [syllables]: 1 } },
    phonology: { ...base.phonology, clusterLimits: { maxOnset: Math.max(onset, 1), maxCoda: coda }, ...changes }, root: { ...base.root, generationWeights },
  };
}
const spellings = (config: LanguageConfig) => createGenerator(config).generateWords(200, { seed: 3 }).map(({ written }) => written.clean);
const openness: SonorityRules = {
  mannerOfArticulation: englishConfig.phonology.sonority?.mannerOfArticulation ?? {}, placeOfArticulation: {}, voicedBonus: 0, tenseBonus: 0, exempt: [], equalSonorityDrop: 0, risingCodaDrop: 0,
};
const noRoot = /The sounds and weights allow no root with/;

it("says the sounds of a word as they are, unless the language has a puff of air", () => {
  const options = { seed: 42, syllableCount: 3 };
  const word = createGenerator(cvLanguage()).generateWord(options);
  expect(word.pronunciation).toBe("ˈka.mu.ma");
  expect(word.syllables).toEqual(word.lexical?.syllables);
  const aspiration = { afterS: 0, wordInitial: 100, stressed: 0, postStressed: 0, otherwise: 0 };
  const spoken = createGenerator({ ...cvLanguage(), pronunciation: { aspiration } }).generateWord(options);
  expect(spoken.pronunciation).toBe("ˈkʰa.mu.ma");
  expect([spoken.lexical, spoken.written]).toEqual([word.lexical, word.written]);
});

it("leaves two vowels together, unless the language has a sound to put between them", () => {
  const config = language({ syllables: 2, onset: 0, coda: 0 });
  expect(new Set(spellings(config).map((word) => word.length))).toEqual(new Set([2]));
  const bridged = { ...config, root: { ...config.root, hiatusPolicy: { planGuardProbability: 0, fallbackBridgeOnsets: [["m", 1]] as const } } };
  expect(new Set(spellings(bridged))).toEqual(new Set(["ama", "amu", "uma", "umu"]));
});

describe("clusters", () => {
  const starts = (changes?: Partial<PhonologyConfig>) => new Set(spellings(language({ syllables: 1, onset: 2, coda: 0 }, changes)).map((word) => word.slice(0, 2)));
  const ends = (changes?: Partial<PhonologyConfig>) => new Set(spellings(language({ syllables: 1, onset: 1, coda: 2 }, changes)).map((word) => word.slice(-2)));

  it("come in any order, but repeat no sound", () => {
    expect([starts(), ends()]).toEqual([new Set(["km", "mk"]), new Set(["km", "mk"])]);
  });

  it("follow the order of openness that the language has", () => {
    expect(ends({ sonority: openness })).toEqual(new Set(["mk"]));
    expect(() => starts({ sonority: openness })).toThrow(noRoot);
  });

  it("are only the ones the language lists", () => {
    expect(starts({ clusterLimits: { maxOnset: 2, maxCoda: 0, attestedOnsets: [["k", "m"]] } })).toEqual(new Set(["km"]));
  });
});

it("repeats a consonant where syllables meet, unless a rule forbids it", () => {
  const phonemes = cvLanguage().phonology.phonemes.map((phoneme) => phoneme.sound === "k" ? { ...phoneme, onset: 0, coda: 0 } : phoneme);
  const meeting = (changes: Partial<PhonologyConfig> = {}) => spellings(language({ syllables: 2, onset: 1, coda: 1 }, { phonemes, ...changes }));
  expect(meeting().filter((word) => !/^m[au]mm[au]m$/.test(word))).toEqual([]);
  expect(() => meeting({ sonority: openness })).toThrow(noRoot);
  expect(() => meeting({ boundaryRules: [{ mode: "ban", coda: { sounds: ["m"] }, onset: { sounds: ["m"] } }] })).toThrow(noRoot);
});
