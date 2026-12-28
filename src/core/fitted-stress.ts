/**
 * Root stress drawn as one whole pattern from a fitted table.
 *
 * For a root of `n >= 2` syllables every eligible pattern the table has for `n` is
 * weighted by the roots that have it, times one factor per syllable.
 *
 * Drawn after the sounds, the factor says how much more or less often the
 * dictionary gives that level to the syllable's nucleus, in its position and
 * closure (closed, open, or straight before a vowel), than to any nucleus in
 * that position:
 *
 *   factor = ((count + m * share) / (seen + m)) / share,  m = 1
 *
 * A nucleus the table never shows in that position and closure has
 * `seen = 0`, so its factor is 1 at every level.
 *
 * Planned from the shape, before any sound, the factor is how often a
 * syllable at that level and position has the planned closure:
 *
 *   factor = (count of the level with that closure + 0.5) / (count of the level + 1)
 *
 * Each nucleus is then drawn with its weight multiplied by
 * P(nucleus | level, position, closure) / P(nucleus | position, closure).
 */
import type { StressNucleusRules } from "../config/language.js";
import type { Syllable } from "../types.js";
import getWeightedOption from "../utils/getWeightedOption.js";
import type { RNG } from "../utils/random.js";
import {
  closureOf, STRESS_LEVEL_LETTERS, type FittedStressTable, type StressPosition, type SyllableClosure,
} from "./fitted-stress-data.js";
import { isRecord } from "./table-checks.js";

/** `m` in the formula: how many syllables at the position's shares are added to each nucleus's counts. */
const PRIOR_SYLLABLES = 1;
/** Smooth sparse onset counts toward the overall share of unstressed final syllables with one onset phone. */
const PRIOR_FINAL_ONSETS = 10;
/** Temper the adjustment to keep the whole-root phoneme distribution within the English quality limits. */
const FINAL_ONSET_STRENGTH = 2 / 3;
/** The least a planned level multiplies a nucleus's weight by, so no nucleus the engine can draw is ruled out. */
const MIN_NUCLEUS_WEIGHT = 1e-4;

const POSITIONS: readonly StressPosition[] = ["initial", "medial", "final"];
const CLOSURES: readonly SyllableClosure[] = ["open", "closed", "beforeVowel"];
const STRESS_MARKS = ["ˈ", "ˌ", undefined] as const;

type LevelFactors = readonly [number, number, number];

interface PreparedPattern {
  readonly pattern: string;
  readonly primaryIndex: number;
  /** Index into the stress levels, one per syllable. */
  readonly levels: readonly number[];
  readonly roots: number;
}

type ByClosure<T> = Readonly<Record<SyllableClosure, T>>;
type ByLevel<T> = readonly [primary: T, secondary: T, unstressed: T];
type ByCodaLength<T> = readonly [open: T, single: T, cluster: T];

export type StressLevelLetter = "P" | "S" | "U";

/**
 * How a planned level reweights the nuclei of one position and closure. A
 * nucleus not listed keeps its weight.
 */
export interface NucleusWeights {
  /** Position, closure and level, e.g. `initial closed P` or `medial beforeVowel U`. */
  readonly key: string;
  readonly level: StressLevelLetter;
  readonly byNucleus: ReadonlyMap<string, number>;
  /** Target P(nucleus | position, closure, level) from the fitted stress table. */
  readonly byNucleusProbability: ReadonlyMap<string, number>;
}

/** A table's lookups, built once with the rest of the root phonology. */
export interface FittedStressModel {
  readonly patterns: ReadonlyMap<number, readonly PreparedPattern[]>;
  /** Multipliers for the previous-phone weights of single onsets in a planned unstressed final syllable. */
  readonly unstressedFinalOnsets: ReadonlyMap<string, number>;
  /** Preceding phone → planned coda length → single onset counts. */
  readonly finalOnsetsByContext: ReadonlyMap<string, ByCodaLength<ReadonlyMap<string, number>>>;
  /** Single coda counts after each single onset in an unstressed final CəC syllable. */
  readonly finalSchwaCodas: ReadonlyMap<string, ReadonlyMap<string, number>>;
  /** By position, then closure, then nucleus. */
  readonly factors: Readonly<Record<StressPosition, ByClosure<ReadonlyMap<string, LevelFactors>>>>;
  /** Planning factors by position, then closure: each level's share of syllables with that closure. */
  readonly closureShares: Readonly<Record<StressPosition, ByClosure<LevelFactors>>>;
  /** By position, then closure, then level. */
  readonly nucleusWeights: Readonly<Record<StressPosition, ByClosure<ByLevel<NucleusWeights>>>>;
}

