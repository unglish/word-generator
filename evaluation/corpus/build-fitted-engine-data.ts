/**
 * Build compact runtime tables for #555 E3 fitted engines from E2 counts
 * (and mapped roots for onset|previous-phone conditionals).
 *
 * Stress labels are collapsed: selection runs before assign_stress.
 *
 * Usage:
 *   node --import tsx evaluation/corpus/build-fitted-engine-data.ts \
 *     --counts evaluation/experiments/e2-vowel-neighbor-fit/counts-surface.json.gz \
 *     --mapped-roots /tmp/e3-fit/mapped-roots.jsonl \
 *     --out src/core/engines/data/e2-engine-tables-v1.json \
 *     --mirror data/fitted/e2-engine-tables-v1.json
 */
import { createReadStream } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { createInterface } from "node:readline";
import { gunzipSync } from "node:zlib";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { fitIdentity, naturalClass, type MappedRootRow } from "./fit-tables.js";
import { CMU_ROOT_SYLLABIFICATION_V1 } from "./syllabified-reference.js";
import { jsonDigest } from "./identity.js";

export const ENGINE_TABLES_VERSION = "e2-engine-tables-v1";

type Pos = "mono" | "init" | "medial" | "final";

interface WeightedOutcome {
  /** Space-separated phoneme sounds (empty string = empty cluster). */
  outcome: string;
  weight: number;
}

export interface FittedEngineTables {
  version: typeof ENGINE_TABLES_VERSION;
  source: {
    countsDigest: string;
    weighting: string;
    assumption: string;
  };
  /** Onset clusters by syllable position (stress-collapsed). */
  onsetByPos: Record<Pos, WeightedOutcome[]>;
  /** Nucleus marginals by position (derived from rimes). */
  nucleusByPos: Record<Pos, WeightedOutcome[]>;
  /** Coda clusters by position (derived from rimes). */
  codaByPos: Record<Pos, WeightedOutcome[]>;
  /** Joint nucleus+coda by position. */
  rimeByPos: Record<Pos, WeightedOutcome[]>;
  /**
   * Onset conditioned on the previous syllable's last phone (coda final or
   * nucleus when open). Keys: `${pos}|${prevPhone}`.
   */
  onsetByPrev: Record<string, WeightedOutcome[]>;
  /**
   * Nucleus conditioned on the last onset phone (for the onset-conditioned
   * joint-rime variant). Keys: `${pos}|${onsetLast|#}`.
   */
  nucleusByOnset: Record<string, WeightedOutcome[]>;
  /** Natural-class backoff rows for nucleus|onset: `${pos}|${class}`. */
  nucleusByOnsetClass: Record<string, WeightedOutcome[]>;
  /** Position marginal for nucleus (same as nucleusByPos, duplicated for clarity). */
  nucleusByPosMarginal: Record<Pos, WeightedOutcome[]>;
  /**
   * Stress-collapsed vowel→next-sound (E2 neighbor.vowelNext). Keys:
   * `${pos}|${vowel}` with pos in medial/final/mono.
   */
  vowelNextByVowel: Record<string, WeightedOutcome[]>;
  /** Natural-class backoff for vowel→next: `${pos}|${class}`. */
  vowelNextByVowelClass: Record<string, WeightedOutcome[]>;
}

function emptyPos(): Record<Pos, Map<string, number>> {
  return { mono: new Map(), init: new Map(), medial: new Map(), final: new Map() };
}

function add(map: Map<string, number>, key: string, n: number) {
  map.set(key, (map.get(key) ?? 0) + n);
}

function toWeighted(map: Map<string, number>): WeightedOutcome[] {
  return [...map.entries()]
    .filter(([, weight]) => weight > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([outcome, weight]) => ({ outcome, weight }));
}

function recordToWeighted(record: Record<string, Map<string, number>>): Record<string, WeightedOutcome[]> {
  return Object.fromEntries(
    Object.entries(record)
      .map(([key, map]) => [key, toWeighted(map)] as const)
      .filter(([, rows]) => rows.length > 0),
  );
}

function posToWeighted(maps: Record<Pos, Map<string, number>>): Record<Pos, WeightedOutcome[]> {
  return {
    mono: toWeighted(maps.mono),
    init: toWeighted(maps.init),
    medial: toWeighted(maps.medial),
    final: toWeighted(maps.final),
  };
}

/** Map E2 slot label (initial|medial|final) + syllable count into bake-off positions. */
function slotPos(slot: "initial" | "medial" | "final", syllableCount: number): Pos {
  if (syllableCount === 1) return "mono";
  if (slot === "initial") return "init";
  if (slot === "final") return "final";
  return "medial";
}

