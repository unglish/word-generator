import type { Affix } from "../../config/language.js";
import getWeightedOption from "../../utils/getWeightedOption.js";
import type { SuffixChoiceTrace } from "../trace.js";

/** Suffix observations in one root context. A missing suffix was never observed there. */
export type SuffixCounts = Readonly<Record<string, number>>;

/** How often roots take each suffix, by their length, stress and ending. */
export interface FittedSuffixes {
  /** Every suffixed form in the reference. */
  readonly totals: SuffixCounts;
  /** Rows by context key, from root length to the last syllable. */
  readonly contexts: Readonly<Record<string, SuffixCounts>>;
  /**
   * For each different suffix in a row, the observations it borrows from the
   * broader row before it. An ending with few suffixes relies on its own counts.
   */
  readonly priorPerSuffix: number;
  /** Suffixes a context rules out, such as -ed and -ing after "rime U ɪ v" (native). */
  readonly never?: Readonly<Record<string, readonly string[]>>;
  /**
   * Multiplies each suffix's weight, 1 if missing. Generated roots differ from
   * the reference's, so without it a suffix that suits them comes out too common.
   */
  readonly balance?: Readonly<Record<string, number>>;
}

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

function validateCounts(counts: SuffixCounts, label: string): void {
  if (!counts || typeof counts !== "object" || Array.isArray(counts)
    || !Object.values(counts).every(n => Number.isSafeInteger(n) && n >= 0) || !sum(Object.values(counts))) {
    throw new Error(`Invalid morphology.fittedSuffixes counts for ${label}`);
  }
}

export function validateFittedSuffixes(model: FittedSuffixes): void {
  if (!model || typeof model !== "object" || !(Number.isFinite(model.priorPerSuffix) && model.priorPerSuffix > 0)
    || !model.contexts || typeof model.contexts !== "object" || Array.isArray(model.contexts)) {
    throw new Error("Invalid morphology.fittedSuffixes model");
  }
  validateCounts(model.totals, "totals");
  for (const [key, row] of Object.entries(model.contexts)) {
    validateCounts(row, `"${key}"`);
    const unknown = Object.keys(row).find(suffix => !model.totals[suffix]);
    if (unknown) throw new Error(`morphology.fittedSuffixes "${key}" counts "-${unknown}", which has no total`);
  }
  for (const [key, suffixes] of Object.entries(model.never ?? {})) {
    if (!Object.hasOwn(model.contexts, key) || !Array.isArray(suffixes) || suffixes.some(suffix => model.contexts[key][suffix])) {
      throw new Error(`Invalid morphology.fittedSuffixes.never for "${key}"`);
    }
  }
  for (const [suffix, factor] of Object.entries(model.balance ?? {})) {
    if (!(Number.isFinite(factor) && factor > 0)) throw new Error(`Invalid morphology.fittedSuffixes.balance for "-${suffix}"`);
  }
}

/**
 * How much more or less often than average a suffix follows a root in these
 * contexts. Smooth from broad to specific, skipping contexts without a row.
 */
export function suffixLift(model: FittedSuffixes, contexts: readonly string[]): (suffix: string) => number {
  const all = sum(Object.values(model.totals));
  const rows = contexts.filter(key => Object.hasOwn(model.contexts, key)).map(key => model.contexts[key])
    .map(row => ({ row, size: sum(Object.values(row)), prior: model.priorPerSuffix * Object.keys(row).length }));
  const never = new Set(contexts.flatMap(key => model.never?.[key] ?? []));
  return suffix => {
    if (never.has(suffix)) return 0;
    const total = model.totals[suffix];
    // The reference says nothing about a suffix it never observed.
    if (!total) return 1;
    const overall = total / all;
    const share = rows.reduce((broader, { row, size, prior }) =>
      ((row[suffix] ?? 0) + prior * broader) / (size + prior), overall);
    return share / overall;
  };
}

const normalize = (weights: readonly number[]) => {
  const total = sum(weights);
  return weights.map(weight => weight / total);
};

/** Each hosted suffix's share before and after fitting it to the root. */
export interface SuffixShares {
  contexts: string[];
  before: number[];
  after: number[];
}

/** `drawn` holds each hosted suffix's relative chance under the plan alone. Keep it if the root rules out every one. */
export function suffixShares(model: FittedSuffixes, hosted: readonly Affix[], drawn: readonly number[],
  contexts: string[]): SuffixShares {
  const lift = suffixLift(model, contexts);
  const fitted = hosted.map(affix => affix.frequency * lift(affix.written) * (model.balance?.[affix.written] ?? 1));
  return { contexts, before: normalize(drawn), after: normalize(sum(fitted) > 0 ? fitted : drawn) };
}

/**
 * Keep the planned suffix unless the root takes it less often than the plan
 * draws it. Move only that excess to the suffixes that fall short, so most
 * words stay as planned. One uniform `roll` decides both steps.
 */
export function chooseSuffix(hosted: readonly Affix[], { contexts, before, after }: SuffixShares,
  planned: Affix, roll: number): { affix: Affix; trace: SuffixChoiceTrace } {
  const index = hosted.indexOf(planned);
  const keep = Math.min(1, after[index] / before[index]);
  const affix = roll < keep ? planned : getWeightedOption(
    hosted.map((option, i) => [option, Math.max(0, after[i] - before[i])]), () => (roll - keep) / (1 - keep));
  return { affix, trace: { planned: planned.written, selected: affix.written, contexts: [...contexts],
    before: before[index], after: after[index], keep, roll } };
}
