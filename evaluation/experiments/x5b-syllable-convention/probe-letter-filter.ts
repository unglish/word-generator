/**
 * X5b follow-up: how much does letter-length selection reshape the generator's sounds?
 *
 * Generates the five lexicon-bare development streams twice through the public API:
 *   - "filtered": the shipped English config.
 *   - "unfiltered": the same config with `letterLengthTargets` and
 *     `letterLengthRelaxedAfter` set to undefined (docs/rejection-accounting.md),
 *     so attempts are accepted on the phoneme target alone.
 * Compares phonemes, split-free vowel-anchored tables (X5b option C), stress
 * patterns, the generator's own medial split, and lengths, each against the
 * other arm and against the X5 CMU root reference. Read-only; development seeds only.
 *
 *   node --import tsx evaluation/experiments/x5b-syllable-convention/probe-letter-filter.ts \
 *     --rows /tmp/x5b/mapped-roots.jsonl --out /tmp/x5b/letter-filter.json
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { englishConfig } from "../../../src/config/english.js";
import type { LanguageConfig } from "../../../src/config/language.js";
import { createGenerator, createSeededRng, generateWord } from "../../../src/index.js";
import { addCount, histogram, type Histogram } from "../../corpus/joint.js";
import { suppliedSyllables } from "../../corpus/syllabified-reference.js";
import { cmuLegacyEnglishAdapter, type MappedPhone } from "../../corpus/variety-adapter.js";

const { values: args } = parseArgs({ options: {
  rows: { type: "string" }, out: { type: "string" },
  "words-per-seed": { type: "string", default: "10000" },
} });
if (!args.rows || !args.out) throw new Error("Use --rows --out");
const WORDS = Number(args["words-per-seed"]);

const protocol = JSON.parse(readFileSync(new URL("../../quality/protocol.json", import.meta.url), "utf8"));
const bare = protocol.profiles.find((p: { id: string }) => p.id === "lexicon-bare");
const SEEDS: number[] = bare.seeds.development; // development only; never validation

const unfilteredConfig: LanguageConfig = {
  ...englishConfig,
  syllableStructure: { ...englishConfig.syllableStructure, letterLengthTargets: undefined, letterLengthRelaxedAfter: undefined },
};
const ARMS = {
  filtered: createGenerator(englishConfig),
  unfiltered: createGenerator(unfilteredConfig),
} as const;
type Arm = keyof typeof ARMS;

/** Reference ER vowels are mapped to ɚ (the X5b recommendation) so both populations share labels. */
function sound(p: MappedPhone): string {
  if (p.kind !== "vowel") return p.comparison;
  if (p.fit.status === "permitted") return p.fit.sound;
  return p.raw.startsWith("ER") ? "ɚ" : p.raw;
}
/** Generated roots mark unstressed vowels "unmarked"; the reference uses 0. */
const stressOf = (p: MappedPhone) => p.stress === "unmarked" ? "0" : String(p.stress);
const key = (phones: readonly MappedPhone[]) => phones.map(sound).join(" ");

interface Tables {
  phonemes: Histogram; vc: Histogram; cv: Histogram; interlude: Histogram;
  stress: Histogram; syllables: Histogram; phonemeCount: Histogram;
  /** Same events keyed `shape§cell`: shape is what the word plan decides (C, V or edge; cluster length). */
  vcShaped: Histogram; cvShaped: Histogram; interludeShaped: Histogram;
}
const newTables = (): Tables => ({
  phonemes: histogram(), vc: histogram(), cv: histogram(), interlude: histogram(),
  stress: histogram(), syllables: histogram(), phonemeCount: histogram(),
  vcShaped: histogram(), cvShaped: histogram(), interludeShaped: histogram(),
});
const kindOf = (p: MappedPhone | undefined) => p ? (p.kind === "vowel" ? "V" : "C") : "#";

