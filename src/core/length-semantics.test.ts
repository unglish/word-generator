import { describe, expect, it } from "vitest";
import { createGenerator, type LanguageConfig } from "../index.js";
import { bandedEnglishConfig, bandedGenerator } from "../test-support/banded-english.js";
import { findExample } from "../test-support/find-example.js";
import {
  assessAttempt,
  isDecidedRejection,
  scoreGenerationAttempt,
  scoreLetterLength,
  type AcceptanceCriteria,
} from "./length-semantics.js";

// English no longer chooses roots by written length; these run on the band it used.
function generatorWithLengthRules(rules: Partial<LanguageConfig["syllableStructure"]>) {
  return createGenerator({
    ...bandedEnglishConfig,
    syllableStructure: { ...bandedEnglishConfig.syllableStructure, ...rules },
  });
}

describe("letterLengthRelaxedAfter configuration", () => {
  it.each([
    [{ "01": { 2: 5 } }, /invalid syllable-count key/],
    [{ 1: { "02": 5 } }, /invalid letter-length key/],
    [{ 1: { 2: 20 } }, /attempt index/],
    [{ 2: { 5: 1.35 } }, /attempt index must be an integer/],
    [{ 1: { 9: 5 } }, /outside the letter-length band/],
    [{ bare: { 1: { 9: 0 } } }, /bare.*outside the letter-length band/],
    [{ bare: { 1: { 3: 20 } } }, /bare.*attempt index/],
    [{ bare: { 2: { 5: 19.01 } } }, /bare.*attempt index/],
    [{ bare: { 2: { 5: -0.01 } } }, /bare.*attempt index/],
  ])("rejects an unusable schedule %j", (letterLengthRelaxedAfter, message) => {
    expect(() => generatorWithLengthRules({ letterLengthRelaxedAfter })).toThrow(message);
  });

  it("rejects a schedule without letter-length targets", () => {
    expect(() => generatorWithLengthRules({ letterLengthTargets: undefined })).toThrow(/requires letterLengthTargets/);
  });

  it.each([
    ["letter-length entry", { 1: Object.create({ 2: 5 }) }],
    ["syllable-count entry", Object.create({ 1: { 2: 5 } })],
  ])("ignores an inherited %s even when the root is in band", (_, letterLengthRelaxedAfter) => {
    const { options } = findScheduledMonosyllable();
    const baseline = generatorWithLengthRules({ letterLengthRelaxedAfter: undefined });
    const inherited = generatorWithLengthRules({ letterLengthRelaxedAfter });
    expect(inherited.generateWord(options).trace!.selection).toEqual(baseline.generateWord(options).trace!.selection);
  });

  it("stops scheduling a length removed from the band after construction", () => {
    const letterLengthTargets: LanguageConfig["syllableStructure"]["letterLengthTargets"] = { 1: [2, 4, 6, 8] };
    const scheduled = generatorWithLengthRules({ letterLengthTargets, letterLengthRelaxedAfter: delayed });
    const { options } = findScheduledMonosyllable(scheduled);
    letterLengthTargets[1][0] = 3;

    const baseline = generatorWithLengthRules({ letterLengthTargets, letterLengthRelaxedAfter: undefined });
    expect(scheduled.generateWord(options)).toEqual(baseline.generateWord(options));
  });

  it("rescores proposals when the peak moves after construction", () => {
    const letterLengthTargets: LanguageConfig["syllableStructure"]["letterLengthTargets"] = { 1: [2, 4, 6, 8] };
    const scheduled = generatorWithLengthRules({ letterLengthTargets, letterLengthRelaxedAfter: delayed });
    const { options } = findScheduledMonosyllable(scheduled);
    letterLengthTargets[1][1] = 2;

    const fresh = generatorWithLengthRules({ letterLengthTargets, letterLengthRelaxedAfter: delayed });
    const selection = scheduled.generateWord(options).trace!.selection;
    expect(selection).toEqual(fresh.generateWord(options).trace!.selection);
    expect(selection).toMatchObject({ acceptedBy: "exact", selected: { score: { letterPenalty: 0 } } });
    expect(selection?.scheduledRelaxedAfter).toBeUndefined();
  });

  it("ignores an attempt index made invalid after construction", () => {
    const letterLengthRelaxedAfter = { 1: { 2: 5 } };
    const scheduled = generatorWithLengthRules({ letterLengthRelaxedAfter });
    const { options } = findScheduledMonosyllable(scheduled);
    letterLengthRelaxedAfter[1][2] = -1;

    const baseline = generatorWithLengthRules({ letterLengthRelaxedAfter: undefined });
    expect(scheduled.generateWord(options)).toEqual(baseline.generateWord(options));
  });

  it("keeps a root already eligible under the global policy", () => {
    const letterLengthTargets: LanguageConfig["syllableStructure"]["letterLengthTargets"] = { 1: [2, 3, 6, 8] };
    const baseline = generatorWithLengthRules({ letterLengthTargets, letterLengthRelaxedAfter: undefined });
    const scheduled = generatorWithLengthRules({ letterLengthTargets, letterLengthRelaxedAfter: delayed });
    const { word, options } = findExample(word => {
      const selection = word.trace!.selection!;
      return selection.acceptedBy === "relaxed" && selection.selected.letters === 2
        && selection.selectedAttempt < 5;
    }, {
      generator: baseline,
      property: "a two-letter root that passes global acceptance before attempt 5",
      // English's pair trigram writes two-letter monosyllables rarely: the
      // first five of these fall between seeds 3,442 and 10,523 (#604 W6).
      limit: 10_000,
      options: { syllableCount: 1, morphology: false },
    });
    expect(scheduled.generateWord(options)).toEqual(word);
  });

  it("counts rejections against the published global thresholds", () => {
    const baseline = generatorWithLengthRules({ letterLengthRelaxedAfter: undefined });
    const { word, options } = findExample(word => {
      const selection = word.trace!.selection!;
      return selection.acceptedBy === "exact" && selection.selectedAttempt === 4
        && selection.proposedLengths.some(bin => bin.syllables === 1 && bin.letters === 2);
    }, {
      generator: baseline,
      property: "an exact match that follows a two-letter rejection before the schedule opens",
      // The fitted engine first proposes this particular four-retry path at seed 957.
      limit: 2_000,
      options: { syllableCount: 1, morphology: false },
    });
    expect(generatorWithLengthRules({ letterLengthRelaxedAfter: delayed }).generateWord(options).trace!.selection).toEqual(word.trace!.selection);
  });
});

