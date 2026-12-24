/** Count the mapped roots into the sound tables a fitted engine draws from. */
import {
  FITTED_ENGINE_TABLES_VERSION, rootLengthClass,
  type FittedEngineTables, type FittedPos, type FittedStressLetter, type FittedWeightedOutcome, type RootLengthClass,
} from "../../src/core/engines/fitted-data.js";
import { ENDING_ROOT_SYLLABLES, endingKey } from "../../src/core/engines/root-endings.js";
import { fitIdentity, naturalClass, type MappedRootRow } from "./fit-tables.js";
import { CMU_ROOT_SYLLABIFICATION_V1 } from "./syllabified-reference.js";

export type Weighting = "distinct" | "surface";

const compareCodeUnits = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

function emptyPos(): Record<FittedPos, Map<string, number>> {
  return { mono: new Map(), init: new Map(), medial: new Map(), final: new Map() };
}

function add(map: Map<string, number>, key: string, n: number): void {
  map.set(key, (map.get(key) ?? 0) + n);
}

function bump(bag: Record<string, Map<string, number>>, key: string, outcome: string, weight: number): void {
  const map = bag[key] ??= new Map();
  add(map, outcome, weight);
}

function toWeighted(map: Map<string, number>): FittedWeightedOutcome[] {
  return [...map.entries()]
    .filter(([, weight]) => weight > 0)
    .sort((a, b) => b[1] - a[1] || compareCodeUnits(a[0], b[0]))
    .map(([outcome, weight]) => ({ outcome, weight }));
}

function recordToWeighted(record: Record<string, Map<string, number>>): Record<string, FittedWeightedOutcome[]> {
  return Object.fromEntries(
    Object.entries(record)
      .sort(([a], [b]) => compareCodeUnits(a, b))
      .map(([key, map]) => [key, toWeighted(map)] as const)
      .filter(([, rows]) => rows.length > 0),
  );
}

function posToWeighted(maps: Record<FittedPos, Map<string, number>>): Record<FittedPos, FittedWeightedOutcome[]> {
  return {
    mono: toWeighted(maps.mono),
    init: toWeighted(maps.init),
    medial: toWeighted(maps.medial),
    final: toWeighted(maps.final),
  };
}

const toCounts = (rows: readonly FittedWeightedOutcome[]): Record<string, number> =>
  Object.fromEntries(rows.map(({ outcome, weight }) => [outcome, weight]));

const recordToCounts = (record: Record<string, Map<string, number>>): Record<string, Record<string, number>> =>
  Object.fromEntries(Object.entries(recordToWeighted(record)).map(([key, rows]) => [key, toCounts(rows)]));

function finalRimesToRecord(
  counted: Record<string, Map<string, number>>,
): NonNullable<FittedEngineTables["finalRimesByLength"]> {
  const byStress = (length: RootLengthClass) => {
    const rimes = (stress: FittedStressLetter) => toCounts(toWeighted(counted[`${length}:${stress}`] ?? new Map()));
    return { P: rimes("P"), S: rimes("S"), U: rimes("U") };
  };
  return { "2": byStress("2"), "3": byStress("3"), "4+": byStress("4+") };
}

/** Map syllable index and count to position bucket. */
function slotPos(index: number, syllableCount: number): FittedPos {
  if (syllableCount === 1) return "mono";
  if (index === 0) return "init";
  if (index === syllableCount - 1) return "final";
  return "medial";
}

const stressLetter = (stress: unknown): FittedStressLetter | undefined =>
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

/** Count the sounds of the mapped roots by position, stress and neighbour. */
export function fitEngineTables(
  roots: readonly MappedRootRow[], mappedRootsDigest: string, weighting: Weighting = "distinct",
): FittedEngineTables {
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
    version: FITTED_ENGINE_TABLES_VERSION,
    source: { mappedRootsDigest, policy, weighting, roots: usableRoots, monoExcludedUnstressed },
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
