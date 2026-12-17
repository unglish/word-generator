/** Count the aligned corpus into the fitted stress table. */
import {
  STRESS_LEVEL_LETTERS, STRESS_LEVELS,
  type FittedStressLeftOut, type FittedStressTable, type NucleusStressCounts, type StressPosition,
} from "../../src/core/fitted-stress-data.js";
import type { AlignedRoot } from "./writer-alignment-corpus.js";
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

function syllablesOf(root: AlignedRoot): FitSyllable[] {
  const syllables: FitSyllable[] = [];
  for (const sound of root.pairs.flatMap(pair => pair.sounds)) {
    const syllable = syllables[sound.syllable] ??= { level: STRESS_LEVELS.indexOf(sound.stress), onset: [], nucleus: [], coda: [] };
    syllable[sound.slot].push(sound.sound);
  }
  return syllables;
}

function countSchwaCoda(counts: Map<string, Map<string, number>>, { onset, nucleus, coda, level }: FitSyllable) {
  if (STRESS_LEVELS[level] !== "unstressed" || nucleus.length !== 1 || nucleus[0] !== "ə") return;
  if (onset.length !== 1 || coda.length !== 1) return;
  const row = counts.get(onset[0]) ?? new Map<string, number>();
  row.set(coda[0], (row.get(coda[0]) ?? 0) + 1);
  counts.set(onset[0], row);
}

export function fitStressTable(roots: Iterable<AlignedRoot>): StressTableCounts {
  const patterns = new Map<number, Map<string, number>>();
  const finalSingleOnsets = new Map<string, [number, number, number]>();
  const finalSchwaCodas = new Map<string, Map<string, number>>();
  const nuclei: Record<StressPosition, Map<string, Record<"open" | "closed", [number, number, number]>>> = {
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
    countSchwaCoda(finalSchwaCodas, syllables[last]);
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
      const counts = byNucleus.get(key) ?? { open: [0, 0, 0], closed: [0, 0, 0] };
      byNucleus.set(key, counts);
      counts[coda.length ? "closed" : "open"][level]++;
    });
  }
  /** Most frequent first, ties by pattern: `P`, `S`, `U` are already in level order. */
  const ranked = (counted: ReadonlyMap<string, number>): Record<string, number> =>
    Object.fromEntries([...counted].sort(([a, x], [b, y]) => y - x || compare(a, b)));
  const seen = (counts: readonly number[]) => counts.some(count => count > 0);
  const byNucleus = (position: StressPosition): Record<string, NucleusStressCounts> =>
    Object.fromEntries([...nuclei[position]].sort(([a], [b]) => compare(a, b)).map(([nucleus, { open, closed }]) =>
      [nucleus, { ...(seen(open) && { open }), ...(seen(closed) && { closed }) }]));
  return {
    patterns: Object.fromEntries([...patterns].sort(([a], [b]) => a - b).map(([count, counted]) => [count, ranked(counted)])),
    nuclei: { initial: byNucleus("initial"), medial: byNucleus("medial"), final: byNucleus("final") },
    finalSingleOnsets: Object.fromEntries([...finalSingleOnsets].sort(([a], [b]) => compare(a, b))),
    finalSchwaCodas: Object.fromEntries([...finalSchwaCodas].sort(([a], [b]) => compare(a, b))
      .map(([onset, codas]) => [onset, Object.fromEntries([...codas].sort(([a], [b]) => compare(a, b)))])),
    roots: fitted,
    leftOut: Object.entries(leftOut).map(([rule, count]) => ({ rule, roots: count })),
  };
}
