// Real-word scores for the pair bigram and trigram from one tree (#604 W4), in sample and held out by word family.
//   REPO=<tree> bun score.ts CMU ROOT_JSON ALIGNED.jsonl
// In sample: the scorer's own scoreRealWords and createRootSpeller, as score:writer-real-words runs them.
// Held out: for each family fold (SHA-256 of `writer-family-fold-v1:` and the first five letters, modulo 10), the
// tables are refitted with that tree's writer-fit from the aligned roots outside the fold and the fold's roots are
// spelled; writer rare is tested against the reference spellings outside the target's family fold. The aligner
// itself was fitted on every fold. 5 replicates, the scorer's seeds.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
const R = process.env.REPO!;
const [source, phaseOne, alignedPath] = process.argv.slice(2);
const { loadWriterRoots } = await import(`${R}/evaluation/corpus/writer-roots.ts`);
const { readSpellings } = await import(`${R}/evaluation/quality/uci/reference.ts`);
const S = await import(`${R}/evaluation/corpus/real-word-score.ts`);
const { createRootSpeller } = await import(`${R}/evaluation/corpus/real-word-writer.ts`);
const { fitPairBigramTable, fitPairTrigramTable } = await import(`${R}/evaluation/corpus/writer-fit.ts`);
const { writeRoot } = await import(`${R}/src/core/writers/registry.ts`);
const { createFittedPairBigramWriter } = await import(`${R}/src/core/writers/fitted-pair-bigram.ts`);
const { createFittedPairTrigramWriter } = await import(`${R}/src/core/writers/fitted-pair-trigram.ts`);
const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
const { englishConfig } = await import(`${R}/src/config/english.ts`);
const adapters = await import(`${R}/src/core/writers/language-adapters.ts`);

const roots = await loadWriterRoots(source, phaseOne);
const spellings: string[] = await readSpellings();
const targets = roots.usable.map(({ spelling, syllables }: any) => ({ spelling, syllableCount: syllables.length, reducedVowel: S.hasReducedVowel(syllables), syllables }));
const aligned = readFileSync(alignedPath, "utf8").trim().split("\n").map((l) => JSON.parse(l));
const copy = (root: any[]) => root.map((s) => ({ ...s, onset: [...s.onset], nucleus: [...s.nucleus], coda: [...s.coda] }));
const fmt = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return `${s[2].toFixed(2)} (${s[0].toFixed(2)}–${s[4].toFixed(2)})`; };
const out: Record<string, any> = {};

const reference = S.trigramReference(spellings);
for (const writer of ["fitted-pair-bigram", "fitted-pair-trigram"]) {
  const spell = createRootSpeller({ ...englishConfig, writer });
  const result = S.scoreRealWords(targets, reference, (t: any, seed: number) => spell(t.syllables, createSeededRng(seed)), 5);
  const cell = result.cells.all.all;
  out[`${writer} in sample`] = { errors: result.errors.length, exact: fmt(S.rates(cell, "exact")), writerRare: fmt(S.rates(cell, "writerRare")), realWord: fmt(S.rates(cell, "realWord")) };
  console.error(writer, "in sample", JSON.stringify(out[`${writer} in sample`]));
}

const familyOf = (s: string) => createHash("sha256").update(`writer-family-fold-v1:${s.slice(0, 5)}`).digest().readUInt32BE(0) % S.FOLD_COUNT;
const total = new Map<string, number>(); const byFold = Array.from({ length: S.FOLD_COUNT }, () => new Map<string, number>());
for (const s of spellings) for (const t of S.trigrams(s)) { total.set(t, (total.get(t) ?? 0) + 1); byFold[familyOf(s)].set(t, (byFold[familyOf(s)].get(t) ?? 0) + 1); }
const familyRef = { spellings: new Set(spellings), total, byFold };
const fallback = adapters.fittedPairBigramConfigFromLanguage(englishConfig).fallback;
const SOURCE = { alignment: "scratch" } as any;
const perFold = Array.from({ length: S.FOLD_COUNT }, (_, f) => {
  const rs = aligned.filter((r: any) => familyOf(r.spelling) !== f);
  const bigram = { version: "fitted-pair-bigram-v1", source: SOURCE, ...fitPairBigramTable(rs) };
  const trigrams = { version: "fitted-pair-trigram-v1", source: SOURCE, ...fitPairTrigramTable(rs, bigram.pairs) };
  return { "fitted-pair-bigram": createFittedPairBigramWriter({ table: bigram, fallback }), "fitted-pair-trigram": createFittedPairTrigramWriter({ table: bigram, trigrams, fallback }) } as Record<string, any>;
});
for (const writer of ["fitted-pair-bigram", "fitted-pair-trigram"]) {
  const n = Array(5).fill(0), exact = Array(5).fill(0), rare = Array(5).fill(0), real = Array(5).fill(0); let errors = 0;
  for (let rep = 0; rep < 5; rep++) for (const t of targets) {
    const f = familyOf(t.spelling); let o: string;
    try { o = writeRoot(perFold[f][writer], { syllables: copy(t.syllables), rand: createSeededRng(S.writerSeed(t.spelling, rep)) }).written.clean.toLowerCase(); } catch { errors++; continue; }
    n[rep]++; if (o === t.spelling) exact[rep]++; if (S.isRare(familyRef, o, f)) rare[rep]++; if (o !== t.spelling && familyRef.spellings.has(o)) real[rep]++;
  }
  const pct = (c: number[]) => c.map((x, i) => 100 * x / n[i]);
  out[`${writer} held out (family)`] = { errors, exact: fmt(pct(exact)), writerRare: fmt(pct(rare)), realWord: fmt(pct(real)) };
  console.error(writer, "held out", JSON.stringify(out[`${writer} held out (family)`]));
}
console.log(JSON.stringify({ tree: R.endsWith("before-tree") ? "before" : "after", roots: targets.length, aligned: aligned.length, ...out }, null, 1));
