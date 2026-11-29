/**
 * X5b measurement probe (#555). Evaluation only: reads the archived X5 mapped
 * rows and regenerates the five lexicon-bare development streams through the
 * public API. It never changes generator behaviour.
 *
 *   node --import tsx evaluation/experiments/x5b-syllable-convention/probe.ts \
 *     --rows mapped-roots.jsonl --reference reference.json --out results.json
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { englishConfig } from "../../../src/config/english.js";
import { createSeededRng, generateWord } from "../../../src/index.js";
import { addCount, histogram, type Histogram } from "../../corpus/joint.js";
import {
  configClusterLicense, inferSyllables, suppliedSyllables, type OnsetInventories, type Syllabification, type SyllableIndices,
} from "../../corpus/syllabified-reference.js";
import { countConstituents, createConstituentTables } from "../../corpus/syllabified-tables.js";
import { cmuLegacyEnglishAdapter, type MappedPhone } from "../../corpus/variety-adapter.js";

const { values: args } = parseArgs({ options: {
  rows: { type: "string" }, reference: { type: "string" }, out: { type: "string" },
  "words-per-seed": { type: "string", default: "10000" },
} });
if (!args.rows || !args.reference || !args.out) throw new Error("Use --rows --reference --out");

const protocol = JSON.parse(readFileSync(new URL("../../quality/protocol.json", import.meta.url), "utf8"));
const bare = protocol.profiles.find((p: { id: string }) => p.id === "lexicon-bare");
const SEEDS: number[] = bare.seeds.development; // development only; never validation
const TRIAL = SEEDS.slice(0, 3);
const WORDS = Number(args["words-per-seed"]);

// ---------------------------------------------------------------------------
// Inventories (identical for both populations)
// ---------------------------------------------------------------------------

interface Row { source: { line: number; label: string; spelling: string }; surfaces: unknown[]; phones: MappedPhone[] }
const rows: Row[] = readFileSync(args.rows, "utf8").trim().split("\n").map(line => {
  const { source, surfaces, phones } = JSON.parse(line);
  return { source, surfaces, phones };
});
const reference = JSON.parse(readFileSync(args.reference, "utf8"));
const inventories: OnsetInventories = {
  frozen: new Set(reference.onsets.frozen), audited: new Set(reference.onsets.audited),
  minimumThree: new Set(reference.onsets.minimumThree), configLicense: configClusterLicense(englishConfig),
};

const key = (phones: readonly MappedPhone[]) => phones.map(p => p.comparison).join(" ");

/** Final codas observed in at least three audited stems: the coda analogue of audited-min3. */
function codaInventory(): ReadonlySet<string> {
  const counts = new Map<string, number>();
  for (const { phones } of rows) {
    let i = phones.length;
    while (i > 0 && phones[i - 1].kind === "consonant") i--;
    const k = key(phones.slice(i));
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return new Set(["", ...[...counts].filter(([, n]) => n >= 3).map(([k]) => k)]);
}
const CODAS = codaInventory();
const ONSETS = inventories.minimumThree;

// ---------------------------------------------------------------------------
// Vowel classes and stress strength
// ---------------------------------------------------------------------------

/** Checked (short, lax) vowels: cannot end a stressed open syllable word-finally in GA. */
const CHECKED = new Set(["ɪ", "ɛ", "æ", "ʌ", "ʊ", "ɜ"]);
function vowelSound(phone: MappedPhone): string {
  if (phone.fit.status === "permitted") return phone.fit.sound;
  if (phone.fit.status === "ambiguous") return phone.raw.startsWith("ER") ? `ER${phone.raw.slice(2)}` : phone.raw;
  return phone.raw;
}
function vowelClass(phone: MappedPhone): "checked" | "schwa" | "rhotic" | "free" {
  const sound = vowelSound(phone);
  if (sound === "ə") return "schwa";
  if (sound.startsWith("ER") || sound === "ɚ") return "rhotic";
  return CHECKED.has(sound) ? "checked" : "free";
}
function strength(phone: MappedPhone): number {
  return phone.stress === 1 ? 3 : phone.stress === 2 ? 2 : 1;
}
const stressed = (phone: MappedPhone) => phone.stress === 1 || phone.stress === 2;

// ---------------------------------------------------------------------------
// Policies: each returns the chosen coda size per medial boundary, or null.
// ---------------------------------------------------------------------------

interface BoundaryView {
  left: MappedPhone;
  right: MappedPhone;
  cluster: MappedPhone[];
  m3: number;
}
type Rule = (b: BoundaryView) => number;

const legal = (b: BoundaryView, coda: number) =>
  CODAS.has(key(b.cluster.slice(0, coda))) && ONSETS.has(key(b.cluster.slice(coda)));

/** A1: a stressed checked vowel takes one consonant into its coda when both halves stay licensed. */
const closeStressedChecked: Rule = b =>
  b.m3 === 0 && b.cluster.length > 0 && stressed(b.left) && vowelClass(b.left) === "checked" && legal(b, 1) ? 1 : b.m3;
/** A2: the same for checked vowels at any stress. */
const closeChecked: Rule = b =>
  b.m3 === 0 && b.cluster.length > 0 && vowelClass(b.left) === "checked" && legal(b, 1) ? 1 : b.m3;
/** A3: Wells-style. Consonants join the more strongly stressed neighbour, within licensed codas and onsets. */
const wells: Rule = b => {
  if (strength(b.left) <= strength(b.right)) return b.m3;
  for (let coda = b.cluster.length; coda > b.m3; coda--) if (legal(b, coda)) return coda;
  return b.m3;
};
/** A4: Wells-style only after a checked vowel. */
const wellsChecked: Rule = b => vowelClass(b.left) === "checked" ? wells(b) : b.m3;
/** A5: any lone consonant after a stressed vowel goes to the coda (vowel quality ignored). */
const loneAfterStress: Rule = b =>
  b.m3 === 0 && b.cluster.length === 1 && stressed(b.left) && legal(b, 1) ? 1 : b.m3;
/** Max-coda bound: every medial cluster is pushed left as far as licensed. */
const maxCoda: Rule = b => {
  for (let coda = b.cluster.length; coda > b.m3; coda--) if (legal(b, coda)) return coda;
  return b.m3;
};

const RULES: Record<string, Rule> = {
  "m3 (X5 default)": b => b.m3,
  "A1 close stressed checked": closeStressedChecked,
  "A2 close checked (any stress)": closeChecked,
  "A3 Wells stress-attraction": wells,
  "A4 Wells after checked only": wellsChecked,
  "A5 lone C after stress -> coda": loneAfterStress,
  "bound: max coda": maxCoda,
};

function views(phones: readonly MappedPhone[]): { analysis: ReturnType<typeof inferSyllables>; boundaries: BoundaryView[] } {
  const analysis = inferSyllables(phones, "audited-min3", inventories);
  const boundaries = analysis.boundaries.map(b => ({
    left: phones[b.leftNucleus], right: phones[b.rightNucleus],
    cluster: b.cluster.map(i => phones[i]), m3: b.chosenCodaSize ?? -1,
  }));
  return { analysis, boundaries };
}

function syllablesFrom(phones: readonly MappedPhone[], codaSizes: readonly number[]): SyllableIndices[] {
  const nuclei = phones.flatMap((p, i) => p.kind === "vowel" ? [i] : []);
  const range = (a: number, b: number) => Array.from({ length: b - a }, (_, i) => a + i);
  let start = 0;
  return nuclei.map((v, i) => {
    const end = i < codaSizes.length ? v + 1 + codaSizes[i] : phones.length;
    const s = { onset: range(start, v), nucleus: [v], coda: range(v + 1, end) };
    start = end;
    return s;
  });
}

function apply(phones: readonly MappedPhone[], rule: Rule): Syllabification {
  const { analysis, boundaries } = views(phones);
  if (analysis.status !== "inferred") return analysis;
  return { status: "inferred", policy: "audited-min3", boundaries: analysis.boundaries,
    syllables: syllablesFrom(phones, boundaries.map(rule)) };
}

// ---------------------------------------------------------------------------
// Table comparison
// ---------------------------------------------------------------------------

type Tables = ReturnType<typeof createConstituentTables>;
function flatten(t: Tables, family: "onset" | "rime") {
  const out = new Map<string, number>();
  for (const status of ["permitted", "withheld"] as const) {
    for (const [ctx, h] of Object.entries(t[family][status])) {
      for (const [k, n] of Object.entries((h as Histogram).counts)) out.set(`${status}|${ctx}|${k}`, n);
    }
  }
  return out;
}
function diff(a: Tables, b: Tables) {
  const result: Record<string, unknown> = {};
  for (const family of ["onset", "rime"] as const) {
    const fa = flatten(a, family), fb = flatten(b, family);
    let total = 0, moved = 0, changed = 0, added = 0, removed = 0, medialTotal = 0;
    for (const k of new Set([...fa.keys(), ...fb.keys()])) {
      const x = fa.get(k) ?? 0, y = fb.get(k) ?? 0;
      total += x;
      if (k.includes("|medial:")) medialTotal += x;
      if (x !== y) { changed++; moved += Math.abs(x - y); }
      if (!x && y) added++;
      if (x && !y) removed++;
    }
    result[family] = { cellsA: [...fa.values()].filter(Boolean).length, cellsB: [...fb.values()].filter(Boolean).length,
      cellsChanged: changed, cellsAdded: added, cellsRemoved: removed, events: total, medialEvents: medialTotal,
      massMoved: moved / 2, massMovedShare: total ? moved / 2 / total : 0 };
  }
  return result;
}

// ---------------------------------------------------------------------------
// Rendering for worked examples
// ---------------------------------------------------------------------------

function ipaOf(p: MappedPhone) {
  if (p.fit.status === "permitted") return p.fit.sound;
  if (p.raw.startsWith("ER")) return p.raw === "ER0" ? "ɚ" : "ɝ";
  return p.raw;
}
/** Option C units: each vowel with its following phone, and each medial interlude, independent of any split. */
function anchoredUnits(phones: readonly MappedPhone[]) {
  const nuclei = phones.flatMap((p, i) => p.kind === "vowel" ? [i] : []);
  return nuclei.slice(0, -1).map((v, n) => {
    const r = nuclei[n + 1];
    return `${ipaOf(phones[v])}[${phones.slice(v + 1, r).map(ipaOf).join("")}]${ipaOf(phones[r])}`;
  }).join(", ") || "(none)";
}
function render(phones: readonly MappedPhone[], syllables: readonly SyllableIndices[] | null) {
  if (!syllables) return "(unavailable)";
  return "/" + syllables.map(s => {
    const v = phones[s.nucleus[0]];
    const mark = v.stress === 1 ? "ˈ" : v.stress === 2 ? "ˌ" : "";
    return mark + [...s.onset, ...s.nucleus, ...s.coda].map(i => ipaOf(phones[i])).join("");
  }).join(".") + "/";
}

// ---------------------------------------------------------------------------
// Reference side
// ---------------------------------------------------------------------------

const refTables: Record<string, { distinct: Tables; surface: Tables }> = {};
const refBoundaryMoves: Record<string, Histogram> = {};
const CURATED = ["happy", "city", "lemon", "very", "body", "money", "river", "seven", "habit", "rabbit", "metal",
  "visit", "panic", "camel", "atlas", "hamlet", "pony", "tiger", "baker", "sofa", "water", "butter", "pepper",
  "lily", "travel", "chapter", "pilgrim", "mister", "whisper", "enemy", "general", "melody", "ever", "other", "person"];
const curated = new Map<string, Record<string, string>>();
const refClusterLengths = histogram();
for (const name of Object.keys(RULES)) {
  refTables[name] = { distinct: createConstituentTables(), surface: createConstituentTables() };
  refBoundaryMoves[name] = histogram();
}
for (const row of rows) {
  const m3 = views(row.phones);
  for (const b of m3.boundaries) addCount(refClusterLengths, `len${Math.min(b.cluster.length, 3)}`, row.surfaces.length);
  if (CURATED.includes(row.source.spelling)) {
    const entry = curated.get(row.source.spelling) ?? {};
    entry["C interludes"] = anchoredUnits(row.phones);
    curated.set(row.source.spelling, entry);
  }
  for (const [name, rule] of Object.entries(RULES)) {
    const analysis = apply(row.phones, rule);
    countConstituents(refTables[name].distinct, row.phones, analysis, 1);
    countConstituents(refTables[name].surface, row.phones, analysis, row.surfaces.length);
    if (analysis.status === "inferred") {
      m3.boundaries.forEach((b, i) => {
        const chosen = rule(b);
        addCount(refBoundaryMoves[name], chosen === b.m3 ? "same-as-m3" : `moved:${b.m3}>${chosen}|len${b.cluster.length}`, row.surfaces.length);
      });
    }
    if (CURATED.includes(row.source.spelling)) {
      const entry = curated.get(row.source.spelling) ?? {};
      entry[name] = render(row.phones, analysis.status === "inferred" ? analysis.syllables : null);
      curated.set(row.source.spelling, entry);
    }
  }
}
const refComparison = Object.fromEntries(Object.keys(RULES).map(name => [name, {
  distinct: diff(refTables["m3 (X5 default)"].distinct, refTables[name].distinct),
  surface: diff(refTables["m3 (X5 default)"].surface, refTables[name].surface),
  boundaryMoves: refBoundaryMoves[name],
}]));

// Reference ER/AH census
const vowelCensus = histogram();
const erRows = { distinct: 0, surface: 0 }, ahRows = { distinct: 0, surface: 0 };
for (const row of rows) {
  for (const p of row.phones) if (p.kind === "vowel") addCount(vowelCensus, p.raw, row.surfaces.length);
  if (row.phones.some(p => p.raw.startsWith("ER"))) { erRows.distinct++; erRows.surface += row.surfaces.length; }
  if (row.phones.some(p => p.raw.startsWith("AH"))) { ahRows.distinct++; ahRows.surface += row.surfaces.length; }
}
function withheldSummary(t: Tables) {
  const out: Record<string, { cells: number; events: number }> = {};
  for (const family of ["onset", "rime"] as const) {
    let cells = 0, events = 0, permittedEvents = 0;
    for (const h of Object.values(t[family].withheld)) { cells += Object.keys((h as Histogram).counts).length; events += (h as Histogram).total; }
    for (const h of Object.values(t[family].permitted)) permittedEvents += (h as Histogram).total;
    out[family] = { cells, events, ...{ permittedEvents } } as never;
  }
  return out;
}

/** ER options: re-key withheld cells by an explicit ER mapping and count cells/mass that become fitted. */
function erOption(t: Tables, map: (raw: string) => string | null) {
  const out: Record<string, unknown> = {};
  for (const family of ["onset", "rime"] as const) {
    const fitted = new Map<string, number>();
    let stillWithheld = 0, events = 0;
    for (const [ctx, h] of Object.entries(t[family].withheld)) {
      for (const [k, n] of Object.entries((h as Histogram).counts)) {
        const tokens = k.split(" ");
        // Onset cells are withheld because of their nucleus' stress requirement only when the nucleus is ER; the key holds consonants only.
        const mapped = tokens.map(tok => tok.startsWith("ER") ? map(tok) : tok);
        events += n;
        if (mapped.some(m => m === null)) { stillWithheld += n; continue; }
        const cell = `${ctx}|${mapped.join(" ")}`;
        fitted.set(cell, (fitted.get(cell) ?? 0) + n);
      }
    }
    const byContext: Record<string, { cells: number; events: number }> = {};
    for (const [ctx, h] of Object.entries(t[family].withheld)) {
      byContext[ctx] = { cells: Object.keys((h as Histogram).counts).length, events: (h as Histogram).total };
    }
    out[family] = { withheldEvents: events, fittedEvents: events - stillWithheld, fittedCells: fitted.size, stillWithheld, byContext };
  }
  return out;
}

// ---------------------------------------------------------------------------
// Generated side
// ---------------------------------------------------------------------------

interface GenBoundary {
  seed: number; draw: number; spelling: string;
  supplied: number; cluster: string; clusterLength: number;
  left: string; leftClass: string; leftStress: string; rightStress: string;
  plan: string | null; repairs: string[]; codaDoubled: boolean | null;
  choices: Record<string, number>;
  configLegalM3: boolean | null;
}
const genBoundaries: GenBoundary[] = [];
const genTables: Record<string, Tables> = { supplied: createConstituentTables() };
for (const name of Object.keys(RULES)) genTables[name] = createConstituentTables();
const nucleusUsage = histogram();
const nucleusByCoda = histogram();
const erSpelling = histogram();
const fingerprint = createHash("sha256");
const genExamples: Array<{ seed: number; draw: number; spelling: string; phones: MappedPhone[]; supplied: SyllableIndices[]; rules: Record<string, SyllableIndices[] | null> }> = [];

const a1Losses: typeof genExamples = [];
const stressLabel = (p: MappedPhone) => String(p.stress);
const license = inventories.configLicense;

for (const seed of SEEDS) {
  const rand = createSeededRng(seed);
  for (let draw = 0; draw < WORDS; draw++) {
    const word = generateWord({ mode: "lexicon", morphology: false, rand, trace: true });
    if (!word.lexical || !word.trace) throw new Error("Missing lexical root or trace.");
    const root = { syllables: word.lexical.root };
    const phones = cmuLegacyEnglishAdapter.mapGenerated(root);
    const supplied = suppliedSyllables(root);
    fingerprint.update(`${seed}|${draw}|${word.written.clean}|${phones.map(p => p.raw).join(" ")}\n`);
    const repairs = [...new Set(word.trace.repairs.map(r => r.rule))].sort();
    word.lexical.root.forEach((s, si) => {
      const n = s.nucleus[0];
      if (!n) return;
      const st = s.stress === "ˈ" ? "primary" : s.stress === "ˌ" ? "secondary" : "unstressed";
      const pos = word.lexical!.root.length === 1 ? "mono" : si === 0 ? "initial" : si === word.lexical!.root.length - 1 ? "final" : "medial";
      addCount(nucleusUsage, `${n.sound}|${st}|${pos}`);
      addCount(nucleusByCoda, `${n.sound}|${st}|coda:${s.coda.length ? "closed" : "open"}`);
    });
    for (const g of word.trace.graphemeSelections) {
      if (g.phoneme === "ɜ" || g.phoneme === "ɚ") addCount(erSpelling, `${g.phoneme}|${g.selected}`);
    }

    const simple = supplied.syllables.every(s => s.nucleus.length === 1);
    countConstituents(genTables.supplied, phones, supplied, 1);
    const m3 = views(phones);
    const ruleAnalyses: Record<string, Syllabification> = {};
    for (const [name, rule] of Object.entries(RULES)) {
      ruleAnalyses[name] = apply(phones, rule);
      countConstituents(genTables[name], phones, ruleAnalyses[name], 1);
    }
    const plans = word.trace.syllablePlans;
    let differs = false;
    for (let i = 1; i < supplied.syllables.length; i++) {
      const left = supplied.syllables[i - 1], right = supplied.syllables[i];
      const leftN = left.nucleus.at(-1)!, rightN = right.nucleus[0];
      const b = m3.boundaries.find(v => v.left === phones[leftN] && v.right === phones[rightN]);
      const clusterIdx = [...left.coda, ...right.onset];
      const cluster = clusterIdx.map(j => phones[j]);
      const choices: Record<string, number> = {};
      if (b && b.m3 >= 0 && simple) for (const [name, rule] of Object.entries(RULES)) choices[name] = rule(b);
      // Did the writer double or digraph the last coda consonant's spelling?
      let codaDoubled: boolean | null = null;
      if (left.coda.length) {
        const codaPhoneIndex = left.coda.at(-1)!;
        const g = word.trace.graphemeSelections.find(sel => sel.index === codaPhoneIndex);
        codaDoubled = g ? g.doubled || ["ck", "dge", "tch"].includes(g.selected) : null;
      }
      let configLegalM3: boolean | null = null;
      if (b && b.m3 >= 0 && b.m3 !== left.coda.length) {
        configLegalM3 = license({ leftNucleus: phones[leftN], coda: cluster.slice(0, b.m3), onset: cluster.slice(b.m3),
          rightNucleus: phones[rightN], syllableCount: supplied.syllables.length });
      }
      const plan = plans ? `${plans[i - 1].codaLength}+${plans[i].onsetLength}` : null;
      genBoundaries.push({ seed, draw, spelling: word.written.clean, supplied: left.coda.length,
        cluster: key(cluster), clusterLength: cluster.length,
        left: vowelSound(phones[leftN]), leftClass: vowelClass(phones[leftN]),
        leftStress: stressLabel(phones[leftN]), rightStress: stressLabel(phones[rightN]),
        plan, repairs, codaDoubled, choices, configLegalM3 });
      if (b && b.m3 !== left.coda.length) differs = true;
    }
    const a1 = ruleAnalyses["A1 close stressed checked"];
    if (!differs && a1.status === "inferred" && simple && JSON.stringify(a1.syllables) !== JSON.stringify(supplied.syllables) && a1Losses.length < 15) {
      a1Losses.push({ seed, draw, spelling: word.written.clean, phones, supplied: supplied.syllables,
        rules: Object.fromEntries(Object.entries(ruleAnalyses).map(([n, a]) => [n, a.status === "inferred" ? a.syllables : null])) });
    }
    if (differs && genExamples.length < 400) {
      genExamples.push({ seed, draw, spelling: word.written.clean, phones, supplied: supplied.syllables,
        rules: Object.fromEntries(Object.entries(ruleAnalyses).map(([n, a]) => [n, a.status === "inferred" ? a.syllables : null])) });
    }
  }
}

// Agreement by rule
function agreement(filter: (b: GenBoundary) => boolean) {
  const out: Record<string, { match: number; total: number; rate: number }> = {};
  const subset = genBoundaries.filter(filter);
  for (const name of Object.keys(RULES)) {
    const match = subset.filter(b => b.choices[name] === b.supplied).length;
    out[name] = { match, total: subset.length, rate: subset.length ? match / subset.length : 0 };
  }
  return out;
}

function wordsAffected() {
  const out: Record<string, number> = {};
  for (const name of Object.keys(RULES)) {
    const words = new Set<string>();
    for (const b of genBoundaries) if (b.choices[name] !== undefined && b.choices[name] !== b.supplied) words.add(`${b.seed}:${b.draw}`);
    out[name] = words.size;
  }
  return out;
}

// Oracle: majority supplied split per feature key, fitted on trial seeds, tested on confirmation seeds.
type Features = (b: GenBoundary) => string;
const FEATURES: Record<string, Features> = {
  "F1 length+vowelClass+stress": b => `${b.clusterLength}|${b.leftClass}|${b.leftStress}>${b.rightStress}`,
  "F2 cluster+vowel+stress": b => `${b.cluster}|${b.left}|${b.leftStress}>${b.rightStress}`,
};
function oracle(features: Features) {
  const fit = (bs: GenBoundary[]) => {
    const votes = new Map<string, Map<number, number>>();
    for (const b of bs) {
      const k = features(b);
      const v = votes.get(k) ?? new Map();
      v.set(b.supplied, (v.get(b.supplied) ?? 0) + 1);
      votes.set(k, v);
    }
    return new Map([...votes].map(([k, v]) => [k, [...v].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0]]));
  };
  const predict = (model: Map<string, number>, b: GenBoundary) => model.get(features(b)) ?? b.choices["m3 (X5 default)"];
  const evaluable = genBoundaries.filter(b => b.choices["m3 (X5 default)"] !== undefined);
  const train = evaluable.filter(b => TRIAL.includes(b.seed));
  const test = evaluable.filter(b => !TRIAL.includes(b.seed));
  const heldOut = fit(train);
  const inSample = fit(evaluable);
  return {
    keys: heldOut.size,
    heldOut: { match: test.filter(b => predict(heldOut, b) === b.supplied).length, total: test.length },
    inSampleCeiling: { match: evaluable.filter(b => predict(inSample, b) === b.supplied).length, total: evaluable.length },
  };
}