/** Split-free tables: identical under any syllabification (X5b option C). */
function count(t: Tables, phones: readonly MappedPhone[], w: number) {
  const nuclei = phones.flatMap((p, i) => p.kind === "vowel" ? [i] : []);
  for (const p of phones) addCount(t.phonemes, sound(p), w);
  for (const [n, v] of nuclei.entries()) {
    const st = stressOf(phones[v]);
    const next = phones[v + 1], prev = phones[v - 1];
    const final = n === nuclei.length - 1, initial = n === 0;
    const vc = `${final ? "final" : "medial"}:${st}|${sound(phones[v])} ${next ? sound(next) : "#"}`;
    const cv = `${initial ? "initial" : "medial"}:${st}|${prev ? sound(prev) : "#"} ${sound(phones[v])}`;
    addCount(t.vc, vc, w);
    addCount(t.vcShaped, `${kindOf(next)}§${vc}`, w);
    addCount(t.cv, cv, w);
    addCount(t.cvShaped, `${kindOf(prev)}§${cv}`, w);
    if (!final) {
      const cluster = phones.slice(v + 1, nuclei[n + 1]);
      const interlude = `${st}>${stressOf(phones[nuclei[n + 1]])}|${sound(phones[v])} [${key(cluster)}]`;
      addCount(t.interlude, interlude, w);
      addCount(t.interludeShaped, `${cluster.length}§${interlude}`, w);
    }
  }
  addCount(t.stress, `${nuclei.length}:${nuclei.map(v => stressOf(phones[v])).join("")}`, w);
  addCount(t.syllables, String(nuclei.length), w);
  addCount(t.phonemeCount, String(phones.length), w);
}

/** Total variation distance between two histograms, over the union of cells. */
function tv(a: Histogram, b: Histogram): number {
  let sum = 0;
  for (const k of new Set([...Object.keys(a.counts), ...Object.keys(b.counts)])) {
    sum += Math.abs((a.counts[k] ?? 0) / a.total - (b.counts[k] ?? 0) / b.total);
  }
  return round(sum / 2);
}
/**
 * Splits a shaped table's distance from the reference into the shape marginal
 * (decided by the word plan) and the reference-weighted distance between cells
 * within each shape (what selection tables control).
 */
function decompose(gen: Histogram, ref: Histogram) {
  const byShape = (h: Histogram) => {
    const out: Record<string, Histogram> = {};
    for (const [k, n] of Object.entries(h.counts)) addCount(out[k.split("§")[0]] ??= histogram(), k, n);
    return out;
  };
  const g = byShape(gen), r = byShape(ref);
  const marginal = (parts: Record<string, Histogram>, total: number) => {
    const m = histogram();
    for (const [s, h] of Object.entries(parts)) addCount(m, s, h.total);
    m.total = total;
    return m;
  };
  let within = 0;
  for (const [s, h] of Object.entries(r)) if (g[s]) within += (h.total / ref.total) * tv(g[s], h);
  return { shape: tv(marginal(g, gen.total), marginal(r, ref.total)), withinShape: round(within) };
}
const round = (x: number, d = 5) => Math.round(x * 10 ** d) / 10 ** d;
const share = (h: Histogram, k: string) => (h.counts[k] ?? 0) / h.total;

/** Cells whose share moves most between the arms, with the reference share for direction. */
function movers(f: Histogram, u: Histogram, ref: Histogram, n = 15) {
  const keys = [...new Set([...Object.keys(f.counts), ...Object.keys(u.counts)])];
  return keys.map(k => ({
    cell: k, filtered: round(share(f, k)), unfiltered: round(share(u, k)), reference: round(share(ref, k)),
    delta: round(share(f, k) - share(u, k)),
  })).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta) || a.cell.localeCompare(b.cell)).slice(0, n)
    .map(m => ({ ...m, filterMovesTowardReference: Math.abs(m.filtered - m.reference) < Math.abs(m.unfiltered - m.reference) }));
}

// Reference: X5 CMU roots, surface-weighted as in X5b.
const reference = newTables();
for (const line of readFileSync(args.rows, "utf8").trim().split("\n")) {
  const { phones, surfaces } = JSON.parse(line) as { phones: MappedPhone[]; surfaces: unknown[] };
  count(reference, phones, surfaces.length);
}

