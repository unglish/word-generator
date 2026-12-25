/** Count the aligned corpus into the fitted stress table. */
import {
  codaLengthIndex, closureOf, FITTED_STRESS_TABLE_VERSION, STRESS_LEVEL_LETTERS, STRESS_LEVELS,
  type FittedStressLeftOut, type FittedStressSource, type FittedStressTable, type FittedStressTableFile, type NucleusStressCounts,
  type StressPosition, type SyllableClosure,
} from "../../src/core/fitted-stress-data.js";
import { sha256 } from "../review/wordlikeness/model.js";
import { ALIGNMENT_VERSION } from "./writer-alignment.js";
import { formatAlignedCorpus, type AlignedRoot } from "./writer-alignment-corpus.js";
import { isLeftOutOfFit, LEFT_OUT_RULE } from "./writer-fit.js";

export const ONE_SYLLABLE_RULE = "one-syllable-roots-v1";
export const NO_PRIMARY_RULE = "no-primary-stress-roots-v1";
export const SEVERAL_PRIMARIES_RULE = "multiple-primary-stress-roots-v1";

export interface StressTableCounts extends FittedStressTable {
  /** The roots counted. */
  roots: number;
  leftOut: FittedStressLeftOut[];
}

interface FitSyllable {
  level: number;
  onset: string[];
  nucleus: string[];
  coda: string[];
}

const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;

function sortedRows<T>(rows: Map<string, Map<string, T>>): Record<string, Record<string, T>> {
  return Object.fromEntries([...rows].sort(([a], [b]) => compare(a, b))
    .map(([key, row]) => [key, Object.fromEntries([...row].sort(([a], [b]) => compare(a, b)))]));
}

function syllablesOf(root: AlignedRoot): FitSyllable[] {
  const syllables: FitSyllable[] = [];
  for (const sound of root.pairs.flatMap(pair => pair.sounds)) {
    const syllable = syllables[sound.syllable] ??= { level: STRESS_LEVELS.indexOf(sound.stress), onset: [], nucleus: [], coda: [] };
    syllable[sound.slot].push(sound.sound);
  }
  return syllables;
}

function countUnstressedEnding(
  onsets: Map<string, Map<string, [number, number, number]>>,
  schwaCodas: Map<string, Map<string, number>>,
  previous: FitSyllable,
  { onset, nucleus, coda, level }: FitSyllable,
) {
  if (STRESS_LEVELS[level] !== "unstressed" || onset.length !== 1) return;
  const before = previous.coda.at(-1) ?? previous.nucleus.at(-1);
  if (before) {
    const row = onsets.get(before) ?? new Map<string, [number, number, number]>();
    const counts = row.get(onset[0]) ?? [0, 0, 0];
    counts[codaLengthIndex(coda.length)]++;
    row.set(onset[0], counts);
    onsets.set(before, row);
  }
  if (nucleus.length !== 1 || nucleus[0] !== "ə" || coda.length !== 1) return;
  const row = schwaCodas.get(onset[0]) ?? new Map<string, number>();
  row.set(coda[0], (row.get(coda[0]) ?? 0) + 1);
  schwaCodas.set(onset[0], row);
}

