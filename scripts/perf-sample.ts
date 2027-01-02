/**
 * Prints how many milliseconds a checkout takes to make 5,000 words: the fastest of three passes after a warm-up.
 * `scripts/perf-compare.mjs` runs it in a fresh process each time, so that two checkouts never share compiled code.
 *
 * Usage: node --import tsx scripts/perf-sample.ts <checkout-dir>
 */
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

/** Fixed, so that every checkout gets the same random numbers, and several, so that no one stream decides. */
const SEEDS = [42, 1_001, 2_002, 3_003, 4_004];
const WORDS_PER_SEED = 1_000;
const PASSES = 3;

const entry = pathToFileURL(resolve(process.argv[2], "src/index.ts")).href;
const { generateWords }: typeof import("../src/index.js") = await import(entry);

function timePass(): number {
  const start = performance.now();
  for (const seed of SEEDS) generateWords(WORDS_PER_SEED, { seed });
  return performance.now() - start;
}

generateWords(500, { seed: 0 });
console.log(Math.min(...Array.from({ length: PASSES }, timePass)));