const tables: Record<Arm, Tables> = { filtered: newTables(), unfiltered: newTables() };
const perSeed: Record<number, Record<Arm, Tables>> = {};
const bySyllables: Record<Arm, Record<string, Tables>> = { filtered: {}, unfiltered: {} };
const letters: Record<Arm, Histogram> = { filtered: histogram(), unfiltered: histogram() };
const split: Record<Arm, Histogram> = { filtered: histogram(), unfiltered: histogram() };
const selection = { attempts: histogram(), status: histogram(), reasons: histogram(), relaxed: histogram() };
const fingerprints: Record<Arm, ReturnType<typeof createHash>> = { filtered: createHash("sha256"), unfiltered: createHash("sha256") };
let identical = 0, sameShape = 0, parityChecked = 0;

for (const seed of SEEDS) {
  const rands = { filtered: createSeededRng(seed), unfiltered: createSeededRng(seed) };
  const parity = createSeededRng(seed);
  perSeed[seed] = { filtered: newTables(), unfiltered: newTables() };
  for (let draw = 0; draw < WORDS; draw++) {
    const out = {} as Record<Arm, { spelling: string; phones: MappedPhone[] }>;
    for (const arm of Object.keys(ARMS) as Arm[]) {
      const word = ARMS[arm].generateWord({ mode: "lexicon", morphology: false, rand: rands[arm], trace: true });
      if (!word.lexical || !word.trace) throw new Error("Missing lexical root or trace.");
      const root = { syllables: word.lexical.root };
      const phones = cmuLegacyEnglishAdapter.mapGenerated(root);
      count(tables[arm], phones, 1);
      count(perSeed[seed][arm], phones, 1);
      count(bySyllables[arm][String(phones.filter(p => p.kind === "vowel").length)] ??= newTables(), phones, 1);
      addCount(letters[arm], `${phones.filter(p => p.kind === "vowel").length}:${word.written.clean.length}`);
      const supplied = suppliedSyllables(root).syllables;
      for (let i = 1; i < supplied.length; i++) {
        const cluster = supplied[i - 1].coda.length + supplied[i].onset.length;
        if (cluster === 1) addCount(split[arm], supplied[i - 1].coda.length === 1 ? "lone C -> coda" : "lone C -> onset");
      }
      fingerprints[arm].update(`${seed}|${draw}|${word.written.clean}|${phones.map(p => p.raw).join(" ")}\n`);
      out[arm] = { spelling: word.written.clean, phones };
      if (arm === "filtered") {
        const s = word.trace.selection!;
        addCount(selection.attempts, String(s.attemptsExecuted));
        addCount(selection.status, `${s.status}:${s.acceptedBy}`);
        for (const [r, n] of Object.entries(s.rejectionReasons)) if (n) addCount(selection.reasons, r, n);
        if (s.scheduledRelaxedAfter !== undefined) addCount(selection.relaxed, String(s.scheduledRelaxedAfter));
        // createGenerator(englishConfig) must equal the default generator.
        if (draw < 200) {
          parityChecked++;
          const d = generateWord({ mode: "lexicon", morphology: false, rand: parity });
          if (d.written.clean !== word.written.clean) throw new Error(`Parity failure at ${seed}:${draw}`);
        }
      }
    }
    if (out.filtered.spelling === out.unfiltered.spelling && key(out.filtered.phones) === key(out.unfiltered.phones)) identical++;
    const shape = (ph: MappedPhone[]) => ph.map(p => p.kind === "vowel" ? "V" : "C").join("");
    if (shape(out.filtered.phones) === shape(out.unfiltered.phones)) sameShape++;
  }
}

