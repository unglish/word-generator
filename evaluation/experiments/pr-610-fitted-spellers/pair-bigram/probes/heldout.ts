// Held-out real-word score (#604 W4): for each fold, refit the writer tables from the aligned roots outside it and spell that fold.
// The aligner itself was fitted on every fold. Run from the repository root:
//   REPO=$PWD bun heldout.ts CMU ROOT_JSON ALIGNED.jsonl OUT.md
import { writeFileSync } from "node:fs";
import { buildNgram, readAligned } from "./ngram.ts";
const R = process.env.REPO!;
const [source, phaseOne, alignedPath, out] = process.argv.slice(2);
const { loadWriterRoots } = await import(`${R}/evaluation/corpus/writer-roots.ts`);
const { readSpellings } = await import(`${R}/evaluation/quality/uci/reference.ts`);
const S = await import(`${R}/evaluation/corpus/real-word-score.ts`);
const { fitWriterTable, fitPairBigramTable } = await import(`${R}/evaluation/corpus/writer-fit.ts`);
const { createFittedContextFreeWriter } = await import(`${R}/src/core/writers/fitted-context-free.ts`);
const { createFittedPairBigramWriter } = await import(`${R}/src/core/writers/fitted-pair-bigram.ts`);
const { writeRoot } = await import(`${R}/src/core/writers/registry.ts`);
const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
const { englishConfig } = await import(`${R}/src/config/english.ts`);
const adapters = await import(`${R}/src/core/writers/language-adapters.ts`);

const roots = await loadWriterRoots(source, phaseOne);
const reference = S.trigramReference(await readSpellings());
const targets = roots.usable.map(({ spelling, syllables }: any) => ({ spelling, syllableCount: syllables.length, reducedVowel: S.hasReducedVowel(syllables), syllables }));
const aligned = readAligned(alignedPath);
const cfFallback = adapters.fittedContextFreeConfigFromLanguage(englishConfig).fallback;
const biFallback = adapters.fittedPairBigramConfigFromLanguage(englishConfig).fallback;
const copy = (root: any[]) => root.map((s) => ({ ...s, onset: [...s.onset], nucleus: [...s.nucleus], coda: [...s.coda] }));
const soundsOf = (root: any[]) => root.flatMap((s: any) => [...s.onset, ...s.nucleus, ...s.coda].map((p: any) => p.sound));
const folds = Array.from({ length: S.FOLD_COUNT }, (_, f) => aligned.filter((r) => r.fold !== f));
const viaSeam = (make: (rs: any[]) => any) => {
  const ws = folds.map(make);
  return (t: any, seed: number) => writeRoot(ws[S.foldOf(t.spelling)], { syllables: copy(t.syllables), rand: createSeededRng(seed) }).written.clean.toLowerCase();
};
const scratch = (order: 2 | 3, mode: "whole" | "ltr") => {
  const fs = folds.map((rs) => buildNgram(rs, order, biFallback));
  return (t: any, seed: number) => fs[S.foldOf(t.spelling)](soundsOf(t.syllables), createSeededRng(seed), mode).join("");
};
const spellers: Record<string, (t: any, seed: number) => string> = {
  "fitted-context-free (held out)": viaSeam((rs) => createFittedContextFreeWriter({ table: { ...fitWriterTable(rs) } as any, fallback: cfFallback })),
  "fitted-pair-bigram (held out)": viaSeam((rs) => createFittedPairBigramWriter({ table: { ...fitPairBigramTable(rs) } as any, fallback: biFallback })),
  "variant: bigram left to right (held out, scratch)": scratch(2, "ltr"),
  "variant: trigram whole root (held out, scratch)": scratch(3, "whole"),
};
const sections: string[] = [];
for (const [name, speller] of Object.entries(spellers)) {
  const t0 = Date.now();
  const result = S.scoreRealWords(targets, reference, speller, 5);
  const rows = S.ROWS.map((row: string) => {
    const cell = result.cells.all[row];
    return `| ${row} | ${cell.targets} | ${S.formatRate(S.rates(cell, "exact"))} | ${S.formatRate(S.rates(cell, "writerRare"))} | ${S.formatRate(S.rates(cell, "dictionaryRare"))} | ${S.formatRate(S.rates(cell, "realWord"))} |`;
  });
  sections.push(`### ${name}\n\nErrors: ${result.errors.length}.\n\n| Root syllables | Roots | Exact | Writer rare | Dictionary rare | Real word |\n| --- | ---: | ---: | ---: | ---: | ---: |\n${rows.join("\n")}\n`);
  console.error(name, Date.now() - t0, "ms");
}
writeFileSync(out, `# Held-out writer real-word score\n\nEach fold's tables are refitted from the aligned roots outside that fold; the fold's roots are then spelled. The aligner itself was fitted on every fold, so its letter groups are not held out. 5 replicates, the scorer's seeds. ${aligned.length} aligned roots; ${targets.length} scored.\n\n${sections.join("\n")}`);
