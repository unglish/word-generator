import { describe, expect, it } from "vitest";
import { createSeededRng, englishConfig, generateWord } from "../../index.js";
import { verifyBaseSpellingEvidence } from "../spelling-evidence.js";

function replay(seed: number, index: number, morphology: boolean, trace: boolean) {
  const rand = createSeededRng(seed);
  // Each word takes two draws for its stream key, independently of retries.
  for (let i = 0; i < 2 * index; i++) rand();
  return generateWord({ rand, morphology, trace });
}

describe("initial spellings in the English pair trigram writer", () => {
  it.each([
    // Original roots pfaw, phoy, phawing and phoys all passed the relaxed gate once replaced.
    [20261217, 66395, false, "faw", "faw", "fɔ", 1],
    [20261217, 24791, true, "foy", "foy", "fɔɪ", 1],
    [3921817393, 7407, true, "fowing", "fow", "ˈfaʊ.ɪŋ", 3],
    [20261221, 4997, true, "foys", "foy", "fɔɪz", 4],
  ] as const)("scores and traces just the selected spelling for %i draw %i", (seed, index, morphology, word, root, ipa, attempt) => {
    const { trace, ...result } = replay(seed, index, morphology, true);
    expect(result).toEqual(replay(seed, index, morphology, false));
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
    { seed: 20261217, index: 2202, original: "phog", reason: "fog misses the length gate on this attempt" },
    { seed: 20261217, index: 1687, original: "khoe", reason: "quo lacks support for the opening sounds" },
  ])("keeps $original because $reason", ({ seed, index, original }) => {
    expect(replay(seed, index, false, true).written.clean).toBe(original);
  });
});
