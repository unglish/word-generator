// Held-out real-word score (#604 W4) under two splits. For each fold, the writer tables are refitted from the aligned
// roots outside it and that fold's roots are spelled. The aligner itself was fitted on every fold in both splits.
//   spelling: the scorer's folds (SHA-256 of the spelling).
//   family:   SHA-256 of the spelling's first five letters (the whole spelling when shorter), so a root and its
//             relatives (approximate, approximated) share a fold. Writer rare is then tested against the reference
//             spellings outside the target's family fold.
// Run from the repository root: REPO=$PWD bun heldout.ts CMU ROOT_JSON ALIGNED.jsonl OUT.md
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { readAligned } from "./ngram.ts";
import { plainWriters, stressWriters } from "./variants.ts";
const R = process.env.REPO!;
const [source, phaseOne, alignedPath, out] = process.argv.slice(2);
const { loadWriterRoots } = await import(`${R}/evaluation/corpus/writer-roots.ts`);
const { readSpellings } = await import(`${R}/evaluation/quality/uci/reference.ts`);
const S = await import(`${R}/evaluation/corpus/real-word-score.ts`);
const { writeRoot } = await import(`${R}/src/core/writers/registry.ts`);
const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
const { englishConfig } = await import(`${R}/src/config/english.ts`);
await import(`${R}/src/core/writers/builtin.ts`);
const { createWriterFromLanguage } = await import(`${R}/src/core/writers/registry.ts`);
const adapters = await import(`${R}/src/core/writers/language-adapters.ts`);

const roots = await loadWriterRoots(source, phaseOne);
const spellings: string[] = await readSpellings();
const targets = roots.usable.map(({ spelling, syllables }: any) => ({ spelling, syllableCount: syllables.length, reducedVowel: S.hasReducedVowel(syllables), syllables }));
const aligned = readAligned(alignedPath);
const familyOf = (spelling: string) => createHash("sha256").update(`writer-family-fold-v1:${spelling.slice(0, 5)}`).digest().readUInt32BE(0) % S.FOLD_COUNT;
const splits: Record<string, (spelling: string) => number> = { spelling: S.foldOf, family: familyOf };
const cfFallback = adapters.fittedContextFreeConfigFromLanguage(englishConfig).fallback;
const fallback = adapters.fittedPairBigramConfigFromLanguage(englishConfig).fallback;
const inventory = englishConfig.phonemes.map((p: any) => p.sound);
const copy = (root: any[]) => root.map((s) => ({ ...s, onset: [...s.onset], nucleus: [...s.nucleus], coda: [...s.coda] }));
const legacy = createWriterFromLanguage(englishConfig);

