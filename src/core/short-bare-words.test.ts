import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig, generateWord } from "../index.js";

describe("short English words", () => {
  it.each([
    [45899, "a", "eɪ", 1 / 2],
    [52896, "i", "aɪ", 1 / 3],
  ] as const)("spells seed %i as %s with the race settings", (seed, letter, phoneme, share) => {
    const options = { seed, morphology: true };
    const word = generateWord({ ...options, trace: true });
    const expected = { written: { clean: letter }, pronunciation: phoneme };
    expect(word).toMatchObject(expected);
    expect(generateWord(options)).toMatchObject(expected);
    expect(word.trace).toMatchObject({
      morphology: { template: "bare" },
      selection: {
        status: "accepted", acceptedBy: "exact",
        attemptsExecuted: 1, selectedAttempt: 0, selected: { phonemes: 1, letters: 1 },
      },
      baseSpelling: { surface: letter, edits: [] },
      graphemeSelections: [{ phoneme, selected: letter, emitted: letter }],
      repairs: [],
    });
    const { weights } = word.trace!.graphemeSelections[0];
    expect(weights[0]).toEqual([letter, share]);
    expect(weights.reduce((sum, [, weight]) => sum + weight, 0)).toBeCloseTo(1);
  });

  it.each([
    [26778, "ferry", "ˈfɛ.ri:"],
    [86088, "any", "ˈɛ.ni:"],
    [91270, "over", "ˈəʊ.vɚ"],
    [3005964, "into", "ˌɪnˈtʰu"],
  ] as const)("spells seed %i as %s with its dictionary reading", (seed, clean, pronunciation) => {
    // The common-words race checks the spelling and the reading, however the word was built:
    // into here is the prefix in- on the root to.
    const options = { seed, morphology: true };
    const { trace, ...word } = generateWord({ ...options, trace: true });
    expect(trace).toBeDefined();
    expect(word).toEqual(generateWord(options));
    expect(word).toMatchObject({ written: { clean }, pronunciation });
  });

  it("admits only licensed single letters and retains longer spellings for both vowels", () => {
    const generator = createGenerator({
      ...englishConfig, targets: { ...englishConfig.targets, phonemeLengthWeights: [[1, 1]], phonemeToSyllableWeights: { 1: [[1, 1]] } },
    });
    const words = Array.from({ length: 500 }, (_, seed) => generator.generateWord({ seed, morphology: false }));
    const readings = words.map(w => w.written.clean + "/" + w.pronunciation);
    expect(new Set(readings.filter(s => s.indexOf("/") === 1))).toEqual(new Set(["a/eɪ", "i/aɪ"]));
    // `aye` is no longer drawn: only the dictionary root aye holds it, too few for the writer fit (#486).
    expect(readings).toEqual(expect.arrayContaining(["ay/eɪ", "eye/aɪ"]));
  });

  it("keeps the longer vowel spelling on the first try when single letters are disabled", () => {
    const generator = createGenerator({
      ...englishConfig,
      spelling: {
        ...englishConfig.spelling,
        writtenFormConstraints: { ...englishConfig.spelling.writtenFormConstraints, oneLetterWords: undefined },
      },
    });
    for (const [seed, clean, pronunciation] of [[45899, "ay", "eɪ"], [52896, "eye", "aɪ"]] as const) {
      const word = generator.generateWord({ seed, morphology: true, trace: true });
      expect(word).toMatchObject({ written: { clean }, pronunciation });
      expect(word.trace!.selection).toMatchObject({ attemptsExecuted: 1, acceptedBy: "exact" });
    }
  });

  it.each([
    ["k", "a", 0.5], ["eɪ", "ay", 0.5], ["eɪ", "a", 0], ["aɪ", "i", 1],
  ] as const)("rejects an unusable word rule for /%s/, %s at share %s", (phoneme, letter, share) => {
    expect(() => createGenerator({
      ...englishConfig,
      spelling: {
        ...englishConfig.spelling,
        writtenFormConstraints: { ...englishConfig.spelling.writtenFormConstraints, oneLetterWords: [{ phoneme, letter, share }] },
      },
    })).toThrow(/oneLetterWords/);
  });
});