/** A pattern drawn for a root: from its shape plan before any sound, or from its sounds. */
export interface DrawnStress {
  readonly pattern: string;
  /** Index into the stress levels, one per syllable. */
  readonly levels: readonly number[];
  /** The probability the draw gave this pattern among the eligible patterns of the root's length. */
  readonly probability: number;
}

/** A pattern drawn from a root's shape plan, and how each syllable's level reweights its nucleus draw. */
export interface PlannedStress extends DrawnStress {
  readonly nucleusWeights: readonly NucleusWeights[];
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
const isCountTriple = (value: unknown): boolean =>
  Array.isArray(value) && value.length === 3 && [...value].every(isCount);

function validateOnsetContexts(value: unknown, path: string) {
  if (!isRecord(value)) throw new Error(`${path} must list onset counts by preceding sound`);
  for (const [previous, row] of Object.entries(value)) {
    if (!previous || /\s/.test(previous)) throw new Error(`${path} keys must name one preceding sound`);
    const label = `${path}["${previous}"]`;
    if (!isRecord(row)) throw new Error(`${label} must list counts by onset`);
    for (const [onset, counts] of Object.entries(row)) {
      if (!onset || /\s/.test(onset)) throw new Error(`${label} keys must name one onset sound`);
      if (!isCountTriple(counts)) throw new Error(`${label}["${onset}"] must be three whole counts: open, single, cluster`);
    }
  }
}

function validateSchwaCodas(value: unknown, path: string) {
  if (!isRecord(value)) throw new Error(`${path} must list coda counts by onset`);
  for (const [onset, row] of Object.entries(value)) {
    if (!onset || /\s/.test(onset)) throw new Error(`${path} keys must name one onset sound`);
    const label = `${path}["${onset}"]`;
    if (!isRecord(row)) throw new Error(`${label} must list counts by coda`);
    for (const [coda, count] of Object.entries(row)) {
      if (!coda || /\s/.test(coda)) throw new Error(`${label} keys must name one coda sound`);
      if (!isCount(count)) throw new Error(`${label}["${coda}"] must be a whole count`);
    }
  }
}

function levelTotals(
  table: FittedStressTable,
  position: StressPosition,
  closures: readonly SyllableClosure[] = CLOSURES,
): [number, number, number] {
  const totals: [number, number, number] = [0, 0, 0];
  for (const counts of Object.values(table.nuclei[position])) {
    for (const closure of closures) {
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
  if (table.finalSingleOnsets !== undefined) {
    const label = `${path}.finalSingleOnsets`;
    if (!isRecord(table.finalSingleOnsets)) throw new Error(`${label} must list level counts by onset`);
    for (const [sound, counts] of Object.entries(table.finalSingleOnsets)) {
      if (!sound || /\s/.test(sound)) throw new Error(`${label} keys must name one sound`);
      if (!isCountTriple(counts)) throw new Error(`${label}["${sound}"] must be three whole counts: primary, secondary, unstressed`);
    }
  }

  if (table.finalOnsetsByContext !== undefined) validateOnsetContexts(table.finalOnsetsByContext, `${path}.finalOnsetsByContext`);
  if (table.finalSchwaCodas !== undefined) validateSchwaCodas(table.finalSchwaCodas, `${path}.finalSchwaCodas`);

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
      if (!isRecord(counts)) throw new Error(`${label} must hold open, closed or beforeVowel level counts`);
      for (const [closure, levels] of Object.entries(counts)) {
        if (!CLOSURES.includes(closure as SyllableClosure)) {
          throw new Error(`${label} has unsupported field "${closure}"`);
        }
        if (levels !== undefined && !isCountTriple(levels)) {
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

/** Tempered P(unstressed | onset) / P(unstressed), within final single-consonant onsets. */
function unstressedFinalOnsetWeights(table: FittedStressTable): ReadonlyMap<string, number> {
  const weights = new Map<string, number>();
  const entries = Object.entries(table.finalSingleOnsets ?? {});
  let total = 0;
  let weak = 0;
  for (const [, [primary, secondary, unstressed]] of entries) {
    total += primary + secondary + unstressed;
    weak += unstressed;
  }
  if (weak === 0 || weak === total) return weights;
  const share = weak / total;
  for (const [onset, [primary, secondary, unstressed]] of entries) {
    const seen = primary + secondary + unstressed;
    if (!seen) continue;
    const rate = (unstressed + PRIOR_FINAL_ONSETS * share) / (seen + PRIOR_FINAL_ONSETS);
    weights.set(onset, (rate / share) ** FINAL_ONSET_STRENGTH);
  }
  return weights;
}

function finalOnsetContexts(table: FittedStressTable) {
  const result = new Map<string, ByCodaLength<ReadonlyMap<string, number>>>();
  for (const [previous, row] of Object.entries(table.finalOnsetsByContext ?? {})) {
    const byLength: ByCodaLength<Map<string, number>> = [new Map(), new Map(), new Map()];
    for (const [onset, counts] of Object.entries(row)) {
      counts.forEach((count, index) => { if (count) byLength[index].set(onset, count); });
    }
    result.set(previous, byLength);
  }
  return result;
}

/** Build a lookup per closure. A position with no counts before a vowel uses its `open` ones there. */
function forEachClosure<T>(
  table: FittedStressTable, position: StressPosition, build: (closure: SyllableClosure) => T,
): ByClosure<T> {
  const open = build("open");
  const seen = levelTotals(table, position, ["beforeVowel"]).some(count => count > 0);
  return { open, closed: build("closed"), beforeVowel: seen ? build("beforeVowel") : open };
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
        primaryIndex: pattern.indexOf(STRESS_LEVEL_LETTERS[0]),
        levels: [...pattern].map(letter => STRESS_LEVEL_LETTERS.indexOf(letter)),
        roots,
      }))
      .sort((a, b) => b.roots - a.roots || (a.pattern < b.pattern ? -1 : 1)));
  }
  const factorsAt = (position: StressPosition): FittedStressModel["factors"][StressPosition] => {
    const totals = levelTotals(table, position);
    const all = totals[0] + totals[1] + totals[2];
    return forEachClosure(table, position, closure => {
      const byNucleus = new Map<string, LevelFactors>();
      for (const [nucleus, counts] of Object.entries(table.nuclei[position])) {
        const levels = counts[closure];
        if (!levels) continue;
        const seen = levels[0] + levels[1] + levels[2];
        const factor = (level: number): number => {
          // No pattern puts a level in a position where no fitted syllable has it, so that factor is never read.
          if (totals[level] === 0) return 0;
          const share = totals[level] / all;
          return ((levels[level] + PRIOR_SYLLABLES * share) / (seen + PRIOR_SYLLABLES)) / share;
        };
        byNucleus.set(nucleus, [factor(0), factor(1), factor(2)]);
      }
      return byNucleus;
    });
  };
  const closureSharesAt = (position: StressPosition): ByClosure<LevelFactors> => {
    const all = levelTotals(table, position);
    const share = (closure: SyllableClosure): LevelFactors => {
      const totals = levelTotals(table, position, [closure]);
      const at = (level: number) => (totals[level] + 0.5) / (all[level] + 1);
      return [at(0), at(1), at(2)];
    };
    return forEachClosure(table, position, share);
  };
  const nucleusWeightsAt = (position: StressPosition): ByClosure<ByLevel<NucleusWeights>> => {
    const weigh = (closure: SyllableClosure): ByLevel<NucleusWeights> => {
      const totals = levelTotals(table, position, [closure]);
      const all = totals[0] + totals[1] + totals[2];
      const atLevel = (level: number): NucleusWeights => {
        const byNucleus = new Map<string, number>();
        const byNucleusProbability = new Map<string, number>();
        const levelLetter = STRESS_LEVEL_LETTERS[level] as StressLevelLetter;
        // With no syllable at this level, position and closure the table says nothing, so every nucleus keeps its weight.
        if (totals[level] > 0) {
          for (const [nucleus, counts] of Object.entries(table.nuclei[position])) {
            const levels = counts[closure];
            const count = levels?.[level] ?? 0;
            byNucleusProbability.set(nucleus, count / totals[level]);
            const seen = levels ? levels[0] + levels[1] + levels[2] : 0;
            if (!levels || seen === 0) continue;
            const ratio = (levels[level] / totals[level]) / (seen / all);
            byNucleus.set(nucleus, Math.max(ratio, MIN_NUCLEUS_WEIGHT));
          }
        }
        return {
          key: `${position} ${closure} ${levelLetter}`,
          level: levelLetter,
          byNucleus,
          byNucleusProbability,
        };
      };
      return [atLevel(0), atLevel(1), atLevel(2)];
    };
    return forEachClosure(table, position, weigh);
  };
  return {
    patterns,
    unstressedFinalOnsets: unstressedFinalOnsetWeights(table),
    finalOnsetsByContext: finalOnsetContexts(table),
    finalSchwaCodas: new Map(Object.entries(table.finalSchwaCodas ?? {})
      .map(([onset, row]) => [onset, new Map(Object.entries(row))])),
    factors: { initial: factorsAt("initial"), medial: factorsAt("medial"), final: factorsAt("final") },
    closureShares: {
      initial: closureSharesAt("initial"), medial: closureSharesAt("medial"), final: closureSharesAt("final"),
    },
    nucleusWeights: {
      initial: nucleusWeightsAt("initial"), medial: nucleusWeightsAt("medial"), final: nucleusWeightsAt("final"),
    },
  };
}

const nucleusKey = ({ nucleus }: Syllable): string =>
  nucleus.length === 1 ? nucleus[0].sound : nucleus.map(({ sound }) => sound).join(" ");

/** Draw one pattern of `factors.length` syllables, each pattern weighted by its roots times one factor per syllable. */
function drawPattern(
  model: FittedStressModel,
  factors: readonly (LevelFactors | undefined)[],
  rand: RNG,
  allowsPrimary?: (index: number) => boolean,
): DrawnStress {
  const syllableCount = factors.length;
  const all = model.patterns.get(syllableCount);
  if (!all) {
    throw new Error(`The fitted stress table has no pattern for a ${syllableCount}-syllable root`);
  }
  const patterns = allowsPrimary ? all.filter(p => allowsPrimary(p.primaryIndex)) : all;
  if (!patterns.length) throw new Error("No stress pattern permits primary stress on this root.");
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
  const weight = options[patterns.indexOf(chosen)][1];
  return { pattern: chosen.pattern, levels: chosen.levels, probability: weight / total };
}

/**
 * Draw a pattern for a root of two or more syllables from how each planned
 * syllable ends, before any sound. Calls `rand` exactly once.
 */
export function planFittedStress(
  model: FittedStressModel,
  closures: readonly SyllableClosure[],
  rand: RNG,
): PlannedStress {
  const at = (index: number) => [positionOf(index, closures.length), closures[index]] as const;
  const drawn = drawPattern(model, closures.map((_, index) => {
    const [position, closure] = at(index);
    return model.closureShares[position][closure];
  }), rand);
  return {
    ...drawn,
    nucleusWeights: drawn.levels.map((level, index) => {
      const [position, closure] = at(index);
      return model.nucleusWeights[position][closure][level];
    }),
  };
}

/** Draw among patterns that can stress the realized vowels. Calls `rand` exactly once. */
export function drawFittedStress(
  { fitted: model, nucleus }: ResolvedFittedStress,
  syllables: readonly Syllable[],
  rand: RNG,
): DrawnStress {
  const syllableCount = syllables.length;
  const ban = nucleus.stressedNucleusBan;
  const factors = syllables.map((syllable, index) =>
    model.factors[positionOf(index, syllableCount)][closureOf(syllable.coda.length, syllables[index + 1]?.onset.length)]
      .get(nucleusKey(syllable)));
  return drawPattern(model, factors, rand, ban?.length ? i => !ban.includes(syllables[i].nucleus[0].sound) : undefined);
}

/** Mark each syllable with its level's stress. */
export function markStress(syllables: Syllable[], levels: readonly number[]): void {
  for (let i = 0; i < syllables.length; i++) {
    const mark = STRESS_MARKS[levels[i]];
    if (mark) syllables[i].stress = mark;
  }
}
