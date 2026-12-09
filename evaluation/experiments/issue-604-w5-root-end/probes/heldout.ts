// Held out by word family, as archive/pr-611 study/probes/heldout.ts: family = SHA-256 of `writer-family-fold-v1:`
// and the first five letters, modulo 10. Per fold each variant is refitted from the aligned roots outside it and
// spells the fold's roots with the scorer's seeds, 5 replicates. Exact match; writer rare (D1: a letter trigram of
// ^spelling$ that no reference spelling outside the target's family fold has); real word. Also the three gaps on
// the held-out spellings.
//   REPO=… ALIGNED=… CMU=… ROOT_JSON=… bun heldout.ts VARIANT OUT.json
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { aligned, createSeededRng, soundsOfSyllables } from "./common.ts";
import { GapTally, gapsOf } from "./gaps.ts";
import { groupsOf, spelled, type Root } from "./model.ts";
import { MAKERS } from "./variants.ts";
const R = process.env.REPO!;
const SC = await import(`${R}/evaluation/corpus/real-word-score.ts`);
const { readSpellings } = await import(`${R}/evaluation/quality/uci/reference.ts`);
const { loadWriterRoots } = await import(`${R}/evaluation/corpus/writer-roots.ts`);
const [variant, out] = process.argv.slice(2);
const spellings: string[] = await readSpellings(); const reference = new Set(spellings);
const family = (s: string) => createHash("sha256").update(`writer-family-fold-v1:${s.slice(0, 5)}`).digest().readUInt32BE(0) % 10;
// D1 (archive/pr-611 attribute.ts d1): letter trigrams of ^s$ counted per family fold.
const grams = (s: string) => { const m = `^${s}$`; return Array.from({ length: Math.max(0, m.length - 2) }, (_, i) => m.slice(i, i + 3)); };
const total = new Map<string, number>(); const byFold = Array.from({ length: 10 }, () => new Map<string, number>());
for (const s of spellings) for (const g of new Set(grams(s))) { total.set(g, (total.get(g) ?? 0) + 1); const m = byFold[family(s)]; m.set(g, (m.get(g) ?? 0) + 1); }
const rare = (s: string, f: number) => grams(s).some((g) => (total.get(g) ?? 0) - (byFold[f].get(g) ?? 0) < 1);
const targets = (await loadWriterRoots(process.env.CMU!, process.env.ROOT_JSON!)).usable as { spelling: string; syllables: any[] }[];
const REPS = 5;
const n = Array(REPS).fill(0), exact = Array(REPS).fill(0), rareN = Array(REPS).fill(0), real = Array(REPS).fill(0);
let errors = 0; const gaps = new GapTally(); const t0 = performance.now(); let spelledCount = 0;
for (let f = 0; f < 10; f++) {
  const spell = MAKERS[variant](aligned.filter((r: Root) => family(r.spelling) !== f));
  for (const t of targets) {
    if (family(t.spelling) !== f) continue;
    const sounds = soundsOfSyllables(t.syllables.map((s: any) => ({ stress: s.stress ?? null, onset: s.onset.map((p: any) => p.sound), nucleus: s.nucleus.map((p: any) => p.sound), coda: s.coda.map((p: any) => p.sound) })));
    for (let rep = 0; rep < REPS; rep++) {
      let o: string;
      try {
        const draws = spell(sounds, createSeededRng(SC.writerSeed(t.spelling, rep)));
        o = spelled(draws).toLowerCase(); spelledCount++;
        if (rep === 0) gaps.add(gapsOf(sounds, groupsOf(draws)));
      } catch { errors++; continue; }
      n[rep]++; if (o === t.spelling) exact[rep]++; if (rare(o, f)) rareN[rep]++; if (o !== t.spelling && reference.has(o)) real[rep]++;
    }
  }
  console.error(variant, "fold", f, "done", ((performance.now() - t0) / 1000).toFixed(0), "s");
}
const med = (v: number[]) => { const s = v.map((x, i) => 100 * x / n[i]).sort((a, b) => a - b); return { median: +s[2].toFixed(2), low: +s[0].toFixed(2), high: +s[4].toFixed(2) }; };
const result = { variant, roots: targets.length, errors, exact: med(exact), writerRare: med(rareN), realWord: med(real), gapsReplicate0: gaps.row(), msPerRoot: +((performance.now() - t0) / spelledCount).toFixed(2) };
writeFileSync(out, JSON.stringify(result, null, 1));
console.log(JSON.stringify(result));
