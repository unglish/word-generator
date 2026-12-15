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
    // Original roots phow, kheadena, pfaw and phaw all passed the exact gate.
    [2089697863, 63, true, "fow", "fow", "faʊ", 3],
    [2089697863, 142237, false, "kedena", "kedena", "ˈkʰɛˌdi:.nə", 6],
    [3921817393, 1095, true, "faws", "faw", "fɔz", 4],
    [69212153, 32283, true, "disfawing", "faw", "ˌdɪsˈfɔ.ɪŋ", 4],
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
    { seed: 1696751198, index: 753, original: "kheathy", reason: "ch could suggest a different consonant" },
    { seed: 2380207674, index: 30, original: "pha", reason: "fa misses the length gate on this attempt" },
    { seed: 772709128, index: 9805, original: "khoe", reason: "quo lacks support for the opening sounds" },
  ])("keeps $original because $reason", ({ seed, index, original }) => {
    expect(replay(seed, index, false, true).written.clean).toBe(original);
  });
});
