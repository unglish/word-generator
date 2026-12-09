// Held out by word family (SHA-256 of `writer-family-fold-v1:` and the first five letters, modulo 10). For each fold
// the chain is refitted from the aligned roots outside it (letter-name roots left out, as writer-fit does) and the
// fold's roots are spelled with the scorer's seeds, 5 replicates. Writer rare (D1) and D2 use the reference spellings
// outside the target's family fold; real word uses every reference spelling. The aligner was fitted on every fold.
// Variety uses replicate 0: per sound (or two-sound pair's sounds), the letter groups used, their effective number
// exp(H), and the Jensen-Shannon divergence from the dictionary's own aligned pairs on the same roots.
// This copy adds the production writer: per fold, the production fit (fitPairBigramTable, fitPairTrigramTable) and
// createFittedPairTrigramWriter, beside the scratch chains.
//   REPO=$PWD ODD=<scratch odd probes> ALIGNED=<aligned.jsonl> CMU=<cmudict.dict> ROOT_JSON=<root.json> bun heldout-prod.ts OUT.md
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
const O = process.env.ODD!;
const { aligned, copy, createSeededRng, fallback, fitted, pairsFromTrace, readSpellings, SC, spellTraced, startFittedSpelling, writeRoot } = await import(`${O}/common.ts`);
const { Counts, asWriter, sampler, trigramProb } = await import(`${O}/model.ts`);
type Counts = any; type Root = any;
const { d1, d2 } = await import(`${O}/attribute.ts`);
const { letterBackoffProb } = await import(`${O}/variants.ts`);
const R = process.env.REPO!;
const { fitPairBigramTable, fitPairTrigramTable } = await import(`${R}/evaluation/corpus/writer-fit.ts`);
const { createFittedPairTrigramWriter } = await import(`${R}/src/core/writers/fitted-pair-trigram.ts`);
const { FITTED_PAIR_BIGRAM_TABLE_VERSION } = await import(`${R}/src/core/writers/fitted-pair-bigram-data.ts`);
const { FITTED_PAIR_TRIGRAM_TABLE_VERSION } = await import(`${R}/src/core/writers/fitted-pair-trigram-data.ts`);
const { loadWriterRoots } = await import(`${R}/evaluation/corpus/writer-roots.ts`);
const [out] = process.argv.slice(2);
const spellings: string[] = await readSpellings(); const reference = new Set(spellings);
const family = (s: string) => createHash("sha256").update(`writer-family-fold-v1:${s.slice(0, 5)}`).digest().readUInt32BE(0) % 10;
const D1 = d1(spellings, family), D2 = d2(spellings, family);
const targets = (await loadWriterRoots(process.env.CMU!, process.env.ROOT_JSON!)).usable as { spelling: string; syllables: any[] }[];
const alignedBy = new Map(aligned.map((r: Root) => [r.spelling, r]));
const PROBS: Record<string, (c: Counts) => any> = { trigram: trigramProb, A: letterBackoffProb, P: () => null };
const REPS = 5;
const tally = Object.fromEntries(Object.keys(PROBS).map((w) => [w, { n: Array(REPS).fill(0), exact: Array(REPS).fill(0), rare: Array(REPS).fill(0), d2: Array(REPS).fill(0), real: Array(REPS).fill(0), errors: 0 }]));
const variety: Record<string, Map<string, Map<string, number>>> = { dictionary: new Map(), ...Object.fromEntries(Object.keys(PROBS).map((w) => [w, new Map()])) };
const addV = (m: Map<string, Map<string, number>>, sounds: string, letters: string) => { const x = m.get(sounds) ?? m.set(sounds, new Map()).get(sounds)!; x.set(letters, (x.get(letters) ?? 0) + 1); };
for (let f = 0; f < 10; f++) {
  const c = new Counts(fitted(aligned.filter((r: Root) => family(r.spelling) !== f)));
  const outside = aligned.filter((r: Root) => family(r.spelling) !== f);
  const bigram = fitPairBigramTable(outside);
  const production = createFittedPairTrigramWriter({
    table: { version: FITTED_PAIR_BIGRAM_TABLE_VERSION, source: {} as any, ...bigram },
    trigrams: { version: FITTED_PAIR_TRIGRAM_TABLE_VERSION, source: {} as any, ...fitPairTrigramTable(outside, bigram.pairs) },
    fallback,
  });
  const writers: Record<string, any> = Object.fromEntries(Object.entries(PROBS).filter(([w]) => w !== "P").map(([w, p]) => [w, asWriter(w, sampler(c, p(c), fallback, 3), startFittedSpelling)]));
  writers.P = production;
  for (const t of targets) {
    if (family(t.spelling) !== f) continue;
    const a = alignedBy.get(t.spelling); if (a) for (const p of a.pairs) addV(variety.dictionary, p.sounds.map((s) => s.sound).join(" "), p.letters);
    for (const [w, writer] of Object.entries(writers)) for (let rep = 0; rep < REPS; rep++) {
      const seed = SC.writerSeed(t.spelling, rep); let o: string;
      try {
        if (rep === 0) { const r = spellTraced(writer, t.syllables, seed); o = r.clean; for (const p of pairsFromTrace(r.selections)) addV(variety[w], p.sounds.join(" "), p.letters); }
        else o = writeRoot(writer, { syllables: copy(t.syllables), rand: createSeededRng(seed) }).written.clean;
      } catch { tally[w].errors++; continue; }
      o = o.toLowerCase(); const x = tally[w];
      x.n[rep]++; if (o === t.spelling) x.exact[rep]++; if (D1.spots(o, f).length) x.rare[rep]++; if (D2.spots(o, f).length) x.d2[rep]++; if (o !== t.spelling && reference.has(o)) x.real[rep]++;
    }
  }
  console.error("fold", f, "done");
}
const fmt = (v: number[], n: number[]) => { const s = v.map((x, i) => 100 * x / n[i]).sort((a, b) => a - b); return `${s[2].toFixed(2)} (${s[0].toFixed(2)}–${s[4].toFixed(2)})`; };
const lines = [`# Held out by word family, ${targets.length} roots, ${REPS} replicates (median, lowest–highest)`, "",
  "| Writer | Errors | Exact | Writer rare (D1) | D2 | Real word |", "| --- | ---: | ---: | ---: | ---: | ---: |"];
