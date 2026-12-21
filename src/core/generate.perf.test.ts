import { describe, it, expect } from "vitest";
import { createWordPool } from "../parallel.js";
import { generateWord, generateWords } from "./generate.js";

/**
 * Local performance floor for word generation.
 *
 * Measures wall-clock throughput and asserts a minimum words/sec floor. This
 * is a local check only: shared CI runners vary about 3x in absolute speed, so
 * CI instead reports the paired base-vs-head comparison in `scripts/perf-compare.mjs`
 * (`npm run perf:compare`). A busy machine also skews this floor locally;
 * re-run on an idle one before trusting a failure.
 *
 * Update MIN_WORDS_PER_SEC if you intentionally accept a speed tradeoff.
 */

// With the factorized pair-trigram writer and non-writer hot-path optimizations,
// single-threaded generation runs ~22,400 words/sec (up from ~8,790 words/sec).
// Keep a generous floor so busy shared machines do not flake.
const MIN_WORDS_PER_SEC = 2_000;
const MIN_PARALLEL_STRINGS_PER_SEC = 10_000;
const SAMPLE_SIZE = 10000;
const PARALLEL_STRING_SAMPLE = 50_000;
const PARALLEL_COMPACT_SAMPLE = 50_000;
const PARALLEL_WORD_SAMPLE = 20_000;
const WARMUP_COUNT = 50;
const VARIANCE_TRIALS = 3;
const VARIANCE_BATCHES = 5;
const VARIANCE_BATCH_SIZE = 200;
const MAX_MEDIAN_VARIANCE = 3.0;

describe("Word Generation Performance", () => {
  it(`should generate at least ${MIN_WORDS_PER_SEC} words/sec`, { timeout: 20_000 }, () => {
    // Warmup — let V8 JIT compile all morphology code paths
    generateWords(WARMUP_COUNT, { seed: 0 });

    // Measure using batch API (what real consumers use)
    const start = performance.now();
    generateWords(SAMPLE_SIZE, { seed: 42 });
    const elapsed = performance.now() - start;
    const wordsPerSec = (SAMPLE_SIZE / elapsed) * 1000;

    console.log(`\n⚡ Performance: ${Math.round(wordsPerSec)} words/sec (${SAMPLE_SIZE} words in ${Math.round(elapsed)}ms)`);
    console.log(`   Floor: ${MIN_WORDS_PER_SEC} words/sec\n`);

    expect(wordsPerSec).toBeGreaterThanOrEqual(MIN_WORDS_PER_SEC);
  });

  it("should not degrade significantly with sequential seeds", { timeout: 20_000 }, () => {
    // Self-contained warmup so this test stays stable regardless of run order.
    for (let i = 0; i < WARMUP_COUNT; i++) {
      generateWord({ seed: 900_000 + i });
    }

    const trialVariances: number[] = [];

    for (let trial = 0; trial < VARIANCE_TRIALS; trial++) {
      const times: number[] = [];
      const trialSeedOffset = trial * 100_000;

      for (let batch = 0; batch < VARIANCE_BATCHES; batch++) {
        const start = performance.now();
        for (let i = 0; i < VARIANCE_BATCH_SIZE; i++) {
          generateWord({ seed: trialSeedOffset + batch * VARIANCE_BATCH_SIZE + i });
        }
        times.push(performance.now() - start);
      }

      const maxTime = Math.max(...times);
      const minTime = Math.min(...times);
      trialVariances.push(maxTime / minTime);
    }

    const sortedVariances = [...trialVariances].sort((a, b) => a - b);
    const medianVariance = sortedVariances[Math.floor(sortedVariances.length / 2)];

    console.log(`⚡ Batch variance trials: ${trialVariances.map(v => `${v.toFixed(2)}x`).join(", ")} (median ${medianVariance.toFixed(2)}x)`);
    console.log(`   Median variance threshold: < ${MAX_MEDIAN_VARIANCE.toFixed(1)}x`);

    expect(medianVariance).toBeLessThan(MAX_MEDIAN_VARIANCE);
  });

  it(`should generate at least ${MIN_PARALLEL_STRINGS_PER_SEC} strings/sec via createWordPool`, { timeout: 30_000 }, async () => {
    const pool = createWordPool();
    try {
      await pool.generateStrings(1_000, { seed: 0 });

      const stringsStart = performance.now();
      const strings = await pool.generateStrings(PARALLEL_STRING_SAMPLE, { seed: 42 });
      const stringsElapsed = performance.now() - stringsStart;
      const stringsPerSec = (strings.length / stringsElapsed) * 1000;

      const compactStart = performance.now();
      const compact = await pool.generateCompact(PARALLEL_COMPACT_SAMPLE, { seed: 42 });
      const compactElapsed = performance.now() - compactStart;
      const compactPerSec = (compact.length / compactElapsed) * 1000;

      const wordsStart = performance.now();
      const words = await pool.generateWords(PARALLEL_WORD_SAMPLE, { seed: 42 });
      const wordsElapsed = performance.now() - wordsStart;
      const wordsPerSec = (words.length / wordsElapsed) * 1000;

      console.log(`⚡ Parallel strings: ${Math.round(stringsPerSec)} words/sec (${strings.length} in ${Math.round(stringsElapsed)}ms)`);
      console.log(`⚡ Parallel compact: ${Math.round(compactPerSec)} words/sec (${compact.length} in ${Math.round(compactElapsed)}ms)`);
      console.log(`⚡ Parallel words:   ${Math.round(wordsPerSec)} words/sec (${words.length} in ${Math.round(wordsElapsed)}ms)`);

      expect(stringsPerSec).toBeGreaterThanOrEqual(MIN_PARALLEL_STRINGS_PER_SEC);
    } finally {
      await pool.close();
    }
  });
});
