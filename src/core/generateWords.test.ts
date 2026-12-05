import { describe, it, expect, beforeAll } from "vitest";
import { createGenerator, generateWord, generateWords } from "./generate";
import { createSeededRng } from "../utils/random";
import { englishConfig } from "../config/english";

function countWordPhonemes(word: ReturnType<typeof generateWords>[number]): number {
  let total = 0;
  for (const syllable of word.syllables) {
    total += syllable.onset.length + syllable.nucleus.length + syllable.coda.length;
  }
  return total;
}

describe("generateWords (batch API)", () => {
  it("returns the requested number of words", () => {
    const words = generateWords(10, { seed: 42 });
    expect(words).toHaveLength(10);
  });

  it("is deterministic — same seed produces same batch", () => {
    const a = generateWords(20, { seed: 42 });
    const b = generateWords(20, { seed: 42 });
    for (let i = 0; i < 20; i++) {
      expect(a[i].written.clean).toBe(b[i].written.clean);
      expect(a[i].pronunciation).toBe(b[i].pronunciation);
    }
  });

  it("produces different words within a batch", () => {
    const words = generateWords(50, { seed: 42 });
    const uniques = new Set(words.map(w => w.written.clean));
    // With 50 words, should have high variety. Allow some collisions but not many.
    expect(uniques.size).toBeGreaterThan(40);
  });

  it("different seeds produce different batches", () => {
    const a = generateWords(10, { seed: 42 });
    const b = generateWords(10, { seed: 99 });
    const aWords = a.map(w => w.written.clean).join(",");
    const bWords = b.map(w => w.written.clean).join(",");
    expect(aWords).not.toBe(bWords);
  });

  it("batch is NOT equivalent to N individual seeded calls", () => {
    // N individual calls with the same seed all produce the SAME word
    // (each creates its own Mulberry32 from seed 42).
    // Batch shares one RNG so words differ.
    const single = generateWord({ seed: 42 }).written.clean;
    const batch = generateWords(5, { seed: 42 });

    // All individual calls produce the same word
    for (let i = 0; i < 5; i++) {
      expect(generateWord({ seed: 42 }).written.clean).toBe(single);
    }

    // Batch words are different from each other (and most differ from the single-call word)
    const batchWords = batch.map(w => w.written.clean);
    const uniqueBatch = new Set(batchWords);
    expect(uniqueBatch.size).toBeGreaterThan(1);
  });

  it("handles count of 0", () => {
    const words = generateWords(0, { seed: 42 });
    expect(words).toHaveLength(0);
  });

  it("handles count of 1", () => {
    const words = generateWords(1, { seed: 42 });
    expect(words).toHaveLength(1);
    expect(words[0].written.clean).toBeTruthy();
  });

  it("throws for invalid batch counts", () => {
    expect(() => generateWords(1.5, { seed: 42 })).toThrow("count must be a non-negative integer.");
    expect(() => generateWords(Number.NaN, { seed: 42 })).toThrow("count must be a non-negative integer.");
    expect(() => generateWords(Infinity, { seed: 42 })).toThrow("count must be a non-negative integer.");
    expect(() => generateWords(-1, { seed: 42 })).toThrow("count must be a non-negative integer.");
    expect(() => generateWords(2.5, { seed: 42 })).toThrow("count must be a non-negative integer.");
  });

  it("respects syllableCount option", () => {
    const words = generateWords(10, { seed: 42, syllableCount: 2, morphology: false });
    for (const word of words) {
      expect(word.syllables).toHaveLength(2);
    }
  });
});

describe("generateWord RNG priority", () => {
  it("seed produces deterministic output", () => {
    const a = generateWord({ seed: 42 });
    const b = generateWord({ seed: 42 });
    expect(a.written.clean).toBe(b.written.clean);
  });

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

  it("interleaved seeded calls do not interfere", () => {
    // Generate with seed 42
    const word42a = generateWord({ seed: 42 });
    // Generate with seed 99 (should not affect seed 42)
    generateWord({ seed: 99 });
    // Generate with seed 42 again — should be identical to first
    const word42b = generateWord({ seed: 42 });

    expect(word42a.written.clean).toBe(word42b.written.clean);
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

  it("rejects the retired text option before drawing from a JavaScript caller's RNG", () => {
    const { generateWord: configured } = createGenerator(englishConfig);
    const rand = () => { throw new Error("RNG consumed"); };
    const proxy = new Proxy({ rand }, {
      get: (target, key) => key === "mode" ? "text" : Reflect.get(target, key),
    });
    for (const options of [{ mode: "text", rand }, proxy]) {
      expect(() => generateWord(options)).toThrow(RangeError);
      expect(() => configured(options)).toThrow(RangeError);
      expect(() => generateWords(5, options)).toThrow(/Text mode was removed/);
    }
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

describe("top-down phoneme targeting", () => {
  const SAMPLE_SIZE = 10_000;
  const SAMPLE_SEED = 42;
  let phonemeLengthCounts = new Map<number, number>();

  beforeAll(() => {
    const sample = generateWords(SAMPLE_SIZE, {
      seed: SAMPLE_SEED,
      morphology: false,
    });

    phonemeLengthCounts = new Map<number, number>();
    for (const word of sample) {
      const phonemes = countWordPhonemes(word);
      phonemeLengthCounts.set(phonemes, (phonemeLengthCounts.get(phonemes) ?? 0) + 1);
    }
  }, 15_000);

  it("throws when top-down phoneme length config is missing", () => {
    const badConfig = { ...englishConfig };
    Reflect.deleteProperty(badConfig, "phonemeLengthWeights");
    expect(() => createGenerator(badConfig)).toThrow("phonemeLengthWeights is required");
  });

  it("keeps the lexicon 6-phoneme bucket near the fitted root target", () => {
    const sixPct = ((phonemeLengthCounts.get(6) ?? 0) / SAMPLE_SIZE) * 100;
    const weights = englishConfig.phonemeLengthWeights;
    const target = weights.find(([length]) => length === 6)![1] / weights.reduce((sum, [, weight]) => sum + weight, 0);
    expect(Math.abs(sixPct - target * 100)).toBeLessThan(1.75);
  }, 15_000);
});

describe("lexicon word distribution", () => {
  const sampleSize = 10_000;
  const syllableCounts = new Map<number, number>();
  let totalLetters = 0;

  beforeAll(() => {
    for (const word of generateWords(sampleSize, { seed: 1 })) {
      const count = word.syllables.length;
      syllableCounts.set(count, (syllableCounts.get(count) ?? 0) + 1);
      totalLetters += word.written.clean.length;
    }
  }, 15_000);

  it("generates two-syllable words more than a quarter of the time", () => {
    expect(syllableCounts.get(2)).toBeGreaterThan(sampleSize * 0.25);
  });

  it("generates monosyllables more than 5% of the time", () => {
    expect(syllableCounts.get(1)).toBeGreaterThan(sampleSize * 0.05);
  });

  it("averages more than six letters per word", () => {
    expect(totalLetters / sampleSize).toBeGreaterThan(6);
  });
});
