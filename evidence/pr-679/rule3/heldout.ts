// Held-out 10-fold score of base vs rule3, scored exactly as the real-word score does
// (scoreRealWords, writerSeed, trigram reference from the ordinary spellings), plus rare-pair use.
// usage: node --import tsx heldout.ts > heldout.out ; also writes heldout.json and rarepairs.json
import { writeFileSync } from "node:fs";
import { fitArm, loadAligned, buildWriter, syllablesOf, spellRoot, respellSyllables, type Arm, type Tables } from "./lib.ts";
import { createSeededRng } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/src/utils/random.ts";
import {
  BUCKETS, FOLD_COUNT, writerSeed, scoreRealWords, trigramReference, hasReducedVowel, type ScoringTarget, type Measure, type Cell,
} from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/evaluation/corpus/real-word-score.ts";
import { readSpellings } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/evaluation/quality/uci/reference.ts";
import { pairKeys, isLeftOutOfFit } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/evaluation/corpus/writer-fit.ts";
import type { Syllable } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/src/types.ts";
import type { AlignedRoot } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/evaluation/corpus/writer-alignment-corpus.ts";

const REPLICATES = 5;
const ARMS: Arm[] = ["base", "rule3"];
const MEASURES: Exclude<Measure, "dictionaryRare">[] = ["exact", "writerRare", "realWord", "duplicate"];
const ROWS = [...BUCKETS, "all"] as const;

const roots = loadAligned();
const reference = trigramReference(await readSpellings());
const missing = roots.filter((r) => !reference.spellings.has(r.spelling));
if (missing.length) throw new Error(`not ordinary: ${missing.slice(0, 5).map((r) => r.spelling)}`);

interface Target extends ScoringTarget { syllables: Syllable[]; root: AlignedRoot }
// rates[arm][fold][row][measure] = pooled % over the 5 replicates
const rates: Record<Arm, Record<string, Record<Measure, number>>[]> = { base: [], rule3: [] };
const targetsPerFold: Record<string, number>[] = [];
const errors: Record<Arm, number> = { base: 0, rule3: 0 };
const rare: any[] = [];
const trueRare = { roots: 0, base: 0, rule3: 0, spelled: 0, list: [] as any[] };
const keyCheck = { keys: 0, unknown: 0, badLetters: 0, examples: new Set<string>() };
const dropStats: { fold: number; dropped: number }[] = [];

