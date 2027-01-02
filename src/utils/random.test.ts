import { describe, expect, it } from "vitest";
import getWeightedOption, { coinFlip } from "./getWeightedOption.js";
import { createDefaultRng, createSeededRng } from "./random.js";

const draw = (count: number, rand: () => number) => Array.from({ length: count }, () => rand());

describe("createSeededRng", () => {
  it("gives the same numbers for the same seed, and others for another", () => {
    expect(draw(100, createSeededRng(42))).toEqual(draw(100, createSeededRng(42)));
    expect(draw(100, createSeededRng(42))).not.toEqual(draw(100, createSeededRng(43)));
  });

  it("stays from 0 up to 1", () => {
    expect(draw(10_000, createSeededRng(42)).filter((value) => !(value >= 0 && value < 1))).toEqual([]);
  });

  it("spreads evenly over ten bins", () => {
    const values = draw(100_000, createSeededRng(12345));
    for (let bin = 0; bin < 10; bin++) {
      const share = values.filter((value) => Math.floor(value * 10) === bin).length / values.length;
      expect(Math.abs(share - 0.1) / 0.1).toBeLessThan(0.05);
    }
  });

  it("works with seed 0", () => {
    expect(new Set(draw(100, createSeededRng(0))).size).toBeGreaterThan(90);
  });
});

it("createDefaultRng gives other numbers each time", () => {
  expect(draw(20, createDefaultRng())).not.toEqual(draw(20, createDefaultRng()));
});

describe("getWeightedOption", () => {
  it("picks the option that the roll falls in, and takes one number", () => {
    const options = [["a", 10], ["none", 0], ["b", 30], ["c", 60]] as const;
    for (const [roll, option] of [[0, "a"], [0.0999, "a"], [0.1, "b"], [0.3999, "b"], [0.4, "c"], [0.9999, "c"]] as const) {
      const rolls = [roll];
      expect(getWeightedOption(options, () => rolls.pop() ?? NaN)).toBe(option);
      expect(rolls).toEqual([]);
    }
  });

  it("never picks an option with no weight", () => {
    const rand = createSeededRng(42);
    expect(new Set(draw(1000, () => getWeightedOption([[0, 0], [1, 100]], rand)))).toEqual(new Set([1]));
  });

  it("picks each as often as its weight", () => {
    const rand = createSeededRng(42);
    const share = draw(10_000, () => getWeightedOption([[1, 70], [0, 30]], rand)).filter(Boolean).length / 10_000;
    expect(share).toBeGreaterThan(0.65);
    expect(share).toBeLessThan(0.75);
  });

  it("refuses an empty list", () => {
    expect(() => getWeightedOption([], () => 0)).toThrow("at least one option");
  });
});

it("coinFlip reads its chance out of 100", () => {
  expect([0, 30, 31, 100].map((chance) => coinFlip(() => 0.3, chance))).toEqual([false, false, true, true]);
});