// Conditional split tables: lone medial consonant, by left vowel class and stress
const lone = histogram();
for (const b of genBoundaries) {
  if (b.clusterLength !== 1) continue;
  addCount(lone, `${b.leftClass}|${b.leftStress}>${b.rightStress}|supplied:${b.supplied}`);
}
const splitByPlan = histogram();
for (const b of genBoundaries) addCount(splitByPlan, `supplied:${b.supplied}+${b.clusterLength - b.supplied}|plan:${b.plan}`);
const missesM3 = histogram();
for (const b of genBoundaries) {
  const m3 = b.choices["m3 (X5 default)"];
  if (m3 === undefined || m3 === b.supplied) continue;
  addCount(missesM3, `len${b.clusterLength}|supplied:${b.supplied}|m3:${m3}|${b.leftClass}|stress:${b.leftStress}>${b.rightStress}`);
}
const m3MissLegality = histogram();
const codaDoubling = histogram();
for (const b of genBoundaries) {
  const m3 = b.choices["m3 (X5 default)"];
  if (m3 !== undefined && m3 !== b.supplied) addCount(m3MissLegality, `supplied:${b.supplied}>m3:${m3}|config-legal:${b.configLegalM3}`);
  if (b.clusterLength === 1 && b.supplied === 1) addCount(codaDoubling, `${b.leftClass}|stress:${b.leftStress}|doubledOrDigraph:${b.codaDoubled}`);
}

