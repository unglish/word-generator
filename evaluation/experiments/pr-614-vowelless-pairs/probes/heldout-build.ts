// Held out by word family, on the built writers, as the study's heldout.ts: family = SHA-256 of
// `writer-family-fold-v1:` and the first five letters, modulo 10. For each fold, each side's own fit
// (fitPairBigramTable, fitPairTrigramTable at that checkout) is run on the aligned roots outside the fold, and that
// checkout's createFittedPairTrigramWriter spells the fold's roots with the scorer's seeds, 5 replicates. The misread
// pairs and the fallback are the side's adapter's, from its bundled tables. Exact match; writer rare (D1: a letter
// trigram of ^spelling$ that no reference spelling outside the target's family fold has); real word; and the
// study's gaps on replicate 0.
//   STUDY=<study probes> REPO=<checkout at 86e7030d> SIDE=<checkout> ALIGNED=… CMU=… ROOT_JSON=… \
//     bun heldout-build.ts LABEL OUT.json
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
const STUDY = process.env.STUDY!, SIDE = process.env.SIDE!;
const { aligned, createSeededRng, soundsOfSyllables } = await import(`${STUDY}/common.ts`);
const { GapTally, gapsOf } = await import(`${STUDY}/gaps.ts`);
const SC = await import(`${SIDE}/evaluation/corpus/real-word-score.ts`);
const { readSpellings } = await import(`${SIDE}/evaluation/quality/uci/reference.ts`);
const { loadWriterRoots } = await import(`${SIDE}/evaluation/corpus/writer-roots.ts`);
const { fitPairBigramTable, fitPairTrigramTable } = await import(`${SIDE}/evaluation/corpus/writer-fit.ts`);
const { createFittedPairTrigramWriter } = await import(`${SIDE}/src/core/writers/fitted-pair-trigram.ts`);
const { FITTED_PAIR_BIGRAM_TABLE_VERSION } = await import(`${SIDE}/src/core/writers/fitted-pair-bigram-data.ts`);
const { FITTED_PAIR_TRIGRAM_TABLE_VERSION } = await import(`${SIDE}/src/core/writers/fitted-pair-trigram-data.ts`);
const { fittedPairTrigramConfigFromLanguage } = await import(`${SIDE}/src/core/writers/language-adapters.ts`);
const { writeRoot } = await import(`${SIDE}/src/core/writers/registry.ts`);
const { englishConfig } = await import(`${SIDE}/src/index.ts`);
const { fallback, misread } = fittedPairTrigramConfigFromLanguage(englishConfig);
const [label, out] = process.argv.slice(2);
const spellings: string[] = await readSpellings(); const reference = new Set(spellings);
const family = (s: string) => createHash("sha256").update(`writer-family-fold-v1:${s.slice(0, 5)}`).digest().readUInt32BE(0) % 10;
const grams = (s: string) => { const m = `^${s}$`; return Array.from({ length: Math.max(0, m.length - 2) }, (_, i) => m.slice(i, i + 3)); };
const total = new Map<string, number>(); const byFold = Array.from({ length: 10 }, () => new Map<string, number>());
for (const s of spellings) for (const g of new Set(grams(s))) { total.set(g, (total.get(g) ?? 0) + 1); const m = byFold[family(s)]; m.set(g, (m.get(g) ?? 0) + 1); }
const rare = (s: string, f: number) => grams(s).some((g) => (total.get(g) ?? 0) - (byFold[f].get(g) ?? 0) < 1);
const targets = (await loadWriterRoots(process.env.CMU!, process.env.ROOT_JSON!)).usable as { spelling: string; syllables: any[] }[];
const groupsOf = (units: any[]): [string, number[]][] => {
  const groups: [string, number[]][] = [];
  units.forEach((u, i) => { if (u.selected) groups.push([u.selected, [i]]); else groups.at(-1)![1].push(i); });
  return groups;
};
const copy = (root: any[]) => root.map((s) => ({ ...s, onset: [...s.onset], nucleus: [...s.nucleus], coda: [...s.coda] }));
const REPS = 5;
const n = Array(REPS).fill(0), exact = Array(REPS).fill(0), rareN = Array(REPS).fill(0), real = Array(REPS).fill(0);
let errors = 0; const gaps = new GapTally(); const t0 = performance.now();
for (let f = 0; f < 10; f++) {
  const outside = aligned.filter((r: any) => family(r.spelling) !== f);
  const bigram = fitPairBigramTable(outside);
  const spell = createFittedPairTrigramWriter({
    table: { version: FITTED_PAIR_BIGRAM_TABLE_VERSION, source: {} as any, ...bigram },
    trigrams: { version: FITTED_PAIR_TRIGRAM_TABLE_VERSION, source: {} as any, ...fitPairTrigramTable(outside, bigram.pairs) },
    fallback, misread,
  });
  for (const t of targets) {
    if (family(t.spelling) !== f) continue;
    for (let rep = 0; rep < REPS; rep++) {
      let o: string;
      try {
        const written = writeRoot(spell, { syllables: copy(t.syllables), rand: createSeededRng(SC.writerSeed(t.spelling, rep)) });
        o = written.written.clean.toLowerCase();
        if (rep === 0) {
          const sounds = soundsOfSyllables(t.syllables.map((s: any) => ({ stress: s.stress ?? null, onset: s.onset.map((p: any) => p.sound), nucleus: s.nucleus.map((p: any) => p.sound), coda: s.coda.map((p: any) => p.sound) })));
          gaps.add(gapsOf(sounds, groupsOf(written.spelling.current().units)));
        }
      } catch { errors++; continue; }
      n[rep]++; if (o === t.spelling) exact[rep]++; if (rare(o, f)) rareN[rep]++; if (o !== t.spelling && reference.has(o)) real[rep]++;
    }
  }
  console.error(label, "fold", f, "done", ((performance.now() - t0) / 1000).toFixed(0), "s");
}
const med = (v: number[]) => { const s = v.map((x, i) => 100 * x / n[i]).sort((a, b) => a - b); return { median: +s[2].toFixed(2), low: +s[0].toFixed(2), high: +s[4].toFixed(2) }; };
const result = { label, roots: targets.length, errors, exact: med(exact), writerRare: med(rareN), realWord: med(real), gapsReplicate0: gaps.row() };
writeFileSync(out, JSON.stringify(result, null, 1));
console.log(JSON.stringify(result));
