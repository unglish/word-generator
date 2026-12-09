// Add the stress-keyed chain reader's held-out scores to dict-scores.jsonl rows (same words, same folds).
//   REPO=$PWD bun dict-scores-s.ts CMU ROOT_JSON ALIGNED.jsonl DICT_SCORES.jsonl OUT.jsonl
import { readFileSync, writeFileSync } from "node:fs";
import { readAligned } from "./ngram.ts";
import { keyedOf, keyedOfAligned, makeStressReader } from "./stress-reader.ts";
import { englishConfig, fallback } from "./common.ts";
const R = process.env.REPO!;
const [source, phaseOne, alignedPath, dictPath, out] = process.argv.slice(2);
const { loadWriterRoots } = await import(`${R}/evaluation/corpus/writer-roots.ts`);
const aligned = readAligned(alignedPath);
const roots = await loadWriterRoots(source, phaseOne);
const bySpelling = new Map(roots.usable.map((r: any) => [r.spelling, r]));
const alignedBy = new Map(aligned.map((r) => [r.spelling, r]));
const reader = makeStressReader(aligned, englishConfig.phonemes.map((p: any) => p.sound), fallback);
const rows = readFileSync(dictPath, "utf8").trim().split("\n").map((l) => JSON.parse(l)).sort((a, b) => a.fold - b.fold);
let mismatch = 0; const t0 = Date.now(); let last = -1;
for (const row of rows) {
  if (row.fold !== last) { console.error(`fold ${row.fold} ${((Date.now() - t0) / 1000).toFixed(0)} s`); last = row.fold; }
  const keyed = keyedOf((bySpelling.get(row.spelling) as any).syllables);
  const a = alignedBy.get(row.spelling);
  if (a && keyedOfAligned(a).sounds.join(" ") !== keyed.sounds.join(" ")) mismatch++;
  row.keyed = keyed.sounds.join(" ");
  for (const c of Object.values(row.cols) as any[]) if (c) Object.assign(c, reader.score(row.fold, c.word, keyed));
}
console.error({ mismatch });
writeFileSync(out, rows.map((r) => JSON.stringify(r)).join("\n") + "\n");
