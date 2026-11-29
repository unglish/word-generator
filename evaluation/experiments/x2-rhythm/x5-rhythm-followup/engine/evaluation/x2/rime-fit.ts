import assert from "node:assert/strict";
import { createReadStream } from "node:fs";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { createInterface } from "node:readline";
import { join } from "node:path";
import { createGunzip, gunzipSync } from "node:zlib";
import {
  inferSyllables, onsetInventories, suppliedSyllables, type Syllabification, type SyllableIndices,
} from "../corpus/syllabified-reference.js";
import { cmuLegacyEnglishAdapter, type MappedPhone } from "../corpus/variety-adapter.js";
import { foldFor } from "../quality/uci/scorer.js";
import { sha256 } from "../quality/uci/reference.js";
import type { Syllable } from "../../src/types.js";
import type { SyllableSnapshot } from "../../src/core/trace.js";
import { englishConfig } from "../../src/index.js";
import { add } from "./rime-audit.js";

const [, , inputs, dir, out] = process.argv;
assert(inputs && dir && out);
const mapped = gunzipSync(await readFile(join(inputs, "mapped-roots.jsonl.gz")));
const manifest = JSON.parse(await readFile(join(inputs, "x5-manifest.json"), "utf8"));
assert.equal(sha256(mapped), manifest.files["mapped-roots.jsonl"]);
interface DictionaryRow {
  source: { spelling: string };
  surfaces: { spelling: string }[];
  phones: MappedPhone[];
  splits: { "audited-min3": Syllabification };
}
const roots: DictionaryRow[] = mapped.toString().trimEnd().split("\n").map(line => JSON.parse(line));
assert.equal(roots.length, 20851);
assert.equal(new Set(roots.map(row => row.source.spelling)).size, roots.length);
assert.equal(roots.reduce((n, row) => n + row.surfaces.length, 0), 42670);
const inventories = onsetInventories([], roots.map(row => row.phones), () => {
  throw new Error("This fit only uses audited-min3.");
});
const phonesBySound = new Map(englishConfig.phonemes.map(phone => [phone.sound, phone]));
const phone = (sound: string) => {
  const entry = phonesBySound.get(sound);
  assert(entry, sound);
  return entry;
};
const toSyllable = (s: SyllableSnapshot): Syllable => ({
  onset: s.onset.map(phone), nucleus: s.nucleus.map(phone), coda: s.coda.map(phone), stress: s.stress,
});
const spec = { algorithm: "sha256-first-u64be-mod", encoding: "json-string-array-v1", count: 5 } as const;
const rootFold = (phones: MappedPhone[]) => foldFor(phones.map(p => p.comparison ?? p.raw), spec);
const position = (slot: number, length: number) => length === 1 ? "only" : slot === 0 ? "initial"
  : slot === length - 1 ? "final" : "medial";
function rime(phones: MappedPhone[], s: SyllableIndices) {
  const parts = [...s.nucleus, ...s.coda].map(i => phones[i].fit);
  if (parts.some(p => p.status === "ambiguous")) return { kind: "ambiguous" } as const;
  if (parts.some(p => p.status !== "permitted")) return { kind: "unavailable" } as const;
  return { kind: "permitted", key: JSON.stringify(parts.map(p => p.status === "permitted" && p.identityId)) } as const;
}
function cells(syllables: SyllableIndices[], phones: MappedPhone[]) {
  return syllables.map((s, index) => {
    const mark = phones[s.nucleus[0]].stress;
    const stratum = `${syllables.length}/${position(index, syllables.length)}/${mark}`;
    return { mark, stratum, rime: rime(phones, s) };
  });
}
interface Weights { n: number; counts: Map<string, number> }
interface Model { cells: Map<string, Weights>; vocabulary: Set<string> }
const fits: Model[] = Array.from({ length: spec.count }, () => ({ cells: new Map(), vocabulary: new Set() }));
function see(model: Model, stratum: string, rimeKey: string) {
  const dist = model.cells.get(stratum) ?? { n: 0, counts: new Map() };
  dist.n++;
  dist.counts.set(rimeKey, (dist.counts.get(rimeKey) ?? 0) + 1);
  model.cells.set(stratum, dist);
  model.vocabulary.add(rimeKey);
}
const dict = roots.map(row => {
  const { phones } = row;
  const split = inferSyllables(phones, "audited-min3", inventories);
  assert.deepEqual(split, row.splits["audited-min3"]);
  const fold = rootFold(phones);
  if (split.status === "inferred") {
    for (const datum of cells(split.syllables, phones)) {
      if (datum.rime.kind !== "permitted") continue;
      for (const [index, model] of fits.entries()) {
        if (index === fold) continue;
        see(model, datum.stratum, datum.rime.key);
        see(model, String(datum.mark), datum.rime.key);
      }
    }
  }
  return { phones, split, fold };
});