// Generated tables: supplied vs each rule (the unit mismatch E2 would fit against)
const genComparison = Object.fromEntries(Object.keys(RULES).map(name => [name, diff(genTables.supplied, genTables[name])]));

// Option C: vowel-anchored, split-free tables. Computed from phones only; identical under every rule by construction.
function vowelAnchored(phones: readonly MappedPhone[], t: { vc: Histogram; cv: Histogram; interlude: Histogram }, w: number) {
  const nuclei = phones.flatMap((p, i) => p.kind === "vowel" ? [i] : []);
  for (const [n, v] of nuclei.entries()) {
    const st = String(phones[v].stress);
    const next = phones[v + 1], prev = phones[v - 1];
    const final = n === nuclei.length - 1, initial = n === 0;
    addCount(t.vc, `${final ? "final" : "medial"}:${st}|${vowelSound(phones[v])} ${next ? next.comparison : "#"}`, w);
    addCount(t.cv, `${initial ? "initial" : "medial"}:${st}|${prev ? prev.comparison : "#"} ${vowelSound(phones[v])}`, w);
    if (!final) {
      const r = nuclei[n + 1];
      addCount(t.interlude, `${st}>${String(phones[r].stress)}|${vowelSound(phones[v])} [${key(phones.slice(v + 1, r))}]`, w);
    }
  }
}
const refAnchored = { vc: histogram(), cv: histogram(), interlude: histogram() };
for (const row of rows) vowelAnchored(row.phones, refAnchored, row.surfaces.length);
const anchoredCells = Object.fromEntries(Object.entries(refAnchored).map(([k, h]) => [k, { cells: Object.keys(h.counts).length, events: h.total }]));