for (let fold = 0; fold < FOLD_COUNT; fold++) {
  const training = roots.filter((r) => r.fold !== fold);
  const heldOut = roots.filter((r) => r.fold === fold);
  const targets: Target[] = heldOut.map((root) => {
    const syllables = syllablesOf(root);
    return { spelling: root.spelling, syllableCount: syllables.length, reducedVowel: hasReducedVowel(syllables), syllables, root };
  });
  const tables: Record<Arm, Tables> = { base: fitArm(training, "base"), rule3: fitArm(training, "rule3") };
  const dropped = tables.rule3.dropped;
  dropStats.push({ fold, dropped: dropped.size });
  const outputs: Record<Arm, Map<string, { clean: string; keys: string[] }>> = { base: new Map(), rule3: new Map() };
  for (const arm of ARMS) {
    const writer = buildWriter(tables[arm]);
    const known = new Set(tables[arm].bigram.pairs);
    const result = scoreRealWords(targets, reference, (t, seed) => {
      const out = spellRoot(writer, t.syllables, createSeededRng(seed));
      outputs[arm].set(`${t.spelling}|${seed}`, out);
      if (out.keys.map((k) => k.split(" ")[0]).join("") !== out.clean) keyCheck.badLetters++;
      for (const k of out.keys) { keyCheck.keys++; if (!known.has(k)) { keyCheck.unknown++; keyCheck.examples.add(`${arm}:${k}`); } }
      return out.clean;
    }, REPLICATES);
    errors[arm] += result.errors.length;
    const cells = result.cells.all;
    const row: Record<string, Record<Measure, number>> = {};
    for (const r of ROWS) {
      const c: Cell = cells[r];
      const spelled = c.spelled.reduce((a, b) => a + b, 0);
      row[r] = Object.fromEntries(MEASURES.map((m) => [m, spelled ? 100 * c.counts[m].reduce((a, b) => a + b, 0) / spelled : NaN])) as Record<Measure, number>;
    }
    rates[arm][fold] = row;
    if (arm === "base") targetsPerFold[fold] = Object.fromEntries(ROWS.map((r) => [r, cells[r].targets]));
  }
  // rare-pair use within held-out spellings (base arm uses a pair rule3 removes)
  for (const t of targets) {
    const trueKeys = isLeftOutOfFit(t.root) ? [] : pairKeys(t.root).filter((k) => k.split(" ").length === 2);
    const needsRare = trueKeys.some((k) => dropped.has(k));
    if (needsRare) trueRare.roots++;
    for (let rep = 0; rep < REPLICATES; rep++) {
      const seed = writerSeed(t.spelling, rep);
      const b = outputs.base.get(`${t.spelling}|${seed}`), r = outputs.rule3.get(`${t.spelling}|${seed}`);
      if (!b || !r) continue;
      if (needsRare) {
        trueRare.spelled++;
        if (b.clean === t.spelling) trueRare.base++;
        if (r.clean === t.spelling) trueRare.rule3++;
        if (rep === 0) trueRare.list.push({ fold, spelling: t.spelling, sounds: respellSyllables(t.syllables), rarePairs: trueKeys.filter((k) => dropped.has(k)), base: b.clean, rule3: r.clean });
      }
      const used = b.keys.filter((k) => dropped.has(k));
      if (used.length) rare.push({ fold, rep, spelling: t.spelling, sounds: respellSyllables(t.syllables), used, base: b.clean, rule3: r.clean, baseExact: b.clean === t.spelling, rule3Exact: r.clean === t.spelling, trueUsesRare: needsRare });
    }
  }
  console.error(`fold ${fold} done: ${heldOut.length} roots, dropped ${dropped.size}`);
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const sd = (xs: number[]) => { const m = mean(xs); return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1)); };
const f = (x: number, d = 2) => x.toFixed(d);
const lines: string[] = [];
lines.push(`# Held-out (10 folds x ${REPLICATES} replicates), ${roots.length} aligned roots; writer errors base ${errors.base} rule3 ${errors.rule3}`);
lines.push(`pair-key extraction check: ${keyCheck.keys} keys, ${keyCheck.unknown} not in that arm's table (${[...keyCheck.examples].slice(0, 12).join(" ")}), ${keyCheck.badLetters} spellings whose keys do not rebuild the letters`);
lines.push(`rule3 dropped per fold (one-sound pair keys held by <3 training roots): ${dropStats.map((d) => d.dropped).join(", ")}`);
for (const m of MEASURES) {
  lines.push(`\n## ${m} (% of spellings; mean ± SD across folds; paired diff = rule3 - base per fold)`);
  lines.push(`| syllables | roots | base | rule3 | diff mean ± SD | diff min..max | per-fold diffs |`);
  for (const r of ROWS) {
    const b = rates.base.map((x) => x[r][m]), q = rates.rule3.map((x) => x[r][m]), d = q.map((x, i) => x - b[i]);
    const n = targetsPerFold.reduce((a, x) => a + x[r], 0);
    lines.push(`| ${r} | ${n} | ${f(mean(b))} ± ${f(sd(b))} | ${f(mean(q))} ± ${f(sd(q))} | ${f(mean(d), 3)} ± ${f(sd(d), 3)} (SE ${f(sd(d) / Math.sqrt(d.length), 3)}) | ${f(Math.min(...d), 3)}..${f(Math.max(...d), 3)} | ${d.map((x) => f(x, 2)).join(" ")} |`);
  }
}
const rb = rare.length, rbExact = rare.filter((x) => x.baseExact).length, rrExact = rare.filter((x) => x.rule3Exact).length;
lines.push(`\n## Rare-pair use in held-out spellings (base arm output uses a pair rule3 removes in that fold)`);
lines.push(`spellings: ${rb} of ${roots.length * REPLICATES} (${f(100 * rb / (roots.length * REPLICATES), 3)}%); distinct roots ${new Set(rare.map((x) => x.spelling)).size}`);
lines.push(`base exact among them: ${rbExact}; rule3 exact on the same root+seed: ${rrExact}; of them the true spelling itself uses a removed pair: ${rare.filter((x) => x.trueUsesRare).length}`);
const byKey = new Map<string, number>(); for (const x of rare) for (const k of x.used) byKey.set(k, (byKey.get(k) ?? 0) + 1);
lines.push(`most used removed pairs: ${[...byKey].sort((a, b) => b[1] - a[1]).slice(0, 15).map(([k, n]) => `${k}:${n}`).join("  ")}`);
lines.push(`\n## Held-out roots whose true spelling uses a pair removed in training (rare pairs could only help here)`);
lines.push(`roots ${trueRare.roots}; spellings ${trueRare.spelled}; exact base ${trueRare.base}, rule3 ${trueRare.rule3}`);
writeFileSync(new URL("./heldout.json", import.meta.url), JSON.stringify({ rates, targetsPerFold, errors, dropStats }, null, 1));
writeFileSync(new URL("./rarepairs.json", import.meta.url), JSON.stringify({ rare, trueRare }, null, 1));
console.log(lines.join("\n"));
