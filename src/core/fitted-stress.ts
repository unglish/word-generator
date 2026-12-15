/**
 * Root stress drawn as one whole pattern from a fitted table.
 *
 * For a root of `n >= 2` syllables every pattern the table has for `n` is
 * weighted by the roots that have it, times one factor per syllable. The
 * factor says how much more or less often the dictionary gives that level to
 * the syllable's nucleus, in its position and closure, than to any nucleus in
 * that position:
 *
 *   factor = ((count + m * share) / (seen + m)) / share,  m = 1
 *
 * A nucleus the table never shows in that position and closure has
 * `seen = 0`, so its factor is 1 at every level.
 */
import type { StressNucleusRules } from "../config/language.js";
import type { Syllable } from "../types.js";
import getWeightedOption from "../utils/getWeightedOption.js";
import type { RNG } from "../utils/random.js";
import { STRESS_LEVEL_LETTERS, type FittedStressTable, type StressPosition } from "./fitted-stress-data.js";
import type { FittedStressTrace } from "./trace.js";

/** `m` in the formula: how many syllables at the position's shares are added to each nucleus's counts. */
const PRIOR_SYLLABLES = 1;

const POSITIONS: readonly StressPosition[] = ["initial", "medial", "final"];
const CLOSURES = ["open", "closed"] as const;
const STRESS_MARKS = ["ˈ", "ˌ", undefined] as const;

type LevelFactors = readonly [number, number, number];

interface PreparedPattern {
  readonly pattern: string;
  /** Index into the stress levels, one per syllable. */
  readonly levels: readonly number[];
  readonly roots: number;
}

/** A table's lookups, built once per generator. */
export interface FittedStressModel {
  readonly patterns: ReadonlyMap<number, readonly PreparedPattern[]>;
  /** By position, then `open` (0) or `closed` (1), then nucleus. */
  readonly factors: Readonly<Record<StressPosition, readonly [
    ReadonlyMap<string, LevelFactors>, ReadonlyMap<string, LevelFactors>,
  ]>>;
}

/** The engine's copy of a config's fitted stress: the prepared table and the nucleus bans. */
export interface ResolvedFittedStress {
  readonly fitted: FittedStressModel;
  readonly nucleus: StressNucleusRules;
}

const positionOf = (index: number, syllableCount: number): StressPosition =>
  index === 0 ? "initial" : index === syllableCount - 1 ? "final" : "medial";

const isCount = (value: unknown): value is number =>
  Number.isSafeInteger(value) && (value as number) >= 0;

/** Three counts with no hole: `every` alone would skip a missing element. */
const isLevelCounts = (value: unknown): boolean =>
  Array.isArray(value) && value.length === STRESS_LEVEL_LETTERS.length && [...value].every(isCount);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function levelTotals(table: FittedStressTable, position: StressPosition): [number, number, number] {
  const totals: [number, number, number] = [0, 0, 0];
  for (const counts of Object.values(table.nuclei[position])) {
    for (const closure of CLOSURES) {
      counts[closure]?.forEach((count, level) => { totals[level] += count; });
    }
  }
  return totals;
}

/**
 * Reject a table the draw cannot use: a malformed one, one that lacks a
 * pattern for a syllable count in `syllableCounts`, or one whose pattern puts
 * a level where the nucleus counts never show it (its share would be zero).
 */
export function validateFittedStressTable(
  table: FittedStressTable,
  syllableCounts: Iterable<number>,
  path: string,
): void {
  if (!isRecord(table)) throw new Error(`${path} must be a fitted stress table`);
  if (!isRecord(table.patterns)) throw new Error(`${path}.patterns must list patterns by syllable count`);
  if (!isRecord(table.nuclei)) throw new Error(`${path}.nuclei must list nuclei by position`);

  for (const key of Object.keys(table.nuclei)) {
    if (!POSITIONS.includes(key as StressPosition)) {
      throw new Error(`${path}.nuclei has unsupported position "${key}"`);
    }
  }
  for (const position of POSITIONS) {
    const nuclei = table.nuclei[position];
    if (!isRecord(nuclei)) throw new Error(`${path}.nuclei.${position} must list level counts by nucleus`);
    for (const [nucleus, counts] of Object.entries(nuclei)) {
      const label = `${path}.nuclei.${position}["${nucleus}"]`;
      if (!isRecord(counts)) throw new Error(`${label} must hold open or closed level counts`);
      for (const [closure, levels] of Object.entries(counts)) {
        if (closure !== "open" && closure !== "closed") {
          throw new Error(`${label} has unsupported field "${closure}"`);
        }
        if (levels !== undefined && !isLevelCounts(levels)) {
          throw new Error(`${label}.${closure} must be three whole counts: primary, secondary, unstressed`);
        }
      }
    }
  }
  const totals = {
    initial: levelTotals(table, "initial"),
    medial: levelTotals(table, "medial"),
    final: levelTotals(table, "final"),
  };

  for (const [key, patterns] of Object.entries(table.patterns)) {
    const syllableCount = Number(key);
    const label = `${path}.patterns.${key}`;
    if (!Number.isInteger(syllableCount) || syllableCount < 2 || String(syllableCount) !== key) {
      throw new Error(`${label} must be keyed by a syllable count of 2 or more`);
    }
    if (!isRecord(patterns) || Object.keys(patterns).length === 0) {
      throw new Error(`${label} must count at least one pattern`);
    }
    for (const [pattern, roots] of Object.entries(patterns)) {
      const levels = [...pattern].map(letter => STRESS_LEVEL_LETTERS.indexOf(letter));
      if (levels.length !== syllableCount || levels.includes(-1)) {
        throw new Error(`${label} pattern "${pattern}" must be ${syllableCount} letters of P, S or U`);
      }
      if (levels.filter(level => level === 0).length !== 1) {
        throw new Error(`${label} pattern "${pattern}" must have exactly one primary stress`);
      }
      if (!isCount(roots) || roots === 0) {
        throw new Error(`${label} pattern "${pattern}" must count at least one root`);
      }
      levels.forEach((level, index) => {
        const position = positionOf(index, syllableCount);
        if (totals[position][level] === 0) {
          throw new Error(
            `${label} pattern "${pattern}" puts ${STRESS_LEVEL_LETTERS[level]} on a ${position} syllable, `
            + `but ${path}.nuclei.${position} counts no syllable at that level`,
          );
        }
      });
    }
  }

  for (const syllableCount of syllableCounts) {
    if (!Object.hasOwn(table.patterns, String(syllableCount))) {
      throw new Error(
        `${path}.patterns has no pattern for ${syllableCount}-syllable roots, which this config can generate`,
      );
    }
  }
}

