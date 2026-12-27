import { describe, it, expect } from "vitest";
import getWeightedOption from "./getWeightedOption";
import { createSeededRng } from "./random";

describe("getWeightedOption", () => {
  it("throws when called with no options", () => {
    const rng = createSeededRng(42);
    expect(() => getWeightedOption([], rng)).toThrow(
      "getWeightedOption requires at least one option",
    );
  });

  it("uses the provided RNG (not global state)", () => {
    const rngA = createSeededRng(42);
    const rngB = createSeededRng(42);

    const options: [string, number][] = [
      ["a", 10],
      ["b", 30],
      ["c", 60],
    ];

    const resultsA = Array.from({ length: 100 }, () =>
      getWeightedOption(options, rngA),
    );
    const resultsB = Array.from({ length: 100 }, () =>
      getWeightedOption(options, rngB),
    );

    expect(resultsA).toEqual(resultsB);
  });

  it("respects weights — high-weight option selected most often", () => {
    const rng = createSeededRng(123);
    const options: [string, number][] = [
      ["rare", 1],
      ["common", 99],
    ];
    const N = 10_000;

    let commonCount = 0;
    for (let i = 0; i < N; i++) {
      if (getWeightedOption(options, rng) === "common") commonCount++;
    }

    expect(commonCount / N).toBeGreaterThan(0.95);
  });

  it("returns the only option when there is one", () => {
    const rng = createSeededRng(42);
    const result = getWeightedOption([["only", 100]], rng);
    expect(result).toBe("only");
  });

  it("never returns an option with 0 weight", () => {
    const rng = createSeededRng(42);
    const options: [string, number][] = [
      ["zero", 0],
      ["nonzero", 100],
    ];

    for (let i = 0; i < 1000; i++) {
      expect(getWeightedOption(options, rng)).toBe("nonzero");
    }
  });

  it("works with boolean option values (used for probability decisions)", () => {
    const rng = createSeededRng(42);
    const options: [boolean, number][] = [
      [true, 70],
      [false, 30],
    ];

    let trueCount = 0;
    const N = 10_000;
    for (let i = 0; i < N; i++) {
      if (getWeightedOption(options, rng)) trueCount++;
    }

    expect(trueCount / N).toBeGreaterThan(0.65);
    expect(trueCount / N).toBeLessThan(0.75);
  });
});