/** Letter-trigram counts of the reference spellings, in total and per fold of `foldOf`. */
function reference(foldOf: (s: string) => number) {
  const total = new Map<string, number>(); const byFold = Array.from({ length: S.FOLD_COUNT }, () => new Map<string, number>());
  for (const s of spellings) for (const t of S.trigrams(s)) { total.set(t, (total.get(t) ?? 0) + 1); byFold[foldOf(s)].set(t, (byFold[foldOf(s)].get(t) ?? 0) + 1); }
  return { spellings: new Set(spellings), total, byFold };
}
const ROWS = ["1", "2", "3", "4+", "all"] as const;
/** The scorer's exact, writer-rare and real-word rates, with the rarity fold and refit fold given by `foldOf`. */
function score(foldOf: (s: string) => number, ref: any, spell: (t: any, seed: number) => string, replicates = 5) {
  const cells = Object.fromEntries(ROWS.map((r) => [r, { targets: 0, n: Array(replicates).fill(0), exact: Array(replicates).fill(0), rare: Array(replicates).fill(0), real: Array(replicates).fill(0) }]));
  const rowsOf = (t: any) => [S.bucketOf(t.syllableCount), "all"];
  for (const t of targets) for (const r of rowsOf(t)) cells[r].targets++;
  let errors = 0;
  for (let rep = 0; rep < replicates; rep++) for (const t of targets) {
    let o: string; try { o = spell(t, S.writerSeed(t.spelling, rep)); } catch { errors++; continue; }
    const rare = S.isRare(ref, o, foldOf(t.spelling));
    for (const r of rowsOf(t)) { const c = cells[r]; c.n[rep]++; if (o === t.spelling) c.exact[rep]++; if (rare) c.rare[rep]++; if (o !== t.spelling && ref.spellings.has(o)) c.real[rep]++; }
  }
  const fmt = (c: any, k: string) => S.formatRate((c[k] as number[]).map((x, i) => 100 * x / c.n[i]).sort((a, b) => a - b));
  return { errors, rows: ROWS.map((r) => ({ row: r, targets: cells[r].targets, exact: fmt(cells[r], "exact"), rare: fmt(cells[r], "rare"), real: fmt(cells[r], "real") })) };
}
const sections: string[] = []; const summary: string[] = ["| Writer | Split | Exact | Writer rare | Real word |", "| --- | --- | ---: | ---: | ---: |"];
for (const [split, foldOf] of Object.entries(splits)) {
  const ref = split === "spelling" ? S.trigramReference(spellings) : reference(foldOf);
  const foldOfRoot = (r: any) => foldOf(r.spelling);
  const perFold = Array.from({ length: S.FOLD_COUNT }, (_, f) => aligned.filter((r) => foldOfRoot(r) !== f));
  const plain = perFold.map((rs) => plainWriters(rs, fallback, cfFallback));
  const keyed = perFold.map((rs) => stressWriters(rs, inventory, fallback));
  const via = (pick: (f: number) => any) => (t: any, seed: number) => writeRoot(pick(foldOf(t.spelling)), { syllables: copy(t.syllables), rand: createSeededRng(seed) }).written.clean.toLowerCase();
  const spellers: Record<string, (t: any, seed: number) => string> = {
    legacy: via(() => legacy),
    "fitted-context-free": via((f) => plain[f].control),
    "fitted-pair-bigram": via((f) => plain[f].bigram),
    "fitted-pair-trigram": via((f) => plain[f].trigram),
    "bigram + stress (scratch)": via((f) => keyed[f].bigram),
    "trigram + stress (scratch)": via((f) => keyed[f].trigram),
  };
  for (const [name, speller] of Object.entries(spellers)) {
    const t0 = Date.now(); const result = score(foldOf, ref, speller);
    const all = result.rows.at(-1)!;
    summary.push(`| ${name} | ${split} | ${all.exact} | ${all.rare} | ${all.real} |`);
    sections.push(`### ${name}, ${split} split\n\nErrors: ${result.errors}.\n\n| Root syllables | Roots | Exact | Writer rare | Real word |\n| --- | ---: | ---: | ---: | ---: |\n${result.rows.map((r) => `| ${r.row} | ${r.targets} | ${r.exact} | ${r.rare} | ${r.real} |`).join("\n")}\n`);
    console.error(split, name, all.exact, all.rare, `${Date.now() - t0} ms`);
  }
}
writeFileSync(out, `# Held-out writer real-word score, two splits\n\nFor each fold, the writer tables are refitted from the aligned roots outside it and that fold's roots are spelled. The aligner itself was fitted on every fold in both splits, so its letter groups are not held out. Legacy is not fitted on CMU, so it is the same in every split except for writer rare, whose reference fold changes. Spelling split: the scorer's folds. Family split: SHA-256 of \`writer-family-fold-v1:\` and the spelling's first five letters (the whole spelling when shorter), modulo 10; writer rare is tested against the reference spellings outside the target's family fold. 5 replicates, the scorer's seeds. ${aligned.length} aligned roots; ${targets.length} scored. The stress variants are scratch only.\n\n## Summary, all roots\n\n${summary.join("\n")}\n\n${sections.join("\n")}`);