function parseSyllableKey(key: string): { slot: "initial" | "medial" | "final"; outcome: string } | null {
  const match = /^(initial|medial|final):\d+\|(.*)$/.exec(key);
  if (!match) return null;
  return { slot: match[1] as "initial" | "medial" | "final", outcome: match[2] };
}

interface RawCounts {
  assumption: string;
  weighting: string;
  syllables: {
    onset: { counts: Record<string, number> };
    rime: { counts: Record<string, number> };
  };
  neighbor: {
    vowelNext: { counts: Record<string, number> };
  };
}

function accumulateFromCounts(counts: RawCounts) {
  const onsetByPos = emptyPos();
  const rimeByPos = emptyPos();
  const nucleusByPos = emptyPos();
  const codaByPos = emptyPos();

  // Without per-root syllable counts in the histogram keys, map:
  // initial → init, medial → medial, final → final, and also fold initial+final
  // into mono by summing initial onsets with final rimes separately when drawing
  // monosyllables (handled at draw time). Here we store init/medial/final and
  // build mono as init∪final for onsets/rimes respectively.
  for (const [key, weight] of Object.entries(counts.syllables.onset.counts)) {
    const parsed = parseSyllableKey(key);
    if (!parsed) continue;
    const pos = parsed.slot === "initial" ? "init" : parsed.slot === "final" ? "final" : "medial";
    add(onsetByPos[pos], parsed.outcome, weight);
    if (parsed.slot === "initial") add(onsetByPos.mono, parsed.outcome, weight);
  }
  for (const [key, weight] of Object.entries(counts.syllables.rime.counts)) {
    const parsed = parseSyllableKey(key);
    if (!parsed) continue;
    const pos = parsed.slot === "initial" ? "init" : parsed.slot === "final" ? "final" : "medial";
    add(rimeByPos[pos], parsed.outcome, weight);
    if (parsed.slot === "final") add(rimeByPos.mono, parsed.outcome, weight);
    const parts = parsed.outcome.length === 0 ? [] : parsed.outcome.split(" ");
    if (parts.length === 0) continue;
    const nucleus = parts[0];
    const coda = parts.slice(1).join(" ");
    add(nucleusByPos[pos], nucleus, weight);
    add(codaByPos[pos], coda, weight);
    if (parsed.slot === "final") {
      add(nucleusByPos.mono, nucleus, weight);
      add(codaByPos.mono, coda, weight);
    }
  }
  return { onsetByPos, rimeByPos, nucleusByPos, codaByPos };
}

async function loadMappedRoots(path: string): Promise<MappedRootRow[]> {
  const rows: MappedRootRow[] = [];
  const stream = createReadStream(path, { encoding: "utf8" });
  const lines = createInterface({ input: stream, crlfDelay: Infinity });
  for await (const line of lines) {
    if (!line.trim()) continue;
    rows.push(JSON.parse(line) as MappedRootRow);
  }
  return rows;
}

function accumulateConditionals(roots: readonly MappedRootRow[]) {
  const onsetByPrev: Record<string, Map<string, number>> = {};
  const nucleusByOnset: Record<string, Map<string, number>> = {};
  const nucleusByOnsetClass: Record<string, Map<string, number>> = {};
  const policy = CMU_ROOT_SYLLABIFICATION_V1.policy;

  const bump = (bag: Record<string, Map<string, number>>, key: string, outcome: string, weight: number) => {
    const map = bag[key] ??= new Map();
    add(map, outcome, weight);
  };

  for (const root of roots) {
    const weight = root.surfaces.length;
    const analysis = root.splits?.[policy];
    if (!analysis || analysis.status === "unavailable") continue;
    const ids = root.phones.map(fitIdentity);
    const syllables = analysis.syllables;
    const n = syllables.length;
    for (let i = 0; i < n; i++) {
      const { onset, nucleus, coda } = syllables[i];
      const pos = slotPos(i === 0 ? "initial" : i === n - 1 ? "final" : "medial", n);
      const onsetIds = onset.map((idx) => ids[idx]);
      const nucleusIds = nucleus.map((idx) => ids[idx]);
      if (onsetIds.some((id) => id === null) || nucleusIds.some((id) => id === null)) continue;
      if (coda.some((idx) => ids[idx] === null)) continue;
      const onsetOutcome = onsetIds.join(" ");
      const nucleusOutcome = nucleusIds.join(" ");
      const onsetLast = onsetIds.length ? onsetIds[onsetIds.length - 1]! : "#";
      bump(nucleusByOnset, `${pos}|${onsetLast}`, nucleusOutcome, weight);
      bump(nucleusByOnsetClass, `${pos}|${naturalClass(onsetLast)}`, nucleusOutcome, weight);

      if (i === 0) continue;
      const prev = syllables[i - 1];
      const prevTailIndex = prev.coda.length
        ? prev.coda[prev.coda.length - 1]
        : prev.nucleus[prev.nucleus.length - 1];
      const prevId = ids[prevTailIndex];
      if (prevId === null) continue;
      bump(onsetByPrev, `${pos}|${prevId}`, onsetOutcome, weight);
    }
  }
  return { onsetByPrev, nucleusByOnset, nucleusByOnsetClass };
}

