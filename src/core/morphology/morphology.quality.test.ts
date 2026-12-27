import { describe, it, expect } from "vitest";
import { generateWords } from "../../index.js";
import { findExample } from "../../test-support/find-example.js";

describe("Morphology quality benchmarks", () => {
  const words = generateWords(1000, { seed: 42, morphology: true, trace: true });

  it("applies affixes to roughly half of lexicon words", () => {
    const affixed = words.filter(word => word.trace?.summary.morphologyApplied).length;
    expect(affixed).toBeGreaterThan(420);
    expect(affixed).toBeLessThan(600);
  });

  it("writes every word, and almost never with one letter", () => {
    const lengths = words.map(({ written }) => written.clean.length);
    expect(Math.min(...lengths)).toBeGreaterThan(0);
    // "a" and "i" are words, but about one word in 1,000 at most.
    expect(lengths.filter((length) => length === 1).length).toBeLessThanOrEqual(1);
  });

  // The n-gram gates no longer hold ia to a minimum, because suffixes write most of it (#491).
  it("writes ia inside roots, not only where a suffix joins", () => {
    findExample(({ written }) => written.clean.includes("ia"),
      { property: "ia in a root with no affix", limit: 2_000, options: { morphology: false } });
  });
});
