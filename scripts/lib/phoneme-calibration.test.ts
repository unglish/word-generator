import { describe, expect, it } from "vitest";
import { proposeLimits, type SeedResult } from "./phoneme-calibration.js";

const sample: SeedResult[] = [1, 2, 3].map((seed, i) => ({
  seed,
  draws: 1000,
  normalizationLosses: 0,
  sharedPearsonR: 0.99,
  totalVariationPct: 1 + i * 0.1,
  nonCmuMassPct: 0,
  maxOverRepresentation: 1.5,
  maxOverPhoneme: "ə",
  minRepresentation: 0.9 + i * 0.01,
  minRepPhoneme: "ʒ",
  maxAbsoluteGapPct: 0.4,
  maxGapPhoneme: "ə",
  cmuOnlyKeyCount: 0,
}));

describe("phoneme calibration coverage policy", () => {
  it("extends both ends of the observed range by three sample standard deviations", () => {
    const limits = proposeLimits(sample, 3);
    expect(Object.fromEntries(limits.map(({ limit, proposed }) => [limit, proposed]))).toEqual({
      maxTotalVariationPct: 1.5,
      maxOverRepresentation: 1.5,
      minRepresentation: 0.87,
      maxAbsoluteGapPct: 0.4,
      maxGeneratedOnlyMassPct: 0,
      maxCmuOnlyKeyCount: 0,
    });
  });

  it("rejects a consistently missing CMU phoneme instead of allowing it", () => {
    const results = sample.slice(0, 2).map(result => ({ ...result, cmuOnlyKeyCount: 1 }));
    expect(() => proposeLimits(results, 3)).toThrow(
      `seed ${results[0].seed}: 1 missing CMU phonemes (required: 0)`,
    );
  });

  it("rejects constant non-CMU mass instead of allowing it", () => {
    const results = sample.slice(0, 2).map(result => ({ ...result, nonCmuMassPct: 0.2 }));
    expect(() => proposeLimits(results, 3)).toThrow(
      `seed ${results[0].seed}: non-CMU generated mass 0.2% (required: 0%)`,
    );
  });

  it("reports every failing seed even if other seeds meet coverage requirements", () => {
    const results = sample.map(result => ({ ...result }));
    results[1].cmuOnlyKeyCount = 1;
    results[2].nonCmuMassPct = 0.000001;
    expect(() => proposeLimits(results, 3)).toThrow(
      `seed ${results[1].seed}: 1 missing CMU phonemes (required: 0)\n` +
      `seed ${results[2].seed}: non-CMU generated mass 0.000001% (required: 0%)`,
    );
  });

  it("continues to reject normalization losses before proposing limits", () => {
    const results = sample.slice(0, 2).map(result => ({ ...result, normalizationLosses: 1 }));
    expect(() => proposeLimits(results, 3)).toThrow(`seed ${results[0].seed}: 1 rejected phoneme tokens`);
  });
});

it("calibrates stage length metrics only when the entire stream set observed them", () => {
  const rows = [
    { ...sample[0], finishedSyllableTV: 0.2, finishedMeanSyllableGap: 0.001 },
    { ...sample[1], finishedSyllableTV: 0.4, finishedMeanSyllableGap: 0.003 },
  ];
  const proposals = proposeLimits(rows, 0);
  expect(proposals.find(item => item.limit === "maxFinishedSyllableTV")?.proposed).toBe(0.4);
  expect(proposals.find(item => item.limit === "maxFinishedMeanSyllableGap")?.proposed).toBe(0.003);
  expect(proposals.some(item => item.limit === "maxRootFinalCodaTV")).toBe(false);
  expect(() => proposeLimits([rows[0], sample[1]], 3)).toThrow("Incomplete calibration");
});
