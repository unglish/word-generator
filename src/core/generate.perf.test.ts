import { describe, expect, it } from "vitest";
import { generateWord, generateWords } from "../index.js";
import { createWordPool } from "../parallel.js";

/**
 * Local performance floors, well below normal speed so that a busy machine does
 * not fail them. CI compares two versions instead (`npm run perf:compare`), since
 * shared runners vary about 3x in absolute speed.
 */
const MIN_WORDS_PER_SEC = 2_000;
const MIN_PARALLEL_STRINGS_PER_SEC = 10_000;
const MAX_MEDIAN_VARIANCE = 3;

async function wordsPerSecond(name: string, count: number, make: () => unknown): Promise<number> {
  const start = performance.now();
  await make();
  const speed = count / (performance.now() - start) * 1_000;
  console.log(`${name}: ${Math.round(speed)} words/sec`);
  return speed;
}

describe("the speed of word generation", () => {
  it(`is at least ${MIN_WORDS_PER_SEC} words a second`, { timeout: 20_000 }, async () => {
    generateWords(50, { seed: 0 });
    expect(await wordsPerSecond("One thread", 10_000, () => generateWords(10_000, { seed: 42 }))).toBeGreaterThanOrEqual(MIN_WORDS_PER_SEC);
  });

  it("stays about the same from one batch of seeds to the next", { timeout: 20_000 }, () => {
    for (let seed = 900_000; seed < 900_050; seed++) generateWord({ seed });
    const variances = [0, 1, 2].map((trial) => {
      const times = [0, 1, 2, 3, 4].map((batch) => {
        const start = performance.now();
        for (let i = 0; i < 200; i++) generateWord({ seed: trial * 100_000 + batch * 200 + i });
        return performance.now() - start;
      });
      return Math.max(...times) / Math.min(...times);
    });
    expect(variances.sort((a, b) => a - b)[1]).toBeLessThan(MAX_MEDIAN_VARIANCE);
  });

  it(`is at least ${MIN_PARALLEL_STRINGS_PER_SEC} strings a second on all processors`, { timeout: 30_000 }, async () => {
    const pool = createWordPool();
    try {
      await pool.generateStrings(1_000, { seed: 0 });
      const strings = await wordsPerSecond("Strings from workers", 50_000, () => pool.generateStrings(50_000, { seed: 42 }));
      await wordsPerSecond("Compact words from workers", 50_000, () => pool.generateCompact(50_000, { seed: 42 }));
      await wordsPerSecond("Words from workers", 20_000, () => pool.generateWords(20_000, { seed: 42 }));
      expect(strings).toBeGreaterThanOrEqual(MIN_PARALLEL_STRINGS_PER_SEC);
    } finally {
      await pool.close();
    }
  });
});