const delayed = { 1: { 2: 5 } };
function findScheduledMonosyllable(generator = generatorWithLengthRules({ letterLengthRelaxedAfter: delayed })) {
  return findExample(word => word.trace!.selection!.scheduledRelaxedAfter === 5, {
    generator,
    property: "a root whose two-letter spelling requires the schedule",
    limit: 2_000,
    options: { syllableCount: 1, morphology: false },
  });
}

describe("letterLengthRelaxedAfter acceptance", () => {
  const globalCriteria: AcceptanceCriteria = {
    warmupAttempts: 3,
    relaxedLetterPenalty: 0.5,
  };
  const monoTargets: Record<number, [number, number, number, number]> = { 1: [2, 4, 6, 8] };

  it("leaves band scoring unchanged when the override map is absent", () => {
    // Length 2 is two steps below peakMin 4 → edgeDistance 2 → penalty 1.
    expect(scoreLetterLength(2, 1, monoTargets)).toBe(1);
    expect(scoreLetterLength(3, 1, monoTargets)).toBe(0.5);
    expect(scoreLetterLength(4, 1, monoTargets)).toBe(0);
  });

  it("opens relaxed acceptance at the scheduled index", () => {
    const score = scoreGenerationAttempt(3, 3, 2, 1, monoTargets);
    expect(score.letterPenalty).toBe(1);
    expect(assessAttempt(score, 5, globalCriteria).acceptedBy).toBeNull();
    expect(assessAttempt(score, 4, globalCriteria, 5).acceptedBy).toBeNull();
    expect(assessAttempt(score, 5, globalCriteria, 5)).toMatchObject({
      acceptedBy: "relaxed",
      scheduledRelaxedAfter: 5,
    });
    expect(assessAttempt(score, 0, globalCriteria, 0)).toMatchObject({
      acceptedBy: "relaxed",
      scheduledRelaxedAfter: 0,
    });
  });

  it("still requires the target phoneme count", () => {
    const score = scoreGenerationAttempt(2, 3, 2, 1, monoTargets);
    expect(assessAttempt(score, 5, globalCriteria, 5)).toMatchObject({
      acceptedBy: null,
      failed: { phonemeTarget: true, letterLength: true, warmup: false },
    });
  });
});

describe("English's former letterLengthRelaxedAfter schedule", () => {
  it("accepts a traced two-letter root earlier with the schedule than without it", () => {
    const generator = generatorWithLengthRules({ letterLengthRelaxedAfter: undefined });
    const { word, options } = findExample(word => {
      const selection = word.trace?.selection;
      return selection?.acceptedBy === "relaxed" && selection.selected.letters === 2
        && selection.attemptsExecuted < selection.criteria.maxAttempts;
    }, {
      generator: bandedGenerator,
      property: "a two-letter root accepted before the retry limit",
      limit: 2_000,
      options: { syllableCount: 1, morphology: false },
    });
    const selection = word.trace!.selection!;
    expect(selection.criteria).toMatchObject({ warmupAttempts: 3, relaxedLetterPenalty: 0.5 });
    expect([0, 1]).toContain(selection.scheduledRelaxedAfter);
    expect(selection.selected.score).toMatchObject({ phonemeDistance: 0, letterPenalty: 1 });
    expect(selection.selectedAttempt).toBeGreaterThanOrEqual(selection.scheduledRelaxedAfter!);

    const baseline = generator.generateWord(options).trace!.selection!;
    expect(baseline.criteria).toEqual(selection.criteria);
    expect(baseline.scheduledRelaxedAfter).toBeUndefined();
    expect(baseline.attemptsExecuted).toBeGreaterThan(selection.attemptsExecuted);
  });
});

describe("isDecidedRejection", () => {
  it("never decides an attempt that hits its phoneme target", () => {
    expect(isDecidedRejection(0, 0)).toBe(false);
    expect(isDecidedRejection(0, Infinity)).toBe(false);
  });

  it("never decides the first attempt, which always becomes the fallback", () => {
    expect(isDecidedRejection(5, Infinity)).toBe(false);
  });

  it("decides a miss only when even a perfect spelling could not beat the best score", () => {
    expect(isDecidedRejection(1, 2)).toBe(true);
    expect(isDecidedRejection(1, 1.5)).toBe(true);
    expect(isDecidedRejection(1, 2.5)).toBe(false);
  });

  it("matches the score bound for every letter length", () => {
    const targets: Record<number, [number, number, number, number]> = { 2: [4, 5, 7, 9] };
    for (const best of [0.5, 2, 3, 4.5, 6]) {
      for (let letters = 0; letters <= 15; letters++) {
        const score = scoreGenerationAttempt(8, 6, letters, 2, targets);
        // A decided attempt must never be able to replace the best (strictly lower total).
        if (isDecidedRejection(score.phonemeDistance, best)) expect(score.total < best).toBe(false);
      }
    }
  });
});
