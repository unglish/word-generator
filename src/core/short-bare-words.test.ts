import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig, generateWord } from "../index.js";
import { bandedEnglishConfig, generateWord as generateBanded } from "../test-support/banded-english.js";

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
    [136, "ferry", "ˈfɛ.ri:"],
    [1181, "any", "ˈɛ.ni:"],
    [1007413, "even", "ˈi:ˌvɪn"],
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
      ...englishConfig, phonemeLengthWeights: [[1, 1]], phonemeToSyllableWeights: { 1: [[1, 1]] },
    });
    const words = Array.from({ length: 500 }, (_, seed) => generator.generateWord({ seed, morphology: false }));
    const readings = words.map(w => w.written.clean + "/" + w.pronunciation);
    expect(new Set(readings.filter(s => s.indexOf("/") === 1))).toEqual(new Set(["a/eɪ", "i/aɪ"]));
    expect(readings).toEqual(expect.arrayContaining(["ay/eɪ", "eye/aɪ", "aye/aɪ"]));
  });

  it("keeps the longer vowel spelling on the first try when single letters are disabled", () => {
    const generator = createGenerator({
      ...englishConfig,
      writtenFormConstraints: { ...englishConfig.writtenFormConstraints, oneLetterWords: undefined },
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
      writtenFormConstraints: { ...englishConfig.writtenFormConstraints, oneLetterWords: [{ phoneme, letter, share }] },
    })).toThrow(/oneLetterWords/);
  });
});

// English no longer chooses roots by written length. These check the
// schedule it used, from #657 and #664, which a config can still set.
describe("English's former letter-length schedule", () => {
  it.each([
    [589, "bare", "wa", 2, 0],
    [1514, "bare", "ef", 2, 1],
    [48, "bare", "sol", 3, 0],
    [23, "bare", "too", 3, 1],
    [601, "bare", "lea", 3, 0],
    [1341, "prefixed", "rexi", 2, 5],
    [1777, "suffixed", "awing", 2, 5],
  ] as const)("keeps seed %i (%s) on its first eligible attempt", (seed, template, spelling, letters, index) => {
    const word = generateBanded({ seed, morphology: true, syllableCount: 1, trace: true });
    expect(word.written.clean).toBe(spelling);
    expect(word.trace).toMatchObject({
      morphology: { template },
      selection: {
        selected: { syllables: 1, letters, score: { phonemeDistance: 0 } }, selectedAttempt: index,
        attemptsExecuted: index + 1, scheduledRelaxedAfter: index, acceptedBy: "relaxed",
      },
    });
  });

  it.each([
    [4983, "ferry", "ˈfɛ.ri:", 1, 1],
    [1670, "fowsy", "ˈfaʊ.zi:", 2, 2],
    [759, "umat", "ˈʌˌmæt", 3, 3],
    [19951, "alo", "əˈləʊ", 4, 4],
  ] as const)("opens two-syllable lengths on schedule at seed %i (%s)", (seed, clean, pronunciation, opening, winner) => {
    const { trace, ...word } = generateBanded({ seed, morphology: true, trace: true });
    expect(word).toMatchObject({ written: { clean }, pronunciation });
    expect(trace!.selection).toMatchObject({
      status: "accepted", acceptedBy: "relaxed", scheduledRelaxedAfter: opening,
      selectedAttempt: winner, attemptsExecuted: winner + 1,
    });
  });

  it("can give a preferred spelling one more try before keeping five letters", () => {
    const options = { seed: 460, morphology: true, trace: true };
    const early = createGenerator({
      ...bandedEnglishConfig,
      syllableStructure: {
        ...bandedEnglishConfig.syllableStructure,
        letterLengthRelaxedAfter: { bare: { 2: { 5: 1 } } },
      },
    }).generateWord(options);
    expect(early.trace!.selection).toMatchObject({
      selectedAttempt: 1, scheduledRelaxedAfter: 1, selected: { letters: 5, phonemes: 5 },
    });

    const word = generateBanded(options);
    expect(word.trace!.random).toEqual(early.trace!.random);
    expect(word.trace!.selection).toMatchObject({
      selectedAttempt: 2, attemptsExecuted: 3, acceptedBy: "exact",
      selected: { letters: 6, phonemes: 5 }, rejectionReasons: { warmup: 1 },
    });
    expect(word.trace!.selection!.proposedLengths).toContainEqual({ syllables: 2, phonemes: 5, letters: 5, count: 1 });
  });

  it.each([[96, "prefixed"], [187, "suffixed"]] as const)(
    "keeps the full warmup for a five-letter root at seed %i (%s)", (seed, template) => {
      const { trace } = generateBanded({ seed, morphology: true, trace: true });
      expect(trace!.morphology!.template).toBe(template);
      expect(trace!.selection).toMatchObject({
        selected: { syllables: 2, letters: 5 }, selectedAttempt: 3, acceptedBy: "relaxed",
      });
      expect(trace!.selection!.scheduledRelaxedAfter).toBeUndefined();
    },
  );
});