// Q2: generator usage
const usage = (h: Histogram, sound: string) => Object.fromEntries(Object.entries(h.counts).filter(([k]) => k.startsWith(`${sound}|`)).sort());

const results = {
  probe: "x5b-syllable-convention-v1",
  seeds: SEEDS, trialSeeds: TRIAL, wordsPerSeed: WORDS, generatedFingerprint: fingerprint.digest("hex"),
  inventories: { onsets: ONSETS.size, codas: CODAS.size, codaList: [...CODAS].sort() },
  agreement: {
    all: agreement(() => true),
    lone: agreement(b => b.clusterLength === 1),
    cluster2plus: agreement(b => b.clusterLength >= 2),
    confirmation: agreement(b => !TRIAL.includes(b.seed)),
  },
  wordsWithAnyMismatch: wordsAffected(),
  oracle: Object.fromEntries(Object.entries(FEATURES).map(([n, f]) => [n, oracle(f)])),
  generatorSplits: { lone: lone.counts, splitByPlan: splitByPlan.counts, missesM3: missesM3.counts,
    m3MissLegality: m3MissLegality.counts, codaDoubling: codaDoubling.counts },
  referenceTables: refComparison,
  generatedTables: genComparison,
  optionC: { anchoredCells, refClusterLengths: refClusterLengths.counts },
  er: {
    vowelCensus: vowelCensus.counts, erRows, ahRows,
    withheld: { distinct: withheldSummary(refTables["m3 (X5 default)"].distinct), surface: withheldSummary(refTables["m3 (X5 default)"].surface) },
    options: {
      "ER* -> ɚ": erOption(refTables["m3 (X5 default)"].surface, () => "ɚ"),
      "ER1/2 -> ɜ, ER0 -> ɚ": erOption(refTables["m3 (X5 default)"].surface, t => t === "ER0" ? "ɚ" : "ɜ"),
      "withhold (status quo)": erOption(refTables["m3 (X5 default)"].surface, () => null),
    },
    optionsDistinct: {
      "ER* -> ɚ": erOption(refTables["m3 (X5 default)"].distinct, () => "ɚ"),
      "ER1/2 -> ɜ, ER0 -> ɚ": erOption(refTables["m3 (X5 default)"].distinct, t => t === "ER0" ? "ɚ" : "ɜ"),
    },
    generatorUsage: { "ɜ": usage(nucleusUsage, "ɜ"), "ɚ": usage(nucleusUsage, "ɚ"), "ə": usage(nucleusUsage, "ə"), "ʌ": usage(nucleusUsage, "ʌ") },
    generatorByCoda: { "ɜ": usage(nucleusByCoda, "ɜ"), "ɚ": usage(nucleusByCoda, "ɚ") },
    spelling: erSpelling.counts,
  },
};
writeFileSync(args.out, JSON.stringify(results, null, 1) + "\n");