/**
 * Collapse E2 vowelNext keys `medial:stress|V next` into stress-free
 * `${pos}|V` → next, plus natural-class backoff rows.
 */
function accumulateVowelNext(counts: RawCounts) {
  const vowelNextByVowel: Record<string, Map<string, number>> = {};
  const vowelNextByVowelClass: Record<string, Map<string, number>> = {};
  const bump = (bag: Record<string, Map<string, number>>, key: string, outcome: string, weight: number) => {
    const map = bag[key] ??= new Map();
    add(map, outcome, weight);
  };

  for (const [key, weight] of Object.entries(counts.neighbor.vowelNext.counts)) {
    const match = /^(final|medial):\d+\|(\S+) (.+)$/.exec(key);
    if (!match) continue;
    const slot = match[1] as "final" | "medial";
    const vowel = match[2];
    const next = match[3];
    const pos: Pos = slot === "final" ? "final" : "medial";
    bump(vowelNextByVowel, `${pos}|${vowel}`, next, weight);
    bump(vowelNextByVowelClass, `${pos}|${naturalClass(vowel)}`, next, weight);
    if (slot === "final") {
      bump(vowelNextByVowel, `mono|${vowel}`, next, weight);
      bump(vowelNextByVowelClass, `mono|${naturalClass(vowel)}`, next, weight);
    }
  }
  return {
    vowelNextByVowel: recordToWeighted(vowelNextByVowel),
    vowelNextByVowelClass: recordToWeighted(vowelNextByVowelClass),
  };
}

async function main() {
  const { values } = parseArgs({
    options: {
      counts: { type: "string" },
      "mapped-roots": { type: "string" },
      out: { type: "string" },
      mirror: { type: "string" },
    },
  });
  if (!values.counts || !values["mapped-roots"] || !values.out) {
    throw new Error("--counts, --mapped-roots, and --out are required.");
  }
  const countsPath = resolve(values.counts);
  const raw = await readFile(countsPath);
  const jsonText = countsPath.endsWith(".gz")
    ? gunzipSync(raw).toString("utf8")
    : raw.toString("utf8");
  const counts = JSON.parse(jsonText) as RawCounts;
  const fromCounts = accumulateFromCounts(counts);
  const roots = await loadMappedRoots(resolve(values["mapped-roots"]));
  const conditionals = accumulateConditionals(roots);
  const vowelNext = accumulateVowelNext(counts);

  const tables: FittedEngineTables = {
    version: ENGINE_TABLES_VERSION,
    source: {
      countsDigest: jsonDigest(counts),
      weighting: counts.weighting,
      assumption: counts.assumption,
    },
    onsetByPos: posToWeighted(fromCounts.onsetByPos),
    nucleusByPos: posToWeighted(fromCounts.nucleusByPos),
    codaByPos: posToWeighted(fromCounts.codaByPos),
    rimeByPos: posToWeighted(fromCounts.rimeByPos),
    onsetByPrev: recordToWeighted(conditionals.onsetByPrev),
    nucleusByOnset: recordToWeighted(conditionals.nucleusByOnset),
    nucleusByOnsetClass: recordToWeighted(conditionals.nucleusByOnsetClass),
    nucleusByPosMarginal: posToWeighted(fromCounts.nucleusByPos),
    vowelNextByVowel: vowelNext.vowelNextByVowel,
    vowelNextByVowelClass: vowelNext.vowelNextByVowelClass,
  };

  const outPath = resolve(values.out);
  const payload = `${JSON.stringify(tables)}\n`;
  await writeFile(outPath, payload);
  const mirrorPath = values.mirror ? resolve(values.mirror) : undefined;
  if (mirrorPath && mirrorPath !== outPath) await writeFile(mirrorPath, payload);

  const sizes = {
    onsetByPos: Object.fromEntries(Object.entries(tables.onsetByPos).map(([k, v]) => [k, v.length])),
    rimeByPos: Object.fromEntries(Object.entries(tables.rimeByPos).map(([k, v]) => [k, v.length])),
    onsetByPrevKeys: Object.keys(tables.onsetByPrev).length,
    nucleusByOnsetKeys: Object.keys(tables.nucleusByOnset).length,
    vowelNextKeys: Object.keys(tables.vowelNextByVowel).length,
  };
  process.stdout.write(
    `${JSON.stringify({ out: outPath, mirror: mirrorPath ?? null, digest: jsonDigest(tables), sizes }, null, 2)}\n`,
  );
}

await main();
