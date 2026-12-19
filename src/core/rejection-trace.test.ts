import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig, generateWord } from "../index.js";
import { bandedEnglishConfig, bandedGenerator, generateWords as generateBandedWords } from "../test-support/banded-english.js";
import type { Word } from "../types.js";
import { scoreGenerationAttempt } from "./length-semantics.js";
import { findExample } from "../test-support/find-example.js";
import { expectSameWordsAndDraws } from "../test-support/expect-same-draws.js";

function phones(word: Word): number {
  return word.syllables.reduce((count, syllable) => count + syllable.onset.length + syllable.nucleus.length + syllable.coda.length, 0);
}

describe("complete rejection accounting", () => {
  it("distinguishes executed attempts from an early selected fallback", () => {
    const targets: Record<number, [number, number, number, number]> = { 1: [1000, 1000, 1000, 1000] };
    const generator = createGenerator({ ...englishConfig, syllableStructure: { ...englishConfig.syllableStructure, letterLengthTargets: targets, letterLengthRelaxedAfter: undefined } });
    // Every attempt is rejected; "early" means the best-scoring one was not the last.
    const { word } = findExample(word => word.trace!.selection!.selectedAttempt < word.trace!.selection!.attemptsExecuted - 1, {
      property: "a fallback selecting an attempt before the last", limit: 50, generator, options: { syllableCount: 1, morphology: false },
    });
    const selection = word.trace!.selection!;
    const maxAttempts = selection.criteria.maxAttempts;
    expect(selection).toMatchObject({ status: "fallback", acceptedBy: null, attemptsExecuted: maxAttempts, rejectedAttempts: maxAttempts });
    expect(word.trace!.attempts).toBe(maxAttempts - 1);
    expect(selection.rejectionReasons.letterLength).toBe(maxAttempts);
    expect(selection.proposedLengths.reduce((sum, bin) => sum + bin.count, 0)).toBe(maxAttempts);
    const minimumScore = Math.min(...selection.proposedLengths.map(bin => scoreGenerationAttempt(
      bin.phonemes, word.trace!.targetPhonemeCount!, bin.letters, bin.syllables, targets,
    ).total));
    expect(selection.selected.score.total).toBe(minimumScore);
    expect(selection.selected).toMatchObject({ syllables: word.syllables.length, phonemes: phones(word), letters: word.written.clean.length });
  });

  it("identifies global relaxed acceptance after warmup", () => {
    const { word } = findExample(word => {
      const selection = word.trace!.selection!;
      return selection.acceptedBy === "relaxed" && selection.scheduledRelaxedAfter === undefined;
    }, {
      // English no longer chooses roots by written length; this runs on the band it used.
      property: "a global relaxed acceptance", limit: 200, generator: bandedGenerator, options: { morphology: false },
    });
    const selection = word.trace!.selection!;
    const lastAttempt = selection.attemptsExecuted - 1;
    expect(selection).toMatchObject({ status: "accepted", acceptedBy: "relaxed", selectedAttempt: lastAttempt, rejectedAttempts: lastAttempt });
    expect(selection.selected.score.phonemeDistance).toBe(0);
    expect(selection.selected.score.letterPenalty).toBeGreaterThan(0);
    expect(selection.selected.score.letterPenalty).toBeLessThanOrEqual(selection.criteria.relaxedLetterPenalty);
    expect(selection.selectedAttempt).toBeGreaterThanOrEqual(selection.criteria.warmupAttempts);
  });

  it("reports the first exact acceptance without inventing rejections", () => {
    const generator = createGenerator({ ...englishConfig, syllableStructure: { ...englishConfig.syllableStructure, letterLengthTargets: undefined, letterLengthRelaxedAfter: undefined } });
    const { word } = findExample(word => word.trace!.selection!.selectedAttempt === 0, {
      property: "a root accepted on its first attempt", limit: 50, generator, options: { morphology: false },
    });
    const selection = word.trace!.selection!;
    expect(selection.status).toBe("accepted");
    expect(selection.acceptedBy).toBe("exact");
    expect(selection.attemptsExecuted).toBe(1);
    expect(selection.rejectionReasons).toEqual({ phonemeTarget: 0, letterLength: 0, warmup: 0 });
    expect(selection.selected.score.total).toBe(0);
    expect(selection.rejectedAttempts).toBe(selection.attemptsExecuted - 1);
    expect(selection.selectedAttempt).toBe(selection.attemptsExecuted - 1);
  });

  it.each([false, true])("tracing preserves outputs and stage draws with morphology=%s", morphology => {
    for (let seed = 97412; seed < 97412 + 500; seed++) {
      const [traced] = expectSameWordsAndDraws(
        () => generateWord({ seed, morphology, trace: true }), () => generateWord({ seed, morphology }), `seed ${seed}`);
      expect(traced.trace!.selection).toBeDefined();
    }
  });

  it("keeps totals and root proposal multiplicities coherent across morphological strata", () => {
    // The band it used gives English roots all three outcomes.
    const words = generateBandedWords(2_000, { seed: 192837, morphology: true, trace: true });
    const outcomes = new Set<string>();
    const morphologies = new Set<string>();
    let sawPruned = false;
    for (const word of words) {
      const trace = word.trace!;
      const selection = trace.selection!;
      outcomes.add(selection.acceptedBy ?? selection.status);
      morphologies.add(trace.morphology?.template ?? "bare");
      expect(trace.attempts).toBe(selection.attemptsExecuted - 1);
      expect(selection.selectedAttempt).toBeLessThan(selection.attemptsExecuted);
      expect(selection.attemptsExecuted).toBeLessThanOrEqual(selection.criteria.maxAttempts);
      const proposed = selection.proposedLengths.reduce((sum, bin) => sum + bin.count, 0);
      const pruned = selection.prunedLengths.reduce((sum, bin) => sum + bin.count, 0);
      expect(proposed + pruned).toBe(selection.attemptsExecuted);
      if (pruned > 0) sawPruned = true;
      // A pruned attempt misses its phoneme target and could not beat the selected score.
      for (const bin of selection.prunedLengths) {
        const distance = Math.abs(bin.phonemes - trace.targetPhonemeCount!);
        expect(distance).toBeGreaterThan(0);
        expect(distance * 2).toBeGreaterThanOrEqual(selection.selected.score.total);
      }
      expect(selection.rejectedAttempts).toBe(selection.attemptsExecuted - (selection.status === "accepted" ? 1 : 0));
      expect(Object.values(selection.rejectionReasons).reduce((sum, value) => sum + value, 0)).toBeGreaterThanOrEqual(selection.rejectedAttempts);
      const { selected } = selection;
      expect(selected.score).toEqual(scoreGenerationAttempt(selected.phonemes, trace.targetPhonemeCount!, selected.letters, selected.syllables, bandedEnglishConfig.syllableStructure.letterLengthTargets));
      // Selection scores the root; only words without attached affixes share its lengths.
      if (!trace.morphology || trace.morphology.template === "bare") {
        const addedLetters = trace.baseSpelling?.edits
          .filter(edit => edit.rule === "medialOnsetDoubling" || edit.rule === "medialClosureSpelling")
          .reduce((total, edit) => total + edit.after.length - edit.before.length, 0) ?? 0;
        expect(selected).toMatchObject({
          syllables: word.syllables.length,
          phonemes: phones(word),
          letters: word.written.clean.length - addedLetters,
        });
        expect(scoreGenerationAttempt(
          selected.phonemes, trace.targetPhonemeCount!, word.written.clean.length,
          selected.syllables, bandedEnglishConfig.syllableStructure.letterLengthTargets,
        )).toEqual(selected.score);
      }
    }
    expect(outcomes).toEqual(new Set(["exact", "relaxed", "fallback"]));
    expect(morphologies).toEqual(new Set(["bare", "prefixed", "suffixed", "both"]));
    expect(sawPruned).toBe(true);
  });
});