interface ScoreTotals {
  n: number; bits: number; exact: number; backoff: number; seen: number;
}
interface Population {
  counts: Record<string, number>;
  byStratum: Record<string, ScoreTotals>;
  byFold: Record<string, ScoreTotals>;
}
const groups = new Map<string, Population>();
function population(id: string) {
  const data = groups.get(id) ?? { counts: {}, byStratum: {}, byFold: {} };
  groups.set(id, data);
  return data;
}
function countScore(group: Record<string, ScoreTotals>, key: string, bits: number, exact: boolean, seen: boolean) {
  const totals = group[key] ??= { n: 0, bits: 0, exact: 0, backoff: 0, seen: 0 };
  totals.n++;
  totals.bits += bits;
  if (exact) totals.exact++;
  else totals.backoff++;
  if (seen) totals.seen++;
}
function evaluate(data: Population, phones: MappedPhone[], split: Syllabification, fold: number, developmentFold?: number) {
  const { counts, byStratum, byFold } = data;
  add(counts, "roots");
  add(counts, `root/status/${split.status}`);
  if (phones.some(p => p.kind === "vowel" && p.stress === 2)) add(counts, "root/secondary");
  if (split.status === "unavailable") {
    add(counts, `root/reason/${split.reason}`);
    return;
  }
  const marks = split.syllables.map(s => phones[s.nucleus[0]].stress);
  const length = marks.length;
  const primary = marks.indexOf(1);
  const secondary = marks.includes(2);
  add(counts, `rhythm/${length}/total`);
  if (secondary) add(counts, `rhythm/${length}/secondary`);
  if (developmentFold !== undefined) {
    const label = `rhythm/${length}/fold/${developmentFold}`;
    add(counts, `${label}/total`);
    if (secondary) add(counts, `${label}/secondary`);
  }
  add(counts, `rhythm/${length}/primary/${primary}`);
  for (const [slot, syllable] of split.syllables.entries()) {
    if (marks[slot] !== 2) continue;
    const coda = syllable.coda.length > 0;
    const nuclei = syllable.nucleus.map(i => phones[i].fit);
    const quantities = nuclei.map(p => p.status === "permitted"
      ? phonesBySound.get(p.sound)?.nuclearQuantity?.moras : undefined);
    const weight = coda || quantities.reduce<number>((n, q) => n + (q ?? 0), 0) >= 2 ? "heavy"
      : quantities.every(q => q !== undefined) ? "light" : "unknown";
    if (Math.abs(primary - slot) === 1) add(counts, `rhythm/${length}/adjacent`);
    add(counts, `rhythm/${length}/placement/${primary}/${slot}/${coda ? "closed" : "open"}/${weight}`);
  }
  if (split.status === "inferred") {
    const ambiguous = split.boundaries.filter(b => b.splits.filter(s => s.licensed).length > 1).length;
    add(counts, "boundary/total", split.boundaries.length);
    add(counts, "boundary/multiple-licensed", ambiguous);
    if (ambiguous) add(counts, "root/ambiguous-boundary");
  }
  const model = fits[fold];
  for (const { mark, stratum, rime: value } of cells(split.syllables, phones)) {
    add(counts, "slots");
    add(counts, `mark/${mark}`);
    add(counts, `identity/${value.kind}`);
    add(counts, `coverage/${stratum}/${value.kind}`);
    if (value.kind !== "permitted") continue;
    if (mark !== 1 && mark !== 2 && mark !== 0) continue;
    const exact = model.cells.get(stratum);
    const weights = exact ?? model.cells.get(String(mark));
    assert(weights);
    const heldCount = weights.counts.get(value.key) ?? 0;
    const bits = -Math.log2((heldCount + 1) / (weights.n + model.vocabulary.size + 1));
    countScore(byStratum, stratum, bits, !!exact, heldCount > 0);
    countScore(byFold, `${fold}/${mark}`, bits, !!exact, heldCount > 0);
  }
}
const reference = population("dictionary/inferred");
for (const row of dict) evaluate(reference, row.phones, row.split, row.fold);
interface Draw {
  arms: Record<string, { root: SyllableSnapshot[] }>;
}
const comparisonFiles = (await readdir(dir)).filter(name => name.endsWith(".jsonl.gz"));
const baselineOnly = process.env.X2_RIME_BASELINE === "1";
for (const name of comparisonFiles.sort()) {
  if (baselineOnly && !name.startsWith("production-lexicon-bare-")) continue;
  const cell = name.startsWith("production") ? "production" : "control";
  const profile = name.includes("lexicon-bare") ? "lexicon-bare" : "lexicon-default";
  const metadata = JSON.parse(await readFile(join(dir, name.replace(".jsonl.gz", ".json")), "utf8"));
  const input = createReadStream(join(dir, name)).pipe(createGunzip());
  for await (const line of createInterface({ input })) {
    const row: Draw = JSON.parse(line);
    for (const [arm, { root }] of Object.entries(row.arms)) {
      if (baselineOnly && arm !== "A" && arm !== "C") continue;
      const word = { syllables: root.map(toSyllable) };
      const phones = cmuLegacyEnglishAdapter.mapGenerated(word);
      const supplied = suppliedSyllables(word);
      const split = inferSyllables(phones, "audited-min3", inventories);
      const label = `${cell}/${profile}/${arm}`;
      const fold = rootFold(phones);
      const inferred = population(label + "/inferred");
      evaluate(inferred, phones, split, fold, metadata.fold);
      evaluate(population(label + "/supplied"), phones, supplied, fold, metadata.fold);
      if (split.status === "inferred") {
        for (const [i, b] of split.boundaries.entries()) {
          const left = supplied.syllables[i];
          const right = supplied.syllables[i + 1];
          const comparable = left?.nucleus.at(-1) === b.leftNucleus && right?.nucleus[0] === b.rightNucleus;
          add(inferred.counts, `supplied-boundary/${!comparable ? "unaligned" : left.coda.length === b.chosenCodaSize ? "match" : "disagree"}`);
        }
      }
    }
  }
  console.log("rime comparison", name);
}
for (const [key, value] of groups) {
  if (key.startsWith("dictionary/")) continue;
  const mean = (s: ScoreTotals) => s.bits / s.n;
  const matched: Record<string, { strata: number; slots: number; generatedBits: number; referenceBits: number }> = {};
  for (const [cell, totals] of Object.entries(value.byStratum)) {
    if (cell.endsWith("/0")) continue;
    const ref = reference.byStratum[cell];
    if (!ref) continue;
    const mark = cell.split("/").at(-1)!;
    const m = matched[mark] ??= { strata: 0, slots: 0, generatedBits: 0, referenceBits: 0 };
    m.strata++;
    m.slots += totals.n;
    m.generatedBits += totals.bits;
    m.referenceBits += mean(ref) * totals.n;
  }
  Object.assign(value, { matchedStressLength: Object.fromEntries(Object.entries(matched).map(([mark, x]) =>
    [mark, { ...x, generatedMeanBits: x.generatedBits / x.slots, referenceMeanBits: x.referenceBits / x.slots }])) });
}
const standardized: Record<string, unknown> = {};
for (const id of groups.keys()) {
  if (id.startsWith("dictionary/")) continue;
  const [cell, profile, , split] = id.split("/");
  const key = `${cell}/${profile}/${split}`;
  if (standardized[key]) continue;
  const peers = [...groups].filter(([group]) =>
    group.startsWith(`${cell}/${profile}/`) && group.endsWith(`/${split}`));
  standardized[key] = Object.fromEntries([1, 2].map(mark => {
    const strata = Object.keys(reference.byStratum).filter(s =>
      s.endsWith(`/${mark}`) && peers.every(([, group]) => group.byStratum[s]?.n));
    const referenceSlots = strata.reduce((n, s) => n + reference.byStratum[s].n, 0);
    const mean = (group: Population) => referenceSlots === 0 ? null : strata.reduce((sum, s) =>
      sum + group.byStratum[s].bits / group.byStratum[s].n * reference.byStratum[s].n, 0) / referenceSlots;
    return [mark, { strata, referenceSlots, heldOutReferenceMeanBits: mean(reference),
      generatedMeanBits: Object.fromEntries(peers.map(([label, group]) => [label.split("/")[2], mean(group)])) }];
  }));
}
await writeFile(out, JSON.stringify({
  archive: "archive/pr-568", archiveDigest: manifest.files["mapped-roots.jsonl"], fold: spec,
  inventories: [...inventories.minimumThree].sort(), fitVocabularyByFold: fits.map(model => model.vocabulary.size),
  populations: Object.fromEntries(groups), standardized,
}, null, 2) + "\n");