/** One family's generated table, each syllable count weighted by its share in the reference. */
function reweighted(arm: Arm, family: keyof Tables): Histogram {
  const out = histogram();
  for (const [n, t] of Object.entries(bySyllables[arm])) {
    const weight = share(reference.syllables, n);
    for (const [k, c] of Object.entries(t[family].counts)) addCount(out, k, weight * c / t[family].total);
  }
  return out;
}
const families = ["phonemes", "vc", "cv", "interlude", "stress", "syllables", "phonemeCount"] as const;
const letterStats = (h: Histogram) => {
  const bySyl: Record<string, { mean: number; sd: number; n: number }> = {};
  const groups: Record<string, Array<[number, number]>> = {};
  for (const [k, n] of Object.entries(h.counts)) {
    const [s, l] = k.split(":").map(Number);
    (groups[s] ??= []).push([l, n]);
  }
  for (const [s, g] of Object.entries(groups)) {
    const n = g.reduce((a, [, c]) => a + c, 0);
    const mean = g.reduce((a, [l, c]) => a + l * c, 0) / n;
    const sd = Math.sqrt(g.reduce((a, [l, c]) => a + c * (l - mean) ** 2, 0) / n);
    bySyl[s] = { mean: round(mean, 3), sd: round(sd, 3), n };
  }
  return bySyl;
};

const results = {
  probe: "x5b-letter-filter-v2",
  seeds: SEEDS, wordsPerSeed: WORDS, parityChecked,
  fingerprints: Object.fromEntries(Object.entries(fingerprints).map(([a, h]) => [a, h.digest("hex")])),
  pairedWords: { total: SEEDS.length * WORDS, identicalOutput: identical, sameCVShape: sameShape },
  selection: { attempts: selection.attempts.counts, status: selection.status.counts, rejectionReasons: selection.reasons.counts, scheduledRelaxedAfter: selection.relaxed.counts },
  tv: Object.fromEntries(families.map(f => [f, {
    filteredVsUnfiltered: tv(tables.filtered[f], tables.unfiltered[f]),
    filteredVsReference: tv(tables.filtered[f], reference[f]),
    unfilteredVsReference: tv(tables.unfiltered[f], reference[f]),
    cells: { filtered: Object.keys(tables.filtered[f].counts).length, unfiltered: Object.keys(tables.unfiltered[f].counts).length, reference: Object.keys(reference[f].counts).length },
  }])),
  perSeed: Object.fromEntries(families.map(f => {
    const rows = SEEDS.map(seed => {
      const fr = tv(perSeed[seed].filtered[f], reference[f]), ur = tv(perSeed[seed].unfiltered[f], reference[f]);
      return { seed, filteredVsReference: fr, unfilteredVsReference: ur, filterCloser: fr < ur, filteredVsUnfiltered: tv(perSeed[seed].filtered[f], perSeed[seed].unfiltered[f]) };
    });
    return [f, { seeds: rows, filterCloserIn: rows.filter(r => r.filterCloser).length }];
  })),
  // Generated tables reweighted to the reference's syllable-count mix, removing the word plan's share of the gap.
  syllableMatched: Object.fromEntries((["phonemes", "vc", "cv", "interlude", "stress"] as const).map(f => [f, {
    filteredVsReference: tv(reweighted("filtered", f), reference[f]),
    unfilteredVsReference: tv(reweighted("unfiltered", f), reference[f]),
  }])),
  decomposition: Object.fromEntries((["vcShaped", "cvShaped", "interludeShaped"] as const).map(f => [f.replace("Shaped", ""), {
    filtered: decompose(tables.filtered[f], reference[f]),
    unfiltered: decompose(tables.unfiltered[f], reference[f]),
  }])),
  movers: Object.fromEntries(families.map(f => [f, movers(tables.filtered[f], tables.unfiltered[f], reference[f])])),
  syllableShare: Object.fromEntries((["filtered", "unfiltered"] as Arm[]).map(a => [a, tables[a].syllables.counts])),
  referenceSyllableShare: reference.syllables.counts,
  letters: { filtered: letterStats(letters.filtered), unfiltered: letterStats(letters.unfiltered) },
  medialLoneConsonant: { filtered: split.filtered.counts, unfiltered: split.unfiltered.counts },
};
writeFileSync(args.out, JSON.stringify(results, null, 1) + "\n");
