/** Count the aligned roots into the fitted stress table. */
import {
  closureOf, codaLengthIndex, FITTED_STRESS_TABLE_VERSION, STRESS_LEVEL_LETTERS, STRESS_LEVELS, type FittedStressTableFile,
  type StressPosition, type SyllableClosure,
} from "../../src/core/fitted-stress-data.js";
import { alignedDigest, type AlignedRoot } from "./aligned-corpus.js";
import { bump, bumpIn, byCount, ensure, rows, type Tallies, type Tally } from "./tallies.js";
import { ALIGNMENT_VERSION } from "./writer-alignment.js";
import { isLeftOutOfFit, LEFT_OUT_RULE, type SourcePins } from "./writer-fit.js";

export const ONE_SYLLABLE_RULE = "one-syllable-roots-v1";
export const NO_PRIMARY_RULE = "no-primary-stress-roots-v1";
export const SEVERAL_PRIMARIES_RULE = "multiple-primary-stress-roots-v1";

interface FitSyllable {
  /** The place of its stress in `STRESS_LEVELS`. */
  level: number;
  onset: string[];
  nucleus: string[];
  coda: string[];
}

function syllablesOf({ pairs }: AlignedRoot): FitSyllable[] {
  const syllables: FitSyllable[] = [];
  for (const { sound, stress, slot, syllable } of pairs.flatMap(pair => pair.sounds)) {
    syllables[syllable] ??= { level: STRESS_LEVELS.indexOf(stress), onset: [], nucleus: [], coda: [] };
    syllables[syllable][slot].push(sound);
  }
  return syllables;
}

/** The rule that leaves a root out of the table, if any. */
function leftOutBy(root: AlignedRoot, syllables: readonly FitSyllable[]): string | undefined {
  if (isLeftOutOfFit(root)) return LEFT_OUT_RULE;
  if (syllables.length < 2) return ONE_SYLLABLE_RULE;
  const primaries = syllables.filter(({ level }) => level === 0).length;
  return primaries === 0 ? NO_PRIMARY_RULE : primaries > 1 ? SEVERAL_PRIMARIES_RULE : undefined;
}

type Triple = [number, number, number];
const triple = (): Triple => [0, 0, 0];
const counts = (row: Tally) => rows(row, count => count);

export function fitStressTable(roots: readonly AlignedRoot[]) {
  const patterns: Tallies = new Map();
  const finalSingleOnsets = new Map<string, Triple>();
  const finalOnsetsByContext = new Map<string, Map<string, Triple>>();
  const finalSchwaCodas: Tallies = new Map();
  const nuclei: Record<StressPosition, Map<string, Map<SyllableClosure, Triple>>> =
    { initial: new Map(), medial: new Map(), final: new Map() };
  const leftOut: Tally = new Map([LEFT_OUT_RULE, ONE_SYLLABLE_RULE, NO_PRIMARY_RULE, SEVERAL_PRIMARIES_RULE].map(rule => [rule, 0]));
  let fitted = 0;
  for (const root of roots) {
    const syllables = syllablesOf(root);
    const rule = leftOutBy(root, syllables);
    if (rule) {
      bump(leftOut, rule);
      continue;
    }
    fitted++;
    bumpIn(patterns, String(syllables.length), syllables.map(({ level }) => STRESS_LEVEL_LETTERS[level]).join(""));
    for (const [index, { level, nucleus, coda }] of syllables.entries()) {
      const position = index === 0 ? "initial" : index === syllables.length - 1 ? "final" : "medial";
      const byClosure = ensure(nuclei[position], nucleus.join(" "), () => new Map<SyllableClosure, Triple>());
      ensure(byClosure, closureOf(coda.length, syllables[index + 1]?.onset.length), triple)[level]++;
    }

    const [previous, { onset, nucleus, coda, level }] = syllables.slice(-2);
    if (onset.length !== 1) continue;
    ensure(finalSingleOnsets, onset[0], triple)[level]++;
    if (STRESS_LEVELS[level] !== "unstressed") continue;
    const before = previous.coda.at(-1) ?? previous.nucleus.at(-1);
    if (before) ensure(ensure(finalOnsetsByContext, before, () => new Map<string, Triple>()), onset[0], triple)[codaLengthIndex(coda.length)]++;
    if (nucleus.join(" ") === "ə" && coda.length === 1) bumpIn(finalSchwaCodas, onset[0], coda[0]);
  }
  const closures = (row: ReadonlyMap<SyllableClosure, Triple>) => Object.fromEntries(
    (["open", "closed", "beforeVowel"] as const).flatMap(closure => row.has(closure) ? [[closure, row.get(closure)]] : []));
  return {
    patterns: rows(patterns, row => Object.fromEntries(byCount(row))),
    nuclei: {
      initial: rows(nuclei.initial, closures), medial: rows(nuclei.medial, closures), final: rows(nuclei.final, closures),
    },
    finalSingleOnsets: rows(finalSingleOnsets, row => row),
    finalOnsetsByContext: rows(finalOnsetsByContext, row => rows(row, count => count)),
    finalSchwaCodas: rows(finalSchwaCodas, counts),
    /** The roots counted. */
    roots: fitted,
    leftOut: [...leftOut].map(([rule, count]) => ({ rule, roots: count })),
  };
}

/** The stress table with its version and source. `pins` says what the aligned roots were built from. */
export function fitStressFile(aligned: readonly AlignedRoot[], pins: SourcePins): FittedStressTableFile {
  const { roots, leftOut, ...table } = fitStressTable(aligned);
  return {
    version: FITTED_STRESS_TABLE_VERSION,
    source: {
      alignment: ALIGNMENT_VERSION, alignedDigest: alignedDigest(aligned), ...pins, roots, leftOut,
      weighting: "one vote per aligned audited root",
    },
    ...table,
  };
}