const names: Record<string, string> = { trigram: "trigram as it is (scratch)", A: "A letter backoff (scratch)", P: "production letter backoff" };
for (const [w, x] of Object.entries(tally)) lines.push(`| ${names[w]} | ${x.errors} | ${fmt(x.exact, x.n)} | ${fmt(x.rare, x.n)} | ${fmt(x.d2, x.n)} | ${fmt(x.real, x.n)} |`);
const ownD1 = targets.filter((t) => D1.spots(t.spelling, family(t.spelling)).length).length, ownD2 = targets.filter((t) => D2.spots(t.spelling, family(t.spelling)).length).length;
lines.push(`| dictionary's own spellings | – | 100 | ${(100 * ownD1 / targets.length).toFixed(2)} | ${(100 * ownD2 / targets.length).toFixed(2)} | – |`, "");
// Variety.
const H = (m: Map<string, number>) => { const n = [...m.values()].reduce((a, b) => a + b, 0); return Math.exp(-[...m.values()].reduce((h, v) => h + (v / n) * Math.log(v / n), 0)); };
const jsd = (p: Map<string, number>, q: Map<string, number>) => { const np = [...p.values()].reduce((a, b) => a + b, 0), nq = [...q.values()].reduce((a, b) => a + b, 0); let d = 0;
  for (const k of new Set([...p.keys(), ...q.keys()])) { const a = (p.get(k) ?? 0) / np, b = (q.get(k) ?? 0) / nq, m = (a + b) / 2; if (a) d += 0.5 * a * Math.log2(a / m); if (b) d += 0.5 * b * Math.log2(b / m); } return d; };
const keys = [...variety.dictionary.keys()].filter((k) => [...variety.dictionary.get(k)!.values()].reduce((a, b) => a + b, 0) >= 200).sort((a, b) => [...variety.dictionary.get(b)!.values()].reduce((x, y) => x + y, 0) - [...variety.dictionary.get(a)!.values()].reduce((x, y) => x + y, 0));
lines.push("## Variety, replicate 0", "", "Per sound with at least 200 dictionary pairs: letter groups used / effective number exp(H) / Jensen-Shannon divergence from the dictionary (bits).", "",
  `| Sound | dictionary | ${Object.keys(PROBS).map((w) => names[w]).join(" | ")} |`, `| --- | --- | ${Object.keys(PROBS).map(() => "---").join(" | ")} |`);
for (const k of keys) { const d = variety.dictionary.get(k)!; lines.push(`| /${k}/ | ${d.size} / ${H(d).toFixed(2)} | ${Object.keys(PROBS).map((w) => { const m = variety[w].get(k); return m ? `${m.size} / ${H(m).toFixed(2)} / ${jsd(m, d).toFixed(4)}` : "–"; }).join(" | ")} |`); }
const weighted = (w: string) => { let s = 0, n = 0; for (const [k, d] of variety.dictionary) { const m = variety[w].get(k); const c = [...d.values()].reduce((a, b) => a + b, 0); if (m) { s += c * jsd(m, d); n += c; } } return (s / n).toFixed(4); };
const groups = (w: string) => [...variety[w].values()].reduce((a, m) => a + m.size, 0);
lines.push("", `Weighted mean JS divergence over all sounds: ${Object.keys(PROBS).map((w) => `${names[w]} ${weighted(w)}`).join(", ")}.`, `Distinct (sounds, letters) pairs used: dictionary ${groups("dictionary")}, ${Object.keys(PROBS).map((w) => `${names[w]} ${groups(w)}`).join(", ")}.`);
writeFileSync(out, lines.join("\n"));
console.log(lines.slice(0, 9).join("\n"));
