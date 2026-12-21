import { expect, it } from "vitest";
import {
  adjustedOdds, boundedShift, calibrateLength, calibrateShift, finalOnly, fitEqualLengthTransfers,
  lengthAdjustment, lengthShift, lengthTransfer, rimeAdjustment, savedSyllables, sOnlyOddsLimit,
  syllableAdjustment, splitRimeCalibration,
} from "../corpus/inflection-fit.js";

it("limits the odds more as evidence for -s alone grows and leaves mixed rimes alone", () => {
  expect(sOnlyOddsLimit([0, 8])).toBe(0.5);
  expect(sOnlyOddsLimit([0, 32])).toBe(0.2);
  expect(sOnlyOddsLimit([1, 32])).toBeUndefined();
  expect(sOnlyOddsLimit([0, 0])).toBeUndefined();
});

it("accounts for other suffixes and protects well-supported rimes near the prior", () => {
  const common = rimeAdjustment([400, 300], 1000, 0.8, 0.5);
  const rare = rimeAdjustment([4, 3], 10, 0.8, 0.5);
  expect(common.correction).toBeCloseTo(316 / 416);
  expect(common.weight).toBeLessThan(rare.weight);
  expect(adjustedOdds(common, Math.log(5))).toBeCloseTo(common.correction, 2);
  expect(adjustedOdds(rare, Math.log(5))).toBeGreaterThan(rare.correction);
  expect(rimeAdjustment([40, 40], 100, 0.8, 0.5).correction).toBe(1);
  expect(adjustedOdds(rimeAdjustment([0, 50], 50, 0.8, 0.5), -1)).toBeGreaterThan(0);
});

it("tapers the shared shift only when syllable observations exceed twice the prior", () => {
  const parent = { correction: 0.8, weight: 0.6 };
  expect(lengthAdjustment(parent, [16, 16])).toBe(parent);
  expect(lengthAdjustment(parent, [16, 48])).toEqual({ correction: 0.8, weight: 0.3 });
  expect(syllableAdjustment(parent, [16, 48])).toBeUndefined();
  expect(syllableAdjustment(parent, [32, 96])).toEqual({ correction: 0.8, weight: 0.3 });
  expect(syllableAdjustment(parent, [256, 0])).toEqual({ correction: 0.8, weight: 0.15 });
});

it("splits a rime only when one syllable has a majority and over 64 observations remain", () => {
  const syllables = new Map([["main", 120], ["other", 95]]);
  const split = (n: number) => splitRimeCalibration("rime", syllables, {
    rime: [60, 100], main: [10, n - 10], other: [50, 110 - n],
  }, 0.8, 1);
  expect(split(80)).toBeUndefined();
  expect(split(96)).toBeUndefined();
  expect(split(95)!.bySyllable.has("main")).toBe(false);
});

it("uses the remaining onsets for fallback and counts other suffixes in the local estimate", () => {
  const syllables = new Map([["main", 120], ["a", 30], ["b", 40], ["c", 30], ["rare", 2]]);
  const split = splitRimeCalibration("rime", syllables, {
    rime: [40, 140], main: [10, 90], a: [15, 10], b: [15, 10], c: [0, 30],
  }, 0.8, 1)!;
  // After removing the majority, the remaining counts are 30 and 50.
  expect(split.byRime).toBeCloseTo((31 / 51) / (41 / 141));
  expect([...split.bySyllable.keys()]).toEqual(["a", "b", "c"]);
  expect(split.bySyllable.get("a")).toBeGreaterThan(split.bySyllable.get("b")!);
  expect(split.bySyllable.get("c")).toBeGreaterThan(0);
});