/**
 * Build a validated table's lookups. The model keeps no reference to the
 * table. Patterns are ordered most frequent first, ties by pattern, so two
 * tables with the same counts draw alike however their keys are ordered.
 */
export function prepareFittedStress(table: FittedStressTable): FittedStressModel {
  const patterns = new Map<number, PreparedPattern[]>();
  for (const [key, counted] of Object.entries(table.patterns)) {
    patterns.set(Number(key), Object.entries(counted)
      .map(([pattern, roots]) => ({
        pattern,
        levels: [...pattern].map(letter => STRESS_LEVEL_LETTERS.indexOf(letter)),
        roots,
      }))
      .sort((a, b) => b.roots - a.roots || (a.pattern < b.pattern ? -1 : 1)));
  }
  const factorsAt = (position: StressPosition): FittedStressModel["factors"][StressPosition] => {
    const totals = levelTotals(table, position);
    const all = totals[0] + totals[1] + totals[2];
    const byClosure = [new Map<string, LevelFactors>(), new Map<string, LevelFactors>()] as const;
    for (const [nucleus, counts] of Object.entries(table.nuclei[position])) {
      CLOSURES.forEach((closure, index) => {
        const levels = counts[closure];
        if (!levels) return;
        const seen = levels[0] + levels[1] + levels[2];
        const factor = (level: number): number => {
          // No pattern puts a level in a position where no fitted syllable has it, so that factor is never read.
          if (totals[level] === 0) return 0;
          const share = totals[level] / all;
          return ((levels[level] + PRIOR_SYLLABLES * share) / (seen + PRIOR_SYLLABLES)) / share;
        };
        byClosure[index].set(nucleus, [factor(0), factor(1), factor(2)]);
      });
    }
    return byClosure;
  };
  return {
    patterns,
    factors: { initial: factorsAt("initial"), medial: factorsAt("medial"), final: factorsAt("final") },
  };
}

const nucleusKey = ({ nucleus }: Syllable): string =>
  nucleus.length === 1 ? nucleus[0].sound : nucleus.map(({ sound }) => sound).join(" ");

/**
 * Mark a root of two or more syllables with one pattern drawn from the model.
 * Calls `rand` exactly once.
 */
export function drawFittedStress(
  model: FittedStressModel,
  syllables: Syllable[],
  rand: RNG,
): FittedStressTrace {
  const syllableCount = syllables.length;
  const patterns = model.patterns.get(syllableCount);
  if (!patterns) {
    throw new Error(`The fitted stress table has no pattern for a ${syllableCount}-syllable root`);
  }
  const factors = syllables.map((syllable, index) =>
    model.factors[positionOf(index, syllableCount)][syllable.coda.length > 0 ? 1 : 0].get(nucleusKey(syllable)));
  let total = 0;
  const options = patterns.map((pattern): [PreparedPattern, number] => {
    let weight = pattern.roots;
    for (let i = 0; i < syllableCount; i++) {
      const factor = factors[i];
      if (factor) weight *= factor[pattern.levels[i]];
    }
    total += weight;
    return [pattern, weight];
  });
  const chosen = getWeightedOption(options, rand);
  for (let i = 0; i < syllableCount; i++) {
    const mark = STRESS_MARKS[chosen.levels[i]];
    if (mark) syllables[i].stress = mark;
  }
  const weight = options[patterns.indexOf(chosen)][1];
  return { pattern: chosen.pattern, probability: weight / total };
}
