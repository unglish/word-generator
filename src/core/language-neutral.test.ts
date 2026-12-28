import { describe, expect, it } from "vitest";
import { createGenerator, validateConfig, validateJunction } from "./index.js";
import { cvLanguage } from "../test-support/cv-language.js";
import { stageCount, withStageDraws } from "../test-support/stage-stream-probe.js";

describe("language-specific sound rules", () => {
  it("keeps lexical sounds by default and lets the language opt in to aspiration", () => {
    const options = { seed: 42, syllableCount: 3, trace: true };
    const config = cvLanguage();
    const { value: word, draws } = withStageDraws(() => createGenerator(config).generateWord(options));
    expect(word.pronunciation).toBe("ˈka.mu.ma");
    expect(word.syllables).toEqual(word.lexical!.syllables);
    expect(stageCount(draws, "render_pronunciation")).toBe(0);
    config.pronunciation.aspiration = { enabled: false };
    expect(createGenerator(config).generateWord(options)).toEqual(word);
    config.pronunciation.aspiration = {
      enabled: true, targets: [{ segment: "onset", sounds: ["k"] }],
      rules: [{ id: "initial", when: { wordInitial: true }, probability: 100 }], fallbackProbability: 0,
    };
    const spoken = createGenerator(config).generateWord(options);
    expect(spoken.pronunciation).toBe("ˈkʰa.mu.ma");
    expect(spoken.lexical).toEqual(word.lexical);
    expect(spoken.written).toEqual(word.written);
  });

  it("rejects partial aspiration settings even when disabled", () => {
    const config = cvLanguage();
    for (const enabled of [true, false]) {
      Object.assign(config.pronunciation, { aspiration: { enabled, fallbackProbability: 20 } });
      expect(() => createGenerator(config)).toThrow(/aspiration.targets/);
    }
  });

  it("leaves vowels together across roots and suffixes unless the language supplies a bridge", () => {
    const config = cvLanguage();
    const h = { ...config.phonology.phonemes[1], sound: "h", mannerOfArticulation: "fricative" as const,
      placeOfArticulation: "glottal" as const, coda: 0 };
    config.phonology.phonemes.push(h);
    config.phonology.phonemeMaps.onset.set("h", [h]);
    delete config.spelling;
    config.root.generationWeights.onsetLength.followingNucleus = [[0, 1]];
    config.targets = { phonemeLengthWeights: [[3, 1]], phonemeToSyllableWeights: { 3: [[2, 1]] } };
    config.morphology = {
      enabled: true, prefixes: [], templateWeights: { bare: 0, suffixed: 1, prefixed: 0, both: 0 },
      suffixes: [{
        type: "suffix", written: "a", phonemes: ["a"], syllableCount: 1, frequency: 1,
        syllables: [{ onset: [], nucleus: ["a"], coda: [] }], stressEffect: "none",
      }],
    };
    const onsets = () => createGenerator(config).generateWord({ seed: 7, trace: true })
      .lexical!.syllables.slice(1).map(s => s.onset.map(phone => phone.sound));
    expect(onsets()).toEqual([[], []]);
    config.morphology.boundaryPolicy = { fallbackBridgeOnsets: [["h", 1]] };
    expect(onsets()).toEqual([[], ["h"]]);
    config.root.hiatusPolicy = { planGuardProbability: 0, postVowelGlideMultiplier: 1, fallbackBridgeOnsets: [["m", 1]] };
    expect(onsets()).toEqual([["m"], ["h"]]);
  });

  it("checks sonority independently inside codas and across syllables", () => {
    const config = cvLanguage();
    const [m, k] = config.phonology.phonemes;
    config.phonology.syllableStructure.maxCodaLength = 2;
    config.root.generationWeights.codaLength.monosyllabicDefault = [[2, 1]];
    config.targets = { phonemeLengthWeights: [[4, 1]], phonemeToSyllableWeights: { 4: [[1, 1]] } };
    const codas = () => new Set(createGenerator(config).generateWords(200, { seed: 3 }).map(w => w.written.clean.slice(-2)));
    expect(codas()).toEqual(new Set(["km", "mk", "kk", "mm"]));
    expect(validateJunction([k, m], [k], config)).toBe(true);
    config.phonology.consonantRules = { codaSonority: true };
    expect(codas()).toEqual(new Set(["mk", "kk"]));
    expect(validateJunction([k, m], [k], config)).toBe(true);
    config.phonology.consonantRules.junctionSonority = true;
    expect(validateJunction([k, m], [k], config)).toBe(false);
  });

  it("allows a repeated consonant across syllables unless a rule forbids it", () => {
    const config = cvLanguage();
    const [m, k] = config.phonology.phonemes;
    k.onset = k.coda = 0;
    config.phonology.syllableStructure.maxCodaLength = 1;
    config.targets = { phonemeLengthWeights: [[6, 1]], phonemeToSyllableWeights: { 6: [[2, 1]] } };
    Object.assign(config.root.generationWeights.codaLength, {
      polysyllabicNonzero: [[1, 1]], zeroWeightMidWord: 0, zeroWeightEndOfWord: 0,
    });
    const options = { seed: 17, trace: true };
    expect(validateJunction([m], [m], config)).toBe(true);
    const neutral = createGenerator(config);
    expect(neutral.generateWord(options).written.clean).toMatch(/^m[au]mm[au]m$/);
    config.phonology.consonantRules = { junctionArticulation: true };
    expect(validateJunction([m], [m], config)).toBe(false);
    expect(() => createGenerator(config).generateWord(options)).toThrow(/no legal/);
    delete config.phonology.consonantRules;
    config.phonology.invalidClusters.boundary = ["mm"];
    expect(() => createGenerator(config).generateWord(options)).toThrow(/no legal/);
    expect(neutral.generateWord(options).written.clean).toMatch(/^m[au]mm[au]m$/);
  });

  it("keeps the language's own cluster choices and checks explicit restrictions", () => {
    const config = cvLanguage();
    config.phonology.syllableStructure.maxOnsetLength = 2;
    config.root.generationWeights.onsetLength.monosyllabic = [[2, 1]];
    config.root.generationWeights.codaLength.monosyllabicDefault = [[0, 1]];
    config.targets = { phonemeLengthWeights: [[3, 1]], phonemeToSyllableWeights: { 3: [[1, 1]] } };
    const clusters = () => new Set(createGenerator(config).generateWords(300, { seed: 3 }).map(w => w.written.clean.slice(0, 2)));
    expect(clusters()).toEqual(new Set(["km", "mk", "kk", "mm"]));
    config.phonology.consonantRules = { avoidClusterRepetition: true };
    expect(clusters()).toEqual(new Set(["km", "mk"]));
    config.phonology.consonantRules.onsetSonority = true;
    expect(() => clusters()).toThrow(/no legal/);
    Object.assign(config.phonology.consonantRules, { onsetSonority: "yes" });
    expect(() => validateConfig(config)).toThrow(/onsetSonority/);
  });
});
