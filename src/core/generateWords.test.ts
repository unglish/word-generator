import { describe, it, expect } from "vitest";
import { createGenerator, englishConfig, generateWord, generateWords } from "../index";
import { createSeededRng } from "../utils/random";

describe("generateWords (batch API)", () => {
  it("returns the requested number of words", () => {
    const words = generateWords(10, { seed: 42 });
    expect(words).toHaveLength(10);
  });

  it("different seeds produce different batches", () => {
    const a = generateWords(10, { seed: 42 });
    const b = generateWords(10, { seed: 99 });
    const aWords = a.map(w => w.written.clean).join(",");
    const bWords = b.map(w => w.written.clean).join(",");
    expect(aWords).not.toBe(bWords);
  });

  it("handles count of 0", () => {
    const words = generateWords(0, { seed: 42 });
    expect(words).toHaveLength(0);
  });

  it("throws for invalid batch counts", () => {
    expect(() => generateWords(1.5, { seed: 42 })).toThrow("count must be a non-negative integer.");
    expect(() => generateWords(Number.NaN, { seed: 42 })).toThrow("count must be a non-negative integer.");
    expect(() => generateWords(Infinity, { seed: 42 })).toThrow("count must be a non-negative integer.");
    expect(() => generateWords(-1, { seed: 42 })).toThrow("count must be a non-negative integer.");
    expect(() => generateWords(1_000_001, { seed: 42 })).toThrow(RangeError);
  });

  it("gives any config a batch, drawn from one stream", () => {
    const generator = createGenerator({ ...englishConfig, morphology: undefined });
    const rand = createSeededRng(42);
    const oneByOne = Array.from({ length: 50 }, () => generator.generateWord({ rand }));
    expect(generator.generateWords(50, { seed: 42 })).toEqual(oneByOne);
    expect(generateWords(50, { seed: 42 })).not.toEqual(oneByOne);
  });
});

describe("generateWord RNG priority", () => {
  it("custom rand takes priority over seed", () => {
    // Create a custom RNG from seed 99
    const customRng = createSeededRng(99);
    const withCustom = generateWord({ rand: customRng, seed: 42 });

    // This should match seed 99, not seed 42
    const fromSeed99Rng = createSeededRng(99);
    const withSeed99 = generateWord({ rand: fromSeed99Rng });

    generateWord({ seed: 42 }); // consumed to advance RNG state

    expect(withCustom.written.clean).toBe(withSeed99.written.clean);
    // Almost certainly different from seed 42
    // (tiny chance of collision, but astronomically unlikely)
  });

  it("custom rand function keys the word with two draws", () => {
    let callCount = 0;
    const seededRng = createSeededRng(42);
    const countingRng = () => {
      callCount++;
      return seededRng();
    };

    expect(generateWord({ rand: countingRng })).toEqual(generateWord({ seed: 42 }));
    expect(callCount).toBe(2);
  });

  it("throws for invalid forced syllableCount values", () => {
    expect(() => generateWord({ syllableCount: 1.5, morphology: false })).toThrow(
      "options.syllableCount must be an integer from 1 to 7 (or 0/undefined for automatic sampling).",
    );
    expect(() => generateWord({ syllableCount: Number.NaN, morphology: false })).toThrow(
      "options.syllableCount must be an integer from 1 to 7 (or 0/undefined for automatic sampling).",
    );
    expect(() => generateWord({ syllableCount: Infinity, morphology: false })).toThrow(
      "options.syllableCount must be an integer from 1 to 7 (or 0/undefined for automatic sampling).",
    );
    expect(() => generateWord({ syllableCount: 0.5, morphology: false })).toThrow(
      "options.syllableCount must be an integer from 1 to 7 (or 0/undefined for automatic sampling).",
    );
    expect(() => generateWord({ syllableCount: -1, morphology: false })).toThrow(
      "options.syllableCount must be an integer from 1 to 7 (or 0/undefined for automatic sampling).",
    );
    expect(() => generateWord({ syllableCount: 8, morphology: false })).toThrow(
      "options.syllableCount must be an integer from 1 to 7 (or 0/undefined for automatic sampling).",
    );

    const generator = createGenerator(englishConfig);
    expect(() => generator.generateWord({ syllableCount: Infinity, morphology: false })).toThrow(
      "options.syllableCount must be an integer from 1 to 7 (or 0/undefined for automatic sampling).",
    );
    expect(() => generator.generateWord({ syllableCount: Number.NaN, morphology: false })).toThrow(
      "options.syllableCount must be an integer from 1 to 7 (or 0/undefined for automatic sampling).",
    );

    expect(() => generateWords(1, { syllableCount: -1, morphology: false })).toThrow(
      "options.syllableCount must be an integer from 1 to 7 (or 0/undefined for automatic sampling).",
    );
    expect(() => generateWords(1, { syllableCount: Number.NaN, morphology: false })).toThrow(
      "options.syllableCount must be an integer from 1 to 7 (or 0/undefined for automatic sampling).",
    );
    expect(() => generateWords(1, { syllableCount: Infinity, morphology: false })).toThrow(
      "options.syllableCount must be an integer from 1 to 7 (or 0/undefined for automatic sampling).",
    );
    expect(() => generateWords(1, { syllableCount: 0.5, morphology: false })).toThrow(
      "options.syllableCount must be an integer from 1 to 7 (or 0/undefined for automatic sampling).",
    );
  });

  it("still generates words when used as a JavaScript array callback", () => {
    const words = Reflect.apply(Array.prototype.map, [1, 2, 3], [generateWord]);
    const word = { written: { clean: expect.stringMatching(/\S/) } };
    expect(words).toMatchObject([word, word, word]);
  });

  it("keeps 0 syllableCount as auto mode for compatibility", () => {
    const word = generateWord({ syllableCount: 0, seed: 42, morphology: false });
    expect(word.syllables.length).toBeGreaterThan(0);
  });
});

it("requires phonemeLengthWeights", () => {
  const badConfig = { ...englishConfig, targets: { ...englishConfig.targets } };
  Reflect.deleteProperty(badConfig.targets, "phonemeLengthWeights");
  expect(() => createGenerator(badConfig)).toThrow("phonemeLengthWeights is required");
});
