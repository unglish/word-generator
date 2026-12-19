import { describe, expect, it } from "vitest";
import { createGenerator, createSeededRng } from "../../index.js";
import { bandedEnglishConfig as englishConfig, generateWord } from "../../test-support/banded-english.js";
import { verifyBaseSpellingEvidence } from "../spelling-evidence.js";

// These witnesses come from English's former written-length band (#664), so
// they run on that band. Keep the delayed schedule for witnesses where the
// length check used to reject the shorter spelling or the entire first attempt.
const rules = englishConfig.syllableStructure;
const delayed = createGenerator({
  ...englishConfig,
  syllableStructure: {
    ...rules,
    letterLengthRelaxedAfter: {
      ...rules.letterLengthRelaxedAfter,
      bare: { ...rules.letterLengthRelaxedAfter?.bare, 1: { 1: 0, 2: 2, 3: 1 } },
    },
  },
});

function replay(seed: number, index: number, morphology: boolean, trace: boolean, generate = generateWord) {
  const rand = createSeededRng(seed);
  // Each word takes two draws for its stream key, independently of retries.
  for (let i = 0; i < 2 * index; i++) rand();
  return generate({ rand, morphology, trace });
}

describe("initial spellings in the English pair trigram writer", () => {
  it("can keep foy instead of phoy on the first attempt with the same sounds and roll", () => {
    const options = { seed: 124, morphology: false, syllableCount: 1, trace: true };
    const before = delayed.generateWord(options);
    const after = generateWord(options);
    expect(before).toMatchObject({
      written: { clean: "phoy" }, pronunciation: "fɔɪ", trace: { selection: { selectedAttempt: 0 } },
    });
    expect(after).toMatchObject({
      written: { clean: "foy" }, pronunciation: before.pronunciation,
      trace: { selection: { selectedAttempt: 0, attemptsExecuted: 1, scheduledRelaxedAfter: 0 }, repairs: [] },
    });
    expect(after.trace!.graphemeSelections[0]).toMatchObject({
      phoneme: "f", emitted: "f", roll: before.trace!.graphemeSelections[0].roll,
    });
    verifyBaseSpellingEvidence(after.trace!.baseSpelling!, englishConfig);
  });

  it.each([
    // Original roots pfaw, phoy, phawing and phoys all passed the relaxed gate once replaced.
    [20261217, 66395, false, "faw", "faw", "fɔ", 1, delayed.generateWord],
    [20261217, 24791, true, "foy", "foy", "fɔɪ", 1, delayed.generateWord],
    [3921817393, 7407, true, "fowing", "fow", "ˈfaʊ.ɪŋ", 3, generateWord],
    [20261221, 4997, true, "foys", "foy", "fɔɪz", 4, generateWord],
  ] as const)("scores and traces just the selected spelling for %i draw %i", (seed, index, morphology, word, root, ipa, attempt, generate) => {
    const { trace, ...result } = replay(seed, index, morphology, true, generate);
    expect(result).toEqual(replay(seed, index, morphology, false, generate));
    expect(result.written.clean).toBe(word);
    expect(result.pronunciation).toBe(ipa);
    expect(trace!.graphemeSelections.map(g => g.selected).join("")).toBe(root);
    expect(trace!.selection).toMatchObject({
      selectedAttempt: attempt, attemptsExecuted: attempt + 1, acceptedBy: "relaxed",
      selected: { letters: root.length, score: { letterPenalty: 0.5 } },
    });
    verifyBaseSpellingEvidence(trace!.baseSpelling!, englishConfig);
  });

  it.each([
    { seed: 20261217, index: 6029, original: "kheory", reason: "ch could suggest a different consonant" },
    { seed: 20261217, index: 2202, original: "phog", reason: "fog misses the delayed length gate", generate: delayed.generateWord },
    { seed: 20261217, index: 1687, original: "khoe", reason: "quo lacks support for the opening sounds" },
  ])("keeps $original because $reason", ({ seed, index, original, generate }) => {
    expect(replay(seed, index, false, true, generate).written.clean).toBe(original);
  });
});
