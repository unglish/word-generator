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

function normalizeToPercentMap(rawCounts) {
  const total = Object.values(rawCounts).reduce((a, b) => a + b, 0);
  const out = {};
  for (const [k, count] of Object.entries(rawCounts)) {
    const pct = (count / total) * 100;
    out[k] = Number(pct.toFixed(5));
  }
  return out;
}

function sortByValueDesc(obj) {
  return Object.fromEntries(
    Object.entries(obj).sort((a, b) => {
      if (b[1] !== a[1]) return b[1] - a[1];
      return a[0].localeCompare(b[0]);
    })
  );
}

/** Shares by length. The charts end in one row for `last` and longer, so those lengths count together. */
function lengthShares(counts, last) {
  const rows = {};
  for (const [length, count] of Object.entries(counts)) {
    const row = Math.min(Number(length), last);
    rows[row] = (rows[row] ?? 0) + count;
  }
  return normalizeToPercentMap(rows);
}

function readTable(path) {
  return JSON.parse(readFileSync(join(process.cwd(), "data", "cmu", path), "utf8"));
}

function upsertConstSource(fileText, constName, replacementObjectLiteral) {
  const pattern = new RegExp(`const ${constName} = [\\s\\S]*?;\\n`);
  if (pattern.test(fileText)) {
    return fileText.replace(pattern, `const ${constName} = ${replacementObjectLiteral};\n`);
  }
  return `${fileText.trimEnd()}\nconst ${constName} = ${replacementObjectLiteral};\n`;
}

function main() {
  const checkOnly = process.argv.includes("--check");

  const lengths = readTable("ordinary/lengths.json");
  const tables = {
    cmuLetters: normalizeToPercentMap(readTable("ordinary/letters.json")),
    cmuBigrams: sortByValueDesc(normalizeToPercentMap(readTable("ordinary/bigrams.json"))),
    cmuTrigrams: sortByValueDesc(normalizeToPercentMap(readTable("ordinary/trigrams.json"))),
    cmuPhonemes: sortByValueDesc(normalizeToPercentMap(readTable("ordinary/phonemes.json"))),
    cmuLetterLength: lengthShares(lengths.letters, 13),
    cmuPhonemeLength: lengthShares(lengths.sounds, 15),
    phonemeNormalization: readTable("phoneme-normalization.json"),
  };

  const baselinesPath = join(process.cwd(), "demo", "cmuBaselines.js");
  const file = readFileSync(baselinesPath, "utf8");
  const next = Object.entries(tables).reduce(
    (text, [name, table]) => upsertConstSource(text, name, JSON.stringify(table)),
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
