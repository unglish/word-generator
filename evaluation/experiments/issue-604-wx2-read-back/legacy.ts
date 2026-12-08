/**
 * WX2 baseline: today's `legacy` writer spells each audited root's real
 * sounds, and the letter reader reads the spelling back against those sounds.
 *
 *   bun legacy.ts CMUDICT ROOT_JSON ALIGNED_JSONL [REPLICATES] [OUT_JSONL] > legacy.md
 *
 * Spelling follows the W2 real-word scorer: `createRootSpeller(englishConfig)`
 * with seed `writerSeed(spelling, replicate)`. The reader holds out the fold of
 * the root's real spelling, so it has never seen the word it reads. Rates are
 * per replicate; the table shows the median replicate and the range.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { englishConfig } from "../../../src/config/english.js";
import { createSeededRng } from "../../../src/utils/random.js";
import { bucketOf, BUCKETS, foldOf, writerSeed } from "../../corpus/real-word-score.js";
import { createRootSpeller } from "../../corpus/real-word-writer.js";
import { loadWriterRoots } from "../../corpus/writer-roots.js";
import { checkWithInventory } from "./inventory-reader.js";
import { LetterReader, parseAligned, read, scores, soundsOf } from "./reader.js";
import { flaggedUnits, GRID_COLUMNS, MAIN_COLUMNS, table, type Row } from "./summary.js";

const [cmuPath, rootPath, alignedPath, replicatesArg, outPath] = process.argv.slice(2);
if (!cmuPath || !rootPath || !alignedPath) throw new Error("Use: bun legacy.ts CMUDICT ROOT_JSON ALIGNED_JSONL [REPLICATES] [OUT_JSONL]");
const replicates = Number(replicatesArg ?? 5);
const words = parseAligned(readFileSync(alignedPath, "utf8"));
const alignedSounds = new Map(words.map(word => [word.spelling, soundsOf(word).join(" ")]));
const reader = new LetterReader(words);
const roots = await loadWriterRoots(cmuPath, rootPath);
const spell = createRootSpeller(englishConfig);

const rows: Row[] = [];
let mismatched = 0;
let errors = 0;
const order = [...roots.usable].sort((a, b) => foldOf(a.spelling) - foldOf(b.spelling) || (a.spelling < b.spelling ? -1 : 1));
for (const root of order) {
  const intended = root.syllables.flatMap(s => [...s.onset, ...s.nucleus, ...s.coda].map(p => p.sound));
  const aligned = alignedSounds.get(root.spelling);
  if (aligned !== undefined && aligned !== intended.join(" ")) mismatched++;
  reader.setFold(foldOf(root.spelling));
  for (let replicate = 0; replicate < replicates; replicate++) {
    let written: string;
    try {
      written = spell(root.syllables, createSeededRng(writerSeed(root.spelling, replicate)));
    } catch {
      errors++;
      continue;
    }
    const reading = read(reader, written, intended);
    rows.push({ spelling: root.spelling, written, replicate, bucket: bucketOf(root.syllables.length), intended, best: reading.best,
      scores: scores(reading, intended), inventoryBad: checkWithInventory(written, intended).bad });
  }
}
rows.sort((a, b) => (a.spelling < b.spelling ? -1 : a.spelling > b.spelling ? 1 : a.replicate! - b.replicate!));

const byReplicate = Array.from({ length: replicates }, (_, r) => rows.filter(row => row.replicate === r));
console.log([
  "# Baseline: the legacy writer on real sounds, read back", "",
  `${roots.usable.length} audited roots, ${replicates} replicates, ${rows.length} spellings, ${errors} writer errors. ${mismatched} roots whose loaded sounds differ from the aligned corpus. Cells are the median replicate with the range.`, "",
  table(byReplicate, BUCKETS, MAIN_COLUMNS), "",
  "## Threshold sensitivity", "",
  table(byReplicate, BUCKETS, GRID_COLUMNS), "",
  "## Units behind consonant flags, replicate 0", "", flaggedUnits(byReplicate[0], "consonant", 40), "",
  "## Units behind vowel flags, replicate 0", "", flaggedUnits(byReplicate[0], "vowel", 40),
].join("\n"));
if (outPath) writeFileSync(outPath, rows.map(row => JSON.stringify(row)).join("\n") + "\n");
