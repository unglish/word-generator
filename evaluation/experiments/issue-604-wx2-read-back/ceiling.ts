/**
 * WX2 ceiling: every aligned dictionary root read back against its own sounds
 * by the letter reader, with the root's fold held out.
 *
 *   bun ceiling.ts ALIGNED_JSONL [CHAIN] [CLASSES] [OUT_JSONL] > ceiling.md
 *
 * OUT_JSONL gets one line per root.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { bucketOf, BUCKETS } from "../../corpus/real-word-score.js";
import { checkWithInventory } from "./inventory-reader.js";
import { CHAINS, CLASSES, DEFAULT_CHAIN, DEFAULT_CLASSES, type Classes, LetterReader, parseAligned, read, scores, soundsOf, type Chain } from "./reader.js";
import { flaggedUnits, GRID_COLUMNS, MAIN_COLUMNS, table, type Row } from "./summary.js";

const [alignedPath, chainArg, classesArg, outPath] = process.argv.slice(2);
if (!alignedPath) throw new Error("Use: bun ceiling.ts ALIGNED_JSONL [CHAIN] [CLASSES] [OUT_JSONL]");
const chain = (chainArg ?? DEFAULT_CHAIN) as Chain;
const classes = (classesArg ?? DEFAULT_CLASSES) as Classes;
if (!(chain in CHAINS) || !(classes in CLASSES)) throw new Error(`Unknown chain ${chain} or classes ${classes}`);
const words = parseAligned(readFileSync(alignedPath, "utf8"));
const reader = new LetterReader(words, chain, classes);

const rows: Row[] = [];
const order = [...words].sort((a, b) => a.fold - b.fold || (a.spelling < b.spelling ? -1 : 1));
for (const word of order) {
  reader.setFold(word.fold);
  const intended = soundsOf(word);
  const reading = read(reader, word.spelling, intended);
  rows.push({ spelling: word.spelling, bucket: bucketOf(word.syllables), intended, best: reading.best,
    scores: scores(reading, intended), inventoryBad: checkWithInventory(word.spelling, intended).bad });
}
rows.sort((a, b) => (a.spelling < b.spelling ? -1 : 1));
console.log([
  `# Ceiling: dictionary roots read back (chain \`${chain}\`: ${CHAINS[chain].join(" → ")}; letter classes \`${classes}\`)`, "",
  `${rows.length} aligned roots, each read by a reader fitted on the other nine folds. Rates are the share of roots flagged.`, "",
  table([rows], BUCKETS, MAIN_COLUMNS), "",
  "## Threshold sensitivity", "",
  table([rows], BUCKETS, GRID_COLUMNS), "",
  "## Units behind consonant flags", "", flaggedUnits(rows, "consonant", 30), "",
  "## Units behind vowel flags", "", flaggedUnits(rows, "vowel", 30),
].join("\n"));
if (outPath) writeFileSync(outPath, rows.map(row => JSON.stringify(row)).join("\n") + "\n");
