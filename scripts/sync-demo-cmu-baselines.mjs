#!/usr/bin/env node

/**
 * Keep demo CMU baselines in sync with committed `data/cmu` baselines.
 *
 * Source:
 *   - data/cmu/ordinary/letters.json
 *   - data/cmu/ordinary/bigrams.json
 *   - data/cmu/ordinary/trigrams.json
 *   - data/cmu/ordinary/phonemes.json
 *   - data/cmu/ordinary/lengths.json
 *   - data/cmu/phoneme-normalization.json
 *
 * Target:
 *   - demo/cmuBaselines.js, one const per entry of `tables` below
 */

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { sortByValueDesc, toPercentMap } from "./lib/phoneme-normalization.mjs";

const readTable = (path) => JSON.parse(readFileSync(join(process.cwd(), "data/cmu", path), "utf8"));

/** Round before sorting, so that values equal at five places fall back to name order. */
function percentages(counts) {
  return Object.fromEntries(Object.entries(toPercentMap(counts)).map(([key, pct]) => [key, Number(pct.toFixed(5))]));
}

/** Shares by length. The charts end in one row for `last` and longer, so those lengths count together. */
function lengthShares(counts, last) {
  const rows = {};
  for (const [length, count] of Object.entries(counts)) {
    const row = Math.min(Number(length), last);
    rows[row] = (rows[row] ?? 0) + count;
  }
  return percentages(rows);
}

function replaceConstSource(fileText, constName, value) {
  const pattern = new RegExp(`const ${constName} = [\\s\\S]*?;\\n`);
  if (!pattern.test(fileText)) {
    throw new Error(`Could not find const declaration for ${constName} in demo/cmuBaselines.js`);
  }
  return fileText.replace(pattern, `const ${constName} = ${JSON.stringify(value)};\n`);
}

function main() {
  const checkOnly = process.argv.includes("--check");

  const lengths = readTable("ordinary/lengths.json");
  const tables = {
    cmuLetters: percentages(readTable("ordinary/letters.json")),
    cmuBigrams: sortByValueDesc(percentages(readTable("ordinary/bigrams.json"))),
    cmuTrigrams: sortByValueDesc(percentages(readTable("ordinary/trigrams.json"))),
    cmuPhonemes: sortByValueDesc(percentages(readTable("ordinary/phonemes.json"))),
    cmuLetterLength: lengthShares(lengths.letters, 13),
    cmuPhonemeLength: lengthShares(lengths.sounds, 15),
    phonemeNormalization: readTable("phoneme-normalization.json"),
  };

  const baselinesPath = join(process.cwd(), "demo", "cmuBaselines.js");
  const file = readFileSync(baselinesPath, "utf8");
  const next = Object.entries(tables).reduce(
    (text, [name, table]) => replaceConstSource(text, name, table),
    file
  );

  if (checkOnly) {
    const changed = file !== next;
    if (changed) {
      console.error("demo/cmuBaselines.js is out of sync with data/cmu baselines.");
      process.exit(1);
    }
    console.log("demo/cmuBaselines.js is in sync with data/cmu baselines.");
    return;
  }

  if (file === next) {
    console.log("No changes needed. demo/cmuBaselines.js already matches data/cmu baselines.");
    return;
  }

  writeFileSync(baselinesPath, next);
  console.log("Updated demo/cmuBaselines.js from data/cmu baselines.");
}

main();
