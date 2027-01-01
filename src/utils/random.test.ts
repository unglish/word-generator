import { describe, it, expect } from "vitest";
import { createSeededRng, createDefaultRng } from "./random";

describe("createSeededRng (Mulberry32)", () => {
  it("returns values in [0, 1)", () => {
    const rng = createSeededRng(42);
    const values = Array.from({ length: 10_000 }, rng);
    expect(values.filter((value) => !(value >= 0 && value < 1))).toEqual([]);
  });

  it("is deterministic — same seed produces same sequence", () => {
    const a = createSeededRng(42);
    const b = createSeededRng(42);
    for (let i = 0; i < 100; i++) {
      expect(a()).toBe(b());
    }
  });

  it("has reasonable uniformity across 10 bins", () => {
    const rng = createSeededRng(12345);
    const bins = new Array(10).fill(0);
    const N = 100_000;
    for (let i = 0; i < N; i++) {
      bins[Math.floor(rng() * 10)]++;
    }
    const expected = N / 10;
    for (const count of bins) {
      expect(Math.abs(count - expected) / expected).toBeLessThan(0.05);
    }
  });

  it("seed 0 works (not degenerate)", () => {
    const rng = createSeededRng(0);
    const vals = new Set(Array.from({ length: 100 }, () => rng()));
    expect(vals.size).toBeGreaterThan(90);
  });
});

describe("createDefaultRng", () => {
  it("is non-deterministic (two instances produce different sequences)", () => {
    const a = createDefaultRng();
    const b = createDefaultRng();
    const aVals = Array.from({ length: 20 }, () => a());
    const bVals = Array.from({ length: 20 }, () => b());
    // Could theoretically match but probability is astronomically low
    const allSame = aVals.every((v, i) => v === bVals[i]);
    expect(allSame).toBe(false);
  });
});
