// Part 1 on generated roots: default generator, morphology off, seeds 604000 + 25·i, roots held fixed, spelled through
// writeRoot with createSeededRng(seed) and trace on. D1 = a letter trigram in no ordinary spelling (the scorer's
// writer rare with nothing held out), D2 = a letter 4-gram in no ordinary spelling, one of whose trigrams fewer than 20 spellings have.
//   REPO=$PWD ALIGNED=<aligned.jsonl> bun run-gen.ts N OUT.md [packets]
import { writeFileSync } from "node:fs";
import { aligned, fallback, fitted, pairsFromTrace, readSpellings, rootOf, SEEDS, shipped, show, spellTraced } from "./common.ts";
import { Counts } from "./model.ts";
import { attribute, d1, d2, pairOrigins } from "./attribute.ts";
import { continuationProb, letterBackoffProb } from "./variants.ts";
import { scratchWriters } from "./common.ts";
import { causeTable, type Row } from "./report.ts";
const [nArg, out, packets] = process.argv.slice(2);
const spellings: string[] = await readSpellings();
const D = { D1: d1(spellings), D2: d2(spellings) };
const W: Record<string, any> = { ...shipped, ...scratchWriters(aligned, { A: letterBackoffProb, B: continuationProb }).writers };
const NAMES = (process.env.WRITERS ?? "trigram,bigram").split(",");
const fitRoots = fitted(aligned); const c = new Counts(fitRoots); const origins = pairOrigins(fitRoots);
const seeds = packets ? [604000, 704000, 804000, 904000].flatMap((s) => SEEDS(s, 48)) : SEEDS(604000, Number(nArg));
const rows: Record<string, Row[]> = {};
for (const w of NAMES) for (const d of Object.keys(D)) rows[`${w} ${d}`] = [];
for (const seed of seeds) {
  const root = rootOf(seed);
  const legacy = spellTraced(shipped.legacy, root, seed).clean;
  for (const w of NAMES) {
    const { clean, selections } = spellTraced(W[w], root, seed); const pairs = pairsFromTrace(selections);
    for (const [d, det] of Object.entries(D)) rows[`${w} ${d}`].push({ id: String(seed), sounds: show(root), spelling: clean, spots: attribute(pairs, det.spots(clean), det.k, c, origins, w === "bigram" ? 2 : 3), min: 0, legacyOdd: det.spots(legacy).length > 0 });
  }
}
const parts = [`# Odd spots on ${seeds.length} generated roots`, ""];
for (const [label, r] of Object.entries(rows)) parts.push(causeTable(r, label), "");
writeFileSync(out, parts.join("\n"));
const summary = Object.fromEntries(Object.entries(rows).map(([k, r]) => [k, { odd: r.filter((x) => x.spots.length).length, avoidable: r.filter((x) => x.spots.length > x.min).length }]));
console.log(JSON.stringify(summary));
