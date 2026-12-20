import { describe, expect, it } from "vitest";
import { generateWord } from "../index.js";
import type { Word } from "../types.js";
import { scoreGenerationAttempt } from "./length-semantics.js";
import { findExample } from "../test-support/find-example.js";
import { expectSameWordsAndDraws } from "../test-support/expect-same-draws.js";

function phones(word: Word): number {
  return word.syllables.reduce((count, syllable) => count + syllable.onset.length + syllable.nucleus.length + syllable.coda.length, 0);
}

describe("complete rejection accounting", () => {
  it("reports the first exact acceptance without inventing rejections", () => {
    const { word } = findExample(word => word.trace!.selection!.selectedAttempt === 0, {
      property: "a root accepted on its first attempt", limit: 50, options: { morphology: false },
    });
    const selection = word.trace!.selection!;
    expect(selection.status).toBe("accepted");
    expect(selection.acceptedBy).toBe("exact");
    expect(selection.attemptsExecuted).toBe(1);
    expect(selection.rejectionReasons).toEqual({ phonemeTarget: 0 });
    expect(selection.selected.score.total).toBe(0);
    expect(selection.rejectedAttempts).toBe(0);
    expect(selection.selectedAttempt).toBe(0);
  });

  it.each([false, true])("tracing preserves outputs and stage draws with morphology=%s", morphology => {
    for (let seed = 97412; seed < 97412 + 300; seed++) {
      const [traced] = expectSameWordsAndDraws(
        () => generateWord({ seed, morphology, trace: true }), () => generateWord({ seed, morphology }), `seed ${seed}`);
      expect(traced.trace!.selection).toBeDefined();
    }
  });

  it("keeps totals and root proposal multiplicities coherent across morphological strata", () => {
    const morphologies = new Set<string>();
    for (let seed = 192837; seed < 192837 + 1_000; seed++) {
      const word = generateWord({ seed, morphology: true, trace: true });
      const trace = word.trace!;
      const selection = trace.selection!;
      morphologies.add(trace.morphology?.template ?? "bare");
      expect(trace.attempts).toBe(selection.attemptsExecuted - 1);
      expect(selection.selectedAttempt).toBeLessThan(selection.attemptsExecuted);
      expect(selection.attemptsExecuted).toBeLessThanOrEqual(selection.criteria.maxAttempts);
      const proposed = selection.proposedLengths.reduce((sum, bin) => sum + bin.count, 0);
      const pruned = selection.prunedLengths.reduce((sum, bin) => sum + bin.count, 0);
      expect(proposed + pruned).toBe(selection.attemptsExecuted);
      for (const bin of selection.prunedLengths) {
        const distance = Math.abs(bin.phonemes - trace.targetPhonemeCount!);
        expect(distance).toBeGreaterThan(0);
        expect(distance * 2).toBeGreaterThanOrEqual(selection.selected.score.total);
      }
      expect(selection.rejectedAttempts).toBe(selection.attemptsExecuted - Number(selection.status === "accepted"));
      expect(selection.rejectionReasons.phonemeTarget).toBe(selection.rejectedAttempts);
      const { selected } = selection;
      expect(selected.score).toEqual(scoreGenerationAttempt(selected.phonemes, trace.targetPhonemeCount!));
      if (!trace.morphology || trace.morphology.template === "bare") {
        expect(selected).toMatchObject({
          syllables: word.syllables.length,
          phonemes: phones(word),
          letters: word.written.clean.length,
        });
      }
    }
    expect(morphologies).toEqual(new Set(["bare", "prefixed", "suffixed", "both"]));
  });
});
