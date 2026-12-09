// Part 1 on dictionary roots, held out by word family: for each family fold (SHA-256 of `writer-family-fold-v1:` and
// the first five letters, modulo 10) the chain is refitted from the aligned roots outside the fold and the fold's
// roots are spelled, replicate 0 of the scorer's seeds. Odd = the detector with reference spellings outside the
// target's family fold. Rows are roots the trigram spells wrong with an odd spelling.
//   REPO=$PWD ALIGNED=<aligned.jsonl> CMU=<cmudict.dict> ROOT_JSON=<root.json> bun run-dict.ts OUT.md
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { aligned, fallback, fitted, pairsFromTrace, readSpellings, SC, spellTraced, startFittedSpelling } from "./common.ts";
import { Counts, asWriter, sampler, trigramProb, type Root } from "./model.ts";
import { attribute, d1, d2, pairOrigins } from "./attribute.ts";
import { causeTable, type Row } from "./report.ts";
const R = process.env.REPO!;
const { loadWriterRoots } = await import(`${R}/evaluation/corpus/writer-roots.ts`);
const [out] = process.argv.slice(2);
const spellings: string[] = await readSpellings();
const family = (s: string) => createHash("sha256").update(`writer-family-fold-v1:${s.slice(0, 5)}`).digest().readUInt32BE(0) % 10;
const D = { D1: d1(spellings, family), D2: d2(spellings, family) };
const D1spelling = d1(spellings, SC.foldOf);
const targets = (await loadWriterRoots(process.env.CMU!, process.env.ROOT_JSON!)).usable as { spelling: string; syllables: any[] }[];
const rows: Record<string, Row[]> = { D1: [], D2: [] };
const own = { D1: 0, D2: 0, D1spelling: 0 }; let wrong = 0;
for (let f = 0; f < 10; f++) {
  const fit = fitted(aligned.filter((r: Root) => family(r.spelling) !== f));
  const c = new Counts(fit); const origins = pairOrigins(fit);
  const writer = asWriter("scratch-trigram", sampler(c, trigramProb(c), fallback, 3), startFittedSpelling);
  for (const t of targets) {
    if (family(t.spelling) !== f) continue;
    if (D.D1.spots(t.spelling, f).length) own.D1++; if (D.D2.spots(t.spelling, f).length) own.D2++; if (D1spelling.spots(t.spelling, SC.foldOf(t.spelling)).length) own.D1spelling++;
    const { clean, selections } = spellTraced(writer, t.syllables, SC.writerSeed(t.spelling, 0));
    const o = clean.toLowerCase(); if (o === t.spelling) continue; wrong++;
    const pairs = pairsFromTrace(selections);
    for (const [d, det] of Object.entries(D)) {
      const spots = det.spots(o, f); if (!spots.length) continue;
      rows[d].push({ id: t.spelling, sounds: pairs.flatMap((p) => p.sounds).join(" "), spelling: o, spots: attribute(pairs, spots, det.k, c, origins, 3), min: 0, dictOdd: det.spots(t.spelling, f).length > 0 });
    }
  }
  console.error("fold", f, "done");
}
const n = targets.length;
const head = [`# Odd spots on dictionary roots, trigram, held out by word family (replicate 0)`, "",
  `${n} roots; the trigram spells ${wrong} wrong (${(100 * wrong / n).toFixed(1)}%).`,
  `The dictionary's own spellings: D1 odd ${own.D1} (${(100 * own.D1 / n).toFixed(1)}%) with families held out, ${own.D1spelling} (${(100 * own.D1spelling / n).toFixed(1)}%) with the scorer's spelling folds; D2 odd ${own.D2} (${(100 * own.D2 / n).toFixed(1)}%) with families held out.`, ""];
// Rows: wrong and odd. The table's "roots" denominator is every root.
const all = (d: string) => [...rows[d], ...Array.from({ length: n - rows[d].length }, () => ({ id: "", sounds: "", spelling: "", spots: [], min: 0 }))];
writeFileSync(out, [...head, causeTable(all("D1"), "trigram D1, wrong and odd"), "", causeTable(all("D2"), "trigram D2, wrong and odd"), "",
  causeTable([...rows.D1.filter((r) => !r.dictOdd)], "trigram D1, wrong and odd, dictionary spelling not odd"), "",
  causeTable([...rows.D2.filter((r) => !r.dictOdd)], "trigram D2, wrong and odd, dictionary spelling not odd")].join("\n"));
console.log(JSON.stringify({ n, wrong, own, D1: rows.D1.length, D2: rows.D2.length }));
