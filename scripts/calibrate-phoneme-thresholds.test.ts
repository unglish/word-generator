import { describe, expect, it } from "vitest";
import { evenlySpacedSeeds, overlappingSeeds, proposeLimits, type SeedResult } from "./calibrate-phoneme-thresholds.js";

const sample: SeedResult[] = [1, 2, 3].map((seed, i) => ({
  seed,
  rejected: 0,
  measured: {
    maxTotalVariationPct: 1 + i * 0.1,
    maxOverRepresentation: 1.5,
    minRepresentation: 0.9 + i * 0.01,
    maxAbsoluteGapPct: 0.4,
    maxGeneratedOnlyMassPct: 0,
    maxCmuOnlyKeyCount: 0,
  },
  sharedPearsonR: 0.99,
  phonemes: [],
}));
const withMeasured = (result: SeedResult, measured: SeedResult["measured"]): SeedResult =>
  ({ ...result, measured: { ...result.measured, ...measured } });
const proposed = (results: SeedResult[], k: number) =>
  Object.fromEntries(proposeLimits(results, k).map(({ limit, proposed }) => [limit, proposed]));

describe("phoneme calibration coverage policy", () => {
  it("extends both ends of the observed range by three sample standard deviations", () => {
    expect(proposed(sample, 3)).toEqual({
      maxTotalVariationPct: 1.5,
      maxOverRepresentation: 1.5,
      minRepresentation: 0.87,
      maxAbsoluteGapPct: 0.4,
      maxGeneratedOnlyMassPct: 0,
      maxCmuOnlyKeyCount: 0,
    });
  });

  it("rejects a consistently missing CMU phoneme instead of allowing it", () => {
    const results = sample.slice(0, 2).map(result => withMeasured(result, { maxCmuOnlyKeyCount: 1 }));
    expect(() => proposeLimits(results, 3)).toThrow("seed 1: 1 missing CMU phonemes (required: 0)");
  });

  it("rejects constant non-CMU mass instead of allowing it", () => {
    const results = sample.slice(0, 2).map(result => withMeasured(result, { maxGeneratedOnlyMassPct: 0.2 }));
    expect(() => proposeLimits(results, 3)).toThrow("seed 1: non-CMU generated mass 0.2% (required: 0%)");
  });

  it("reports every failing seed even if other seeds meet coverage requirements", () => {
    const [first, second, third] = sample;
    const results = [
      first,
      withMeasured(second, { maxCmuOnlyKeyCount: 1 }),
      withMeasured(third, { maxGeneratedOnlyMassPct: 0.000001 }),
    ];
    expect(() => proposeLimits(results, 3)).toThrow(
      "seed 2: 1 missing CMU phonemes (required: 0)\nseed 3: non-CMU generated mass 0.000001% (required: 0%)",
    );
  });

  it("rejects normalization losses before proposing limits", () => {
    const results = sample.slice(0, 2).map(result => ({ ...result, rejected: 1 }));
    expect(() => proposeLimits(results, 3)).toThrow("seed 1: 1 rejected phoneme tokens");
  });

  it("proposes the length limits that the stage measured, and no others", () => {
    const limits = proposed([
      withMeasured(sample[0], { maxFinishedSyllableTV: 0.2, maxFinishedMeanSyllableGap: 0.001 }),
      withMeasured(sample[1], { maxFinishedSyllableTV: 0.4, maxFinishedMeanSyllableGap: 0.003 }),
    ], 0);
    expect(limits).toMatchObject({ maxFinishedSyllableTV: 0.4, maxFinishedMeanSyllableGap: 0.003 });
    expect(limits).not.toHaveProperty("maxRootFinalCodaTV");
  });
});

describe("phoneme calibration seeds", () => {
  it("are spaced so that no run reuses another's random numbers", () => {
    const seeds = evenlySpacedSeeds(30);
    expect(seeds.slice(0, 4)).toEqual([42, 2315973202, 336979066, 2652952226]);
    expect(overlappingSeeds(seeds)).toEqual([]);
  });

  it("are refused when one run goes on into another", () => {
    const INCREMENT = 0x6d2b79f5;
    expect(overlappingSeeds([7, 42, (42 + INCREMENT) >>> 0])).toEqual([42]);
  });
});