it("borrows from the unsplit rime only when it predicts the observed count more closely", () => {
  const syllables = new Map([["main", 150], ["child", 20], ["rest", 80]]);
  const split = (multiplier: number) => splitRimeCalibration("rime", syllables, {
    rime: [100, 100], main: [80, 40], child: [8, 8], rest: [12, 52],
  }, 0.8, multiplier)!;
  // The child has even odds before calibration. The remaining onsets
  // supply 20 of 80, plus one vote on each side.
  const local = (8 + 4 * (21 / 82)) / (16 + 4);
  const blended = (16 * local + 32 * 0.5) / (16 + 32);
  expect(split(1).bySyllable.get("child")).toBeCloseTo(blended / (1 - blended), 10);
  expect(split(3).bySyllable.get("child")).toBeCloseTo(local / (1 - local), 10);
  expect(split(1).byRime).toBe(split(3).byRime);
});

it("calibrates the mean with different local corrections and shared shifts", () => {
  const samples = [
    { probability: 0.25, adjustment: finalOnly },
    { probability: 0.5, adjustment: { correction: 0.5, weight: 0.5 } },
  ];
  // A shift of log(4) multiplies the first odds by 4 and the second by 1.
  const shift = calibrateShift(samples, (4 / 7 + 0.5) / 2);
  expect(shift).toBeCloseTo(Math.log(4), 8);
  expect(() => calibrateShift([], 0.5)).toThrow(/Invalid/);
});

it("balances added and removed syllables while accounting for a fixed shift", () => {
  const sample = { probability: 0.5, adjustment: finalOnly };
  // At log(9/7) the first two probabilities are 9/16 and 7/16. The fixed
  // half-cost sample contributes -1/8, cancelling their difference.
  const shift = calibrateLength([
    { ...sample, cost: 1 },
    { ...sample, cost: -1 },
    { ...sample, cost: 0.5, fixedShift: 0 },
  ], 0.75);
  expect(shift).toBeCloseTo(Math.log(9 / 7), 8);
  expect(lengthShift(-0.5, 2)).toBe(-0.5);
  expect(() => calibrateLength([{ ...sample, cost: NaN }], 0.5)).toThrow(/Invalid/);
  expect(() => calibrateLength([{ ...sample, cost: 0 }], 0.5)).toThrow(/Invalid/);
});

it("limits the length contribution only when it improves agreement with the final sound", () => {
  const samples = [
    { probability: 0.5, adjustment: finalOnly },
    { probability: 0.5, adjustment: { correction: 2, weight: 0.25 } },
  ];
  // The first probability drops from 3/4 to 3/5. The second keeps its
  // local correction and already receives less than the maximum shift.
  expect(savedSyllables(samples, Math.log(3), 60, 100)).toBeCloseTo(0.15, 10);
  expect(savedSyllables(samples, Math.log(3), 80, 100)).toBe(0);
  expect(savedSyllables(samples, 0.2, 60, 100)).toBe(0);
  expect(savedSyllables([], Math.log(3), 60, 100)).toBe(0);
  expect(Math.exp(boundedShift(-2))).toBeCloseTo(2 / 3);
});

it("recovers syllables using at most half the available -ed weight", () => {
  expect(lengthTransfer(10, 100)).toEqual({ from: "ed", to: "ing", probability: 0.1 });
  expect(lengthTransfer(50, 40)?.probability).toBe(0.5);
  expect(lengthTransfer(10, 0)).toBeUndefined();
  expect(lengthTransfer(0, 100)).toBeUndefined();
});

it("fits the equal-length split by stress and final sound, excluding -s and other finals", () => {
  const forms = (key: string, ending: "ed" | "ing" | "s", count: number) =>
    Array.from({ length: count }, () => ({ ending, fold: 0, contexts: ["length 2", key] }));
  const moves = fitEqualLengthTransfers([
    ...forms("final P d", "ing", 32), ...forms("final P d", "ed", 32), ...forms("final P d", "s", 100),
    ...forms("final S d", "ed", 64), ...forms("final P t", "s", 10), ...forms("final P n", "ed", 64),
  ], new Set(["final P d", "final S d", "final P t"]), 0.25);
  // The prior contributes 16 -ing forms out of 64. The fitted shares are
  // 48/128 and 16/128, reached by redirecting a fraction of the donor.
  expect(moves).toEqual({
    "final P d": { from: "ed", to: "ing", probability: 1 / 6 },
    "final S d": { from: "ing", to: "ed", probability: 0.5 },
  });
});
