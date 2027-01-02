/**
 * Writes demo/cmuBaselines.js, the shares that the Stats tab compares with, from the counts in data/cmu.
 *
 *   npm run demo:sync-cmu-baselines
 *   npm run demo:check-cmu-baselines   (only checks that the file is up to date)
 */
import { readFileSync, writeFileSync } from "node:fs";
import bigrams from "../data/cmu/ordinary/bigrams.json";
import lengths from "../data/cmu/ordinary/lengths.json";
import letters from "../data/cmu/ordinary/letters.json";
import phonemes from "../data/cmu/ordinary/phonemes.json";
import trigrams from "../data/cmu/ordinary/trigrams.json";
import phonemeNormalization from "../data/cmu/phoneme-normalization.json";
import { toPercentMap } from "../src/core/distribution-quality.js";

type Counts = Record<string, number>;

const shares = (counts: Counts): Counts =>
  Object.fromEntries(Object.entries(toPercentMap(counts)).map(([key, pct]) => [key, Number(pct.toFixed(5))]));

/** Sorts rounded shares, so that values equal at five places fall back to name order. */
const largestFirst = (counts: Counts): Counts =>
  Object.fromEntries(Object.entries(shares(counts)).sort(([a, x], [b, y]) => y - x || a.localeCompare(b)));

/** The charts end in one row for `last` and longer, so those lengths count together. */
function shareOfLengths(counts: Counts, last: number): Counts {
  const rows: Counts = {};
  for (const [length, count] of Object.entries(counts)) {
    const row = Math.min(Number(length), last);
    rows[row] = (rows[row] ?? 0) + count;
  }
  return shares(rows);
}

const groups = [
  {
    cmuBigrams: largestFirst(bigrams),
    cmuTrigrams: largestFirst(trigrams),
    cmuPhonemes: largestFirst(phonemes),
  },
  {
    cmuPhonemeLength: shareOfLengths(lengths.sounds, 15),
    phonemeNormalization,
    cmuLetters: shares(letters),
    cmuLetterLength: shareOfLengths(lengths.letters, 13),
  },
];
const source = groups.map(tables =>
  Object.entries(tables).map(([name, table]) => `const ${name} = ${JSON.stringify(table)};\n`).join("")).join("\n");

const file = new URL("../demo/cmuBaselines.js", import.meta.url);
if (readFileSync(file, "utf8") === source) {
  console.log("demo/cmuBaselines.js is up to date.");
} else if (process.argv.includes("--check")) {
  console.error("demo/cmuBaselines.js is out of date. Run npm run demo:sync-cmu-baselines.");
  process.exitCode = 1;
} else {
  writeFileSync(file, source);
  console.log("Updated demo/cmuBaselines.js.");
}