// Worked examples (deterministic: curated dictionary words, then first generated disagreements per rule)
const lines: string[] = ["# X5b worked examples", "", "## Dictionary roots (CMU, curated list)", ""];
const names = Object.keys(RULES);
const refNames = [...names, "C interludes"];
lines.push(`| word | ${refNames.join(" | ")} |`, `| --- | ${refNames.map(() => "---").join(" | ")} |`);
for (const w of CURATED) {
  const e = curated.get(w);
  if (e) lines.push(`| ${w} | ${refNames.map(n => e[n]).join(" | ")} |`);
}
lines.push("", "## Generated roots where m3 disagrees with the supplied split (first 40 in seed/draw order)", "");
lines.push("Bold marks a rule that reproduces the supplied split.", "");
lines.push(`| seed:draw | spelling | supplied | ${names.join(" | ")} | C interludes |`, `| --- | --- | --- | ${names.map(() => "---").join(" | ")} | --- |`);
const exampleRows = (list: typeof genExamples) => list.map(ex => `| ${ex.seed}:${ex.draw} | ${ex.spelling} | ${render(ex.phones, ex.supplied)} | ${names.map(n => {
  const r = render(ex.phones, ex.rules[n]);
  return JSON.stringify(ex.rules[n]) === JSON.stringify(ex.supplied) ? `**${r}**` : r;
}).join(" | ")} | ${anchoredUnits(ex.phones)} |`);
for (const line of exampleRows(genExamples.slice(0, 40))) lines.push(line);
lines.push("", "## Generated roots where m3 reproduces the supplied split and A1 does not (first 15)", "");
lines.push(`| seed:draw | spelling | supplied | ${names.join(" | ")} | C interludes |`, `| --- | --- | --- | ${names.map(() => "---").join(" | ")} | --- |`);
for (const line of exampleRows(a1Losses)) lines.push(line);
for (const ex of [] as typeof genExamples) {
  lines.push(`| ${ex.seed}:${ex.draw} | ${ex.spelling} | ${render(ex.phones, ex.supplied)} | ${names.map(n => {
    const s = ex.rules[n];
    const r = render(ex.phones, s);
    return JSON.stringify(s) === JSON.stringify(ex.supplied) ? `**${r}**` : r;
  }).join(" | ")} | ${anchoredUnits(ex.phones)} |`);
}
writeFileSync(args.out.replace(/\.json$/, "-examples.md"), lines.join("\n") + "\n");
