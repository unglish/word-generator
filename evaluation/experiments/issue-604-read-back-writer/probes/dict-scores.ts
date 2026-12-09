// Held-out read-back scores on the audited roots (fork A). For each scorer fold f, the chain tables (writers and
// chain readers) are refitted without f, the letter reader is set to hold f out, and f's roots are spelled by
// legacy, the pair bigram and the pair trigram with the scorer's replicate-0 seed, then read back with every reader
// alongside the dictionary's own spelling. The aligner is fitted on every fold.
//   REPO=$PWD bun dict-scores.ts CMU ROOT_JSON ALIGNED.jsonl OUT.jsonl [LIMIT_PER_FOLD]
import { writeFileSync } from "node:fs";
import { readAligned } from "./ngram.ts";
import { makeReaders } from "./readers.ts";
import { plainWriters } from "./variants.ts";
const R = process.env.REPO!;
const [source, phaseOne, alignedPath, out, limitArg] = process.argv.slice(2);
const limit = limitArg ? Number(limitArg) : Infinity;
const { loadWriterRoots } = await import(`${R}/evaluation/corpus/writer-roots.ts`);
const S = await import(`${R}/evaluation/corpus/real-word-score.ts`);
const { writeRoot, createWriterFromLanguage } = await import(`${R}/src/core/writers/registry.ts`);
const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
const { englishConfig } = await import(`${R}/src/config/english.ts`);
await import(`${R}/src/core/writers/builtin.ts`);
const adapters = await import(`${R}/src/core/writers/language-adapters.ts`);
const fallback = adapters.fittedPairBigramConfigFromLanguage(englishConfig).fallback;
const cfFallback = adapters.fittedContextFreeConfigFromLanguage(englishConfig).fallback;
const aligned = readAligned(alignedPath);
for (const r of aligned) if (r.fold !== S.foldOf(r.spelling)) throw new Error(`fold mismatch ${r.spelling}`);
const roots = await loadWriterRoots(source, phaseOne);
const legacy = createWriterFromLanguage(englishConfig);
const readers = makeReaders(aligned, fallback);
const copy = (root: any[]) => root.map((s) => ({ ...s, onset: [...s.onset], nucleus: [...s.nucleus], coda: [...s.coda] }));
const soundsOf = (syl: any[]) => syl.flatMap((s) => [...s.onset, ...s.nucleus, ...s.coda].map((p: any) => p.sound));
const lines: string[] = [];
const t0 = Date.now();
for (let fold = 0; fold < S.FOLD_COUNT; fold++) {
  const targets = roots.usable.filter((r: any) => S.foldOf(r.spelling) === fold).slice(0, limit);
  const w = plainWriters(aligned.filter((r) => r.fold !== fold), fallback, cfFallback);
  readers.forFold(fold);
  for (const t of targets) {
    const sounds = soundsOf(t.syllables);
    const seed = S.writerSeed(t.spelling, 0);
    const spell = (writer: any) => { try { return writeRoot(writer, { syllables: copy(t.syllables), rand: createSeededRng(seed) }).written.clean.toLowerCase(); } catch { return null; } };
    const cols: Record<string, string | null> = { dict: t.spelling, legacy: spell(legacy), bigram: spell(w.bigram), trigram: spell(w.trigram) };
    const row: any = { spelling: t.spelling, fold, syllables: t.syllables.length, sounds: sounds.join(" "), cols: {} };
    for (const [name, word] of Object.entries(cols)) row.cols[name] = word === null ? null : { word, ...readers.score(fold, word, sounds) };
    lines.push(JSON.stringify(row));
  }
  console.error(`fold ${fold}: ${targets.length} roots, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}
writeFileSync(out, lines.join("\n") + "\n");
