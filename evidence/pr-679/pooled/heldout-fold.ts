// One held-out fold of base (main's fit code), per-key (base minus one-sound keys <3 training roots hold; the
// earlier rule3 arm) and pooled (the branch's fit code). Same scoring as rule3/heldout.ts: scoreRealWords,
// writerSeed, 5 replicates, trigram reference. usage: node --import tsx heldout-fold.ts <fold>
import { writeFileSync } from "node:fs";
import { loadAligned, buildWriter, syllablesOf, spellRoot, withoutPairs, oneSoundHolders, MIN_ROOTS, type Tables } from "../rule3/lib.ts";
import * as mainFit from "./writer-fit.main.ts";
import * as branchFit from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/evaluation/corpus/writer-fit.ts";
import { createSeededRng } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/src/utils/random.ts";
import { BUCKETS, scoreRealWords, trigramReference, hasReducedVowel, type ScoringTarget, type Measure, type Cell } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/evaluation/corpus/real-word-score.ts";
import { readSpellings } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/evaluation/quality/uci/reference.ts";
import type { Syllable } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/src/types.ts";

const fold = Number(process.argv[2]);
const REPLICATES = 5;
const MEASURES: Exclude<Measure, "dictionaryRare">[] = ["exact", "writerRare", "realWord", "duplicate"];
const ROWS = [...BUCKETS, "all"] as const;
const roots = loadAligned();
const reference = trigramReference(await readSpellings());
const training = roots.filter((r) => r.fold !== fold);
const heldOut = roots.filter((r) => r.fold === fold);
interface Target extends ScoringTarget { syllables: Syllable[] }
const targets: Target[] = heldOut.map((root) => {
  const syllables = syllablesOf(root);
  return { spelling: root.spelling, syllableCount: syllables.length, reducedVowel: hasReducedVowel(syllables), syllables };
});
type T = Pick<Tables, "bigram" | "trigram" | "joins">;
const fit = (m: typeof mainFit): T => {
  const bigram = m.fitPairBigramTable(training);
  return { bigram, trigram: m.fitPairTrigramTable(training, bigram.pairs), joins: m.fitPairJoinTable(training) };
};
const base = fit(mainFit);
const perKeyDropped = new Set([...oneSoundHolders(training)].filter(([, n]) => n < MIN_ROOTS).map(([k]) => k));
const arms: Record<string, T> = {
  base,
  perKey: { ...withoutPairs(base.bigram, base.trigram, perKeyDropped), joins: base.joins },
  pooled: fit(branchFit as unknown as typeof mainFit),
};
const out: Record<string, unknown> = { fold, pairs: {}, errors: {}, rates: {}, targets: {} };
for (const [arm, tables] of Object.entries(arms)) {
  (out.pairs as any)[arm] = tables.bigram.pairs.length - 1;
  const writer = buildWriter(tables);
  const result = scoreRealWords(targets, reference, (t, seed) => spellRoot(writer, t.syllables, createSeededRng(seed)).clean, REPLICATES);
  (out.errors as any)[arm] = result.errors.length;
  const row: Record<string, Record<string, number>> = {};
  for (const r of ROWS) {
    const c: Cell = result.cells.all[r];
    const spelled = c.spelled.reduce((a, b) => a + b, 0);
    row[r] = Object.fromEntries(MEASURES.map((m) => [m, spelled ? 100 * c.counts[m].reduce((a, b) => a + b, 0) / spelled : NaN]));
    (out.targets as any)[r] = c.targets;
  }
  (out.rates as any)[arm] = row;
}
writeFileSync(new URL(`./heldout-fold-${fold}.json`, import.meta.url), JSON.stringify(out));
console.error(`fold ${fold}: pairs ${JSON.stringify(out.pairs)} errors ${JSON.stringify(out.errors)}`);