export function fitStressTable(roots: Iterable<AlignedRoot>): StressTableCounts {
  const patterns = new Map<number, Map<string, number>>();
  const finalSingleOnsets = new Map<string, [number, number, number]>();
  const finalOnsetsByContext = new Map<string, Map<string, [number, number, number]>>();
  const finalSchwaCodas = new Map<string, Map<string, number>>();
  const nuclei: Record<StressPosition, Map<string, Record<SyllableClosure, [number, number, number]>>> = {
    initial: new Map(), medial: new Map(), final: new Map(),
  };
  const leftOut = { [LEFT_OUT_RULE]: 0, [ONE_SYLLABLE_RULE]: 0, [NO_PRIMARY_RULE]: 0, [SEVERAL_PRIMARIES_RULE]: 0 };
  let fitted = 0;
  for (const root of roots) {
    if (isLeftOutOfFit(root)) { leftOut[LEFT_OUT_RULE]++; continue; }
    const syllables = syllablesOf(root);
    const last = syllables.length - 1;
    if (last < 1) { leftOut[ONE_SYLLABLE_RULE]++; continue; }
    const primaries = syllables.filter(({ level }) => level === 0).length;
    if (primaries === 0) { leftOut[NO_PRIMARY_RULE]++; continue; }
    if (primaries > 1) { leftOut[SEVERAL_PRIMARIES_RULE]++; continue; }
    fitted++;
    countUnstressedEnding(finalOnsetsByContext, finalSchwaCodas, syllables[last - 1], syllables[last]);
    const { onset, level } = syllables[last];
    if (onset.length === 1) {
      const counts = finalSingleOnsets.get(onset[0]) ?? [0, 0, 0];
      counts[level]++;
      finalSingleOnsets.set(onset[0], counts);
    }
    const pattern = syllables.map(({ level }) => STRESS_LEVEL_LETTERS[level]).join("");
    const counted = patterns.get(syllables.length) ?? new Map<string, number>();
    patterns.set(syllables.length, counted.set(pattern, (counted.get(pattern) ?? 0) + 1));
    syllables.forEach(({ level, nucleus, coda }, index) => {
      const byNucleus = nuclei[index === 0 ? "initial" : index === last ? "final" : "medial"];
      const key = nucleus.join(" ");
      const counts = byNucleus.get(key) ?? { open: [0, 0, 0], closed: [0, 0, 0], beforeVowel: [0, 0, 0] };
      byNucleus.set(key, counts);
      counts[closureOf(coda.length, syllables[index + 1]?.onset.length)][level]++;
    });
  }
  /** Most frequent first, ties by pattern: `P`, `S`, `U` are already in level order. */
  const ranked = (counted: ReadonlyMap<string, number>): Record<string, number> =>
    Object.fromEntries([...counted].sort(([a, x], [b, y]) => y - x || compare(a, b)));
  const seen = (counts: readonly number[]) => counts.some(count => count > 0);
  const byNucleus = (position: StressPosition): Record<string, NucleusStressCounts> =>
    Object.fromEntries([...nuclei[position]].sort(([a], [b]) => compare(a, b)).map(([nucleus, { open, closed, beforeVowel }]) =>
      [nucleus, { ...(seen(open) && { open }), ...(seen(closed) && { closed }), ...(seen(beforeVowel) && { beforeVowel }) }]));
  return {
    patterns: Object.fromEntries([...patterns].sort(([a], [b]) => a - b).map(([count, counted]) => [count, ranked(counted)])),
    nuclei: { initial: byNucleus("initial"), medial: byNucleus("medial"), final: byNucleus("final") },
    finalSingleOnsets: Object.fromEntries([...finalSingleOnsets].sort(([a], [b]) => compare(a, b))),
    finalOnsetsByContext: sortedRows(finalOnsetsByContext),
    finalSchwaCodas: sortedRows(finalSchwaCodas),
    roots: fitted,
    leftOut: Object.entries(leftOut).map(([rule, count]) => ({ rule, roots: count })),
  };
}

/** The stress table with its version and source. `pins` says what the aligned roots were built from. */
export function fitStressFile(aligned: readonly AlignedRoot[], pins: Pick<FittedStressSource, "cmu" | "phaseOne" | "codaAudit">): FittedStressTableFile {
  const { roots, leftOut, ...table } = fitStressTable(aligned);
  return {
    version: FITTED_STRESS_TABLE_VERSION,
    source: {
      alignment: ALIGNMENT_VERSION,
      alignedDigest: sha256(formatAlignedCorpus(aligned)),
      ...pins,
      roots,
      leftOut,
      weighting: "one vote per aligned audited root",
    },
    ...table,
  };
}
