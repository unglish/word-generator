/**
 * Build compact runtime tables for #555 E3 / #640 ST4 fitted engines from the
 * X5 mapped-roots reference.
 *
 * Keeps stress labels (`P`, `S`, `U`) on rimes and onset→nucleus tables, gives
 * primary-stressed monosyllables their own `mono` / `mono:P` tables, splits the
 * root-final rimes by root length, counts whole endings
 * of long roots, vowel pairs and the vowels after each onset, and drops unused
 * bake-off marginals.
 *
 * Usage:
 *   npm run fit:engine-tables -- --mapped-roots /tmp/e3-fit/mapped-roots.jsonl
 */
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { gunzipSync } from "node:zlib";
import { rootLengthClass, type RootLengthClass } from "../../src/core/engines/fitted-data.js";
import { ENDING_ROOT_SYLLABLES, endingKey } from "../../src/core/engines/root-endings.js";
import { fitIdentity, naturalClass, type MappedRootRow } from "./fit-tables.js";
import { jsonDigest } from "./identity.js";
import { CMU_ROOT_SYLLABIFICATION_V1 } from "./syllabified-reference.js";

export const ENGINE_TABLES_VERSION = "e2-engine-tables-v2";

const DEFAULT_OUT = "src/config/data/american/e2-engine-tables-v2.json";
const DEFAULT_MIRROR = "data/fitted/e2-engine-tables-v2.json";

export type Pos = "mono" | "init" | "medial" | "final";
export type Weighting = "distinct" | "surface";
export type StressLetter = "P" | "S" | "U";

export interface WeightedOutcome {
  /** Space-separated phoneme sounds (empty string = empty cluster). */
  outcome: string;
  weight: number;
}

export interface FittedEngineTables {
  version: typeof ENGINE_TABLES_VERSION;
  source: {
    mappedRootsDigest: string;
    policy: string;
    weighting: Weighting;
    roots: number;
    monoExcludedUnstressed: number;
  };
  /** Onset clusters by syllable position (`mono`, `init`, `medial`, `final`). */
  onsetByPos: Record<Pos, WeightedOutcome[]>;
  /** Coda clusters by position (used by `sound-first` edge planning). */
  codaByPos: Record<Pos, WeightedOutcome[]>;
  /** Joint nucleus+coda by position (stress-collapsed fallback & `sound-first`). */
  rimeByPos: Record<Pos, WeightedOutcome[]>;
  /** Joint nucleus+coda by position and stress: `${pos}:${stress}` (`mono:P`, `{init,medial,final}:{P,S,U}`). */
  rimeByPosStress: Record<string, WeightedOutcome[]>;
  /** The `final:${stress}` counts split by root length, then stress. They add up to `rimeByPosStress`. */
  finalRimesByLength: Record<RootLengthClass, Record<StressLetter, Record<string, number>>>;
  /**
   * Whole endings of roots with three or more syllables, by `endingKey`. An
   * ending is `vowel/coda/onset/vowel/coda` from the last vowel but one.
   */
  rootEndings: Record<string, Record<string, number>>;
  /** Two vowels in a row, by first vowel, then second. */
  vowelPairs: Record<string, Record<string, number>>;
  /** Each onset's syllables by vowel and by `${pos}:${stress}`, with spaces inside onsets. */
  onsetVowels: Record<string, Record<"vowels" | "places", Record<string, number>>>;
  /**
   * Onset conditioned on the previous syllable's last phone (coda final or
   * nucleus when open). Keys: `${pos}|${prevPhone}`.
   */
  onsetByPrev: Record<string, WeightedOutcome[]>;
  /**
   * Stress-collapsed nucleus conditioned on the last onset phone. Keys:
   * `${pos}|${onsetLast|#}`. Used by `sound-first` and X4 diagnostics.
   */
  nucleusByOnset: Record<string, WeightedOutcome[]>;
  /** Natural-class backoff rows for stress-collapsed nucleus|onset: `${pos}|${class}`. */
  nucleusByOnsetClass: Record<string, WeightedOutcome[]>;
  /**
   * Stress-keyed nucleus conditioned on the last onset phone. Keys:
   * `${pos}:${stress}|${onsetLast|#}`.
   */
  nucleusByOnsetStress: Record<string, WeightedOutcome[]>;
  /** Natural-class backoff rows for stress-keyed nucleus|onset: `${pos}:${stress}|${class}`. */
  nucleusByOnsetClassStress: Record<string, WeightedOutcome[]>;
}

const compareCodeUnits = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

function emptyPos(): Record<Pos, Map<string, number>> {
  return { mono: new Map(), init: new Map(), medial: new Map(), final: new Map() };
}

function add(map: Map<string, number>, key: string, n: number): void {
  map.set(key, (map.get(key) ?? 0) + n);
}

function bump(bag: Record<string, Map<string, number>>, key: string, outcome: string, weight: number): void {
  const map = bag[key] ??= new Map();
  add(map, outcome, weight);
}

function toWeighted(map: Map<string, number>): WeightedOutcome[] {
  return [...map.entries()]
    .filter(([, weight]) => weight > 0)
    .sort((a, b) => b[1] - a[1] || compareCodeUnits(a[0], b[0]))
    .map(([outcome, weight]) => ({ outcome, weight }));
}

function recordToWeighted(record: Record<string, Map<string, number>>): Record<string, WeightedOutcome[]> {
  return Object.fromEntries(
    Object.entries(record)
      .sort(([a], [b]) => compareCodeUnits(a, b))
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

const toCounts = (rows: readonly WeightedOutcome[]): Record<string, number> =>
  Object.fromEntries(rows.map(({ outcome, weight }) => [outcome, weight]));

const recordToCounts = (record: Record<string, Map<string, number>>): Record<string, Record<string, number>> =>
  Object.fromEntries(Object.entries(recordToWeighted(record)).map(([key, rows]) => [key, toCounts(rows)]));

function finalRimesToRecord(
  counted: Record<string, Map<string, number>>,
): FittedEngineTables["finalRimesByLength"] {
  const byStress = (length: RootLengthClass) => {
    const rimes = (stress: StressLetter) => toCounts(toWeighted(counted[`${length}:${stress}`] ?? new Map()));
    return { P: rimes("P"), S: rimes("S"), U: rimes("U") };
  };
  return { "2": byStress("2"), "3": byStress("3"), "4+": byStress("4+") };
}

/** Map syllable index and count to position bucket. */
function slotPos(index: number, syllableCount: number): Pos {
  if (syllableCount === 1) return "mono";
  if (index === 0) return "init";
  if (index === syllableCount - 1) return "final";
  return "medial";
}

async function loadMappedRoots(path: string): Promise<{ roots: MappedRootRow[]; digest: string }> {
  const raw = await readFile(path);
  const text = path.endsWith(".gz") ? gunzipSync(raw).toString("utf8") : raw.toString("utf8");
  const digest = createHash("sha256").update(text).digest("hex");
  const roots: MappedRootRow[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    roots.push(JSON.parse(line) as MappedRootRow);
  }
  return { roots, digest };
}

const stressLetter = (stress: unknown): StressLetter | undefined =>
  typeof stress !== "number" ? undefined : stress === 1 ? "P" : stress === 2 ? "S" : "U";

type SplitSyllable = Readonly<Record<"onset" | "nucleus" | "coda", readonly number[]>>;

/** A long root's ending and its key, unless the ending has a sound the fit withholds. */
function endingOf(root: MappedRootRow, syllables: readonly SplitSyllable[], ids: readonly (string | null)[]) {
  const [before, last] = syllables.slice(-2);
  const clusters = [before.nucleus, before.coda, last.onset, last.nucleus, last.coda];
  const stress = [before, last].map(({ nucleus }) => stressLetter(root.phones[nucleus[0]]?.stress));
  if (stress.includes(undefined) || clusters.flat().some(index => ids[index] === null)) return undefined;
  return {
    key: endingKey(rootLengthClass(syllables.length)!, stress.join(""),
      before.coda.length, last.onset.length, last.coda.length),
    outcome: clusters.map(cluster => cluster.map(index => ids[index]).join(" ")).join("/"),
  };
}

function accumulateTables(roots: readonly MappedRootRow[], weighting: Weighting) {
  const onsetByPos = emptyPos();
  const codaByPos = emptyPos();
  const rimeByPos = emptyPos();
  const rimeByPosStress: Record<string, Map<string, number>> = {};
  const finalRimesByLength: Record<string, Map<string, number>> = {};
  const rootEndings: Record<string, Map<string, number>> = {};
  const vowelPairs: Record<string, Map<string, number>> = {};
  const vowelsByOnset: Record<string, Map<string, number>> = {};
  const placesByOnset: Record<string, Map<string, number>> = {};
  const onsetByPrev: Record<string, Map<string, number>> = {};
  const nucleusByOnset: Record<string, Map<string, number>> = {};
  const nucleusByOnsetClass: Record<string, Map<string, number>> = {};
  const nucleusByOnsetStress: Record<string, Map<string, number>> = {};
  const nucleusByOnsetClassStress: Record<string, Map<string, number>> = {};
  const policy = CMU_ROOT_SYLLABIFICATION_V1.policy;

  let usableRoots = 0;
  let monoExcludedUnstressed = 0;

  for (const root of roots) {
    const weight = weighting === "surface" ? root.surfaces.length : 1;
    const analysis = root.splits?.[policy];
    if (!analysis || analysis.status === "unavailable") continue;
    usableRoots++;
    const ids = root.phones.map(fitIdentity);
    const syllables = analysis.syllables;
    const n = syllables.length;
    const ending = n >= ENDING_ROOT_SYLLABLES ? endingOf(root, syllables, ids) : undefined;
    if (ending) bump(rootEndings, ending.key, ending.outcome, weight);
    for (let i = 0; i < n; i++) {
      const { onset, nucleus, coda } = syllables[i];
      const pos = slotPos(i, n);
      const onsetIds = onset.map((idx) => ids[idx]);
      const nucleusIds = nucleus.map((idx) => ids[idx]);
      const codaIds = coda.map((idx) => ids[idx]);
      if (
        nucleus.length === 0 ||
        onsetIds.some((id) => id === null) ||
        nucleusIds.some((id) => id === null) ||
        codaIds.some((id) => id === null)
      ) {
        continue;
      }
      const stress = stressLetter(root.phones[nucleus[0]]?.stress);
      if (!stress) continue;
      // Exclude unstressed function monosyllables (`a`, etc.) from `mono` / `mono:P`
      // so primary-stressed monosyllables never draw `/ə/`.
      if (pos === "mono" && stress !== "P") {
        monoExcludedUnstressed++;
        continue;
      }

      const onsetOutcome = (onsetIds as string[]).join(" ");
      const nucleusOutcome = (nucleusIds as string[]).join(" ");
      const codaOutcome = (codaIds as string[]).join(" ");
      const rimeOutcome = codaIds.length > 0 ? `${nucleusOutcome} ${codaOutcome}` : nucleusOutcome;
      const onsetLast = onsetIds.length ? onsetIds[onsetIds.length - 1]! : "#";
      const onsetClass = naturalClass(onsetLast);
      const posStress = `${pos}:${stress}`;

      add(onsetByPos[pos], onsetOutcome, weight);
      add(codaByPos[pos], codaOutcome, weight);
      add(rimeByPos[pos], rimeOutcome, weight);
      bump(rimeByPosStress, posStress, rimeOutcome, weight);
      if (pos === "final") bump(finalRimesByLength, `${rootLengthClass(n)}:${stress}`, rimeOutcome, weight);
      if (onset.length) {
        bump(vowelsByOnset, onsetOutcome, nucleusOutcome, weight);
        bump(placesByOnset, onsetOutcome, posStress, weight);
      }
      bump(nucleusByOnset, `${pos}|${onsetLast}`, nucleusOutcome, weight);
      bump(nucleusByOnsetClass, `${pos}|${onsetClass}`, nucleusOutcome, weight);
      bump(nucleusByOnsetStress, `${posStress}|${onsetLast}`, nucleusOutcome, weight);
      bump(nucleusByOnsetClassStress, `${posStress}|${onsetClass}`, nucleusOutcome, weight);

      if (i === 0) continue;
      const prev = syllables[i - 1];
      const prevTailIndex = prev.coda.length
        ? prev.coda[prev.coda.length - 1]
        : prev.nucleus[prev.nucleus.length - 1];
      const prevId = ids[prevTailIndex];
      if (prevId === null) continue;
      bump(onsetByPrev, `${pos}|${prevId}`, onsetOutcome, weight);
      if (!prev.coda.length && !onset.length) bump(vowelPairs, prevId, nucleusOutcome, weight);
    }
  }

  const places = recordToCounts(placesByOnset);
  return {
    policy,
    roots: usableRoots,
    monoExcludedUnstressed,
    onsetByPos: posToWeighted(onsetByPos),
    codaByPos: posToWeighted(codaByPos),
    rimeByPos: posToWeighted(rimeByPos),
    rimeByPosStress: recordToWeighted(rimeByPosStress),
    finalRimesByLength: finalRimesToRecord(finalRimesByLength),
    rootEndings: recordToCounts(rootEndings),
    vowelPairs: recordToCounts(vowelPairs),
    onsetVowels: Object.fromEntries(Object.entries(recordToCounts(vowelsByOnset))
      .map(([onset, vowels]) => [onset, { vowels, places: places[onset] }])),
    onsetByPrev: recordToWeighted(onsetByPrev),
    nucleusByOnset: recordToWeighted(nucleusByOnset),
    nucleusByOnsetClass: recordToWeighted(nucleusByOnsetClass),
    nucleusByOnsetStress: recordToWeighted(nucleusByOnsetStress),
    nucleusByOnsetClassStress: recordToWeighted(nucleusByOnsetClassStress),
  };
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      "mapped-roots": { type: "string" },
      weighting: { type: "string", default: "distinct" },
      out: { type: "string" },
      mirror: { type: "string" },
    },
  });
  if (!values["mapped-roots"]) {
    throw new Error("--mapped-roots is required.");
  }
  const weighting = values.weighting;
  if (weighting !== "distinct" && weighting !== "surface") {
    throw new Error(`--weighting must be "distinct" or "surface" (got "${weighting}").`);
  }

  const mappedPath = resolve(values["mapped-roots"]);
  const { roots, digest: mappedRootsDigest } = await loadMappedRoots(mappedPath);
  const built = accumulateTables(roots, weighting);

  const tables: FittedEngineTables = {
    version: ENGINE_TABLES_VERSION,
    source: {
      mappedRootsDigest,
      policy: built.policy,
      weighting,
      roots: built.roots,
      monoExcludedUnstressed: built.monoExcludedUnstressed,
    },
    onsetByPos: built.onsetByPos,
    codaByPos: built.codaByPos,
    rimeByPos: built.rimeByPos,
    rimeByPosStress: built.rimeByPosStress,
    finalRimesByLength: built.finalRimesByLength,
    rootEndings: built.rootEndings,
    vowelPairs: built.vowelPairs,
    onsetVowels: built.onsetVowels,
    onsetByPrev: built.onsetByPrev,
    nucleusByOnset: built.nucleusByOnset,
    nucleusByOnsetClass: built.nucleusByOnsetClass,
    nucleusByOnsetStress: built.nucleusByOnsetStress,
    nucleusByOnsetClassStress: built.nucleusByOnsetClassStress,
  };

  const outPath = resolve(values.out ?? DEFAULT_OUT);
  const payload = `${JSON.stringify(tables)}\n`;
  await writeFile(outPath, payload);
  const mirrorRaw = values.mirror !== undefined ? values.mirror : values.out === undefined ? DEFAULT_MIRROR : "";
  const mirrorPath = mirrorRaw ? resolve(mirrorRaw) : undefined;
  if (mirrorPath && mirrorPath !== outPath) await writeFile(mirrorPath, payload);

  const sizes = {
    onsetByPos: Object.fromEntries(Object.entries(tables.onsetByPos).map(([k, v]) => [k, v.length])),
    rimeByPos: Object.fromEntries(Object.entries(tables.rimeByPos).map(([k, v]) => [k, v.length])),
    rimeByPosStress: Object.fromEntries(Object.entries(tables.rimeByPosStress).map(([k, v]) => [k, v.length])),
    onsetByPrevKeys: Object.keys(tables.onsetByPrev).length,
    nucleusByOnsetKeys: Object.keys(tables.nucleusByOnset).length,
    nucleusByOnsetStressKeys: Object.keys(tables.nucleusByOnsetStress).length,
  };
  process.stdout.write(
    `${JSON.stringify({ out: outPath, mirror: mirrorPath ?? null, digest: jsonDigest(tables), sizes }, null, 2)}\n`,
  );
}

await main();
