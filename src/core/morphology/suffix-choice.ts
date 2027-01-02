/** Chooses a root's suffix by its length, stress and ending, from how dictionary roots take suffixes. */
import type { Affix } from "../../config/language.js";
import type { Syllable } from "../../types.js";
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
  readonly balance?: SuffixCounts;
}

/** The keys of a root's rows, from broad to narrow. Roots of two syllables and longer ones also have rime and syllable keys of their own. */
export function suffixContexts(length: number, { onset, nucleus, coda, stress }: Record<"onset" | "nucleus" | "coda", readonly string[]> & Pick<Syllable, "stress">): string[] {
  const size = Math.min(5, length);
  const level = length === 1 ? "M" : stress === "ˈ" ? "P" : stress ? "S" : "U";
  const rime = [...nucleus, ...coda];
  const byLength = (kind: string, sounds: readonly string[]) => [
    `${kind} ${level} ${sounds.join(" ")}`, ...(length > 1 ? [`${kind} ${length === 2 ? "2" : "3+"} ${level} ${sounds.join(" ")}`] : []),
  ];
  return [
    `length ${size}`, `stress ${size} ${level}`, `final ${level} ${rime.at(-1)}`,
    ...byLength("rime", rime), ...byLength("syllable", [...onset, ...rime]),
  ];
}

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

/** How much more or less often than average a suffix follows a root in these contexts. */
export function suffixLift({ totals, contexts: rows, priorPerSuffix, never = {} }: FittedSuffixes, contexts: readonly string[]): (suffix: string) => number {
  const all = sum(Object.values(totals));
  const known = contexts.flatMap((key) => Object.hasOwn(rows, key) ? [rows[key]] : [])
    .map((row) => ({ row, size: sum(Object.values(row)), prior: priorPerSuffix * Object.keys(row).length }));
  return (suffix) => {
    if (contexts.some((key) => never[key]?.includes(suffix))) return 0;
    const overall = (totals[suffix] ?? 0) / all;
    // The reference says nothing about a suffix it never observed.
    return overall ? known.reduce((broader, { row, size, prior }) => ((row[suffix] ?? 0) + prior * broader) / (size + prior), overall) / overall : 1;
  };
}

/** Each suffix that the root can host, with its share under the plan alone and after fitting it to the root. */
export type SuffixShares = readonly { readonly affix: Affix; readonly before: number; readonly after: number }[];

/** `planned` holds each hosted suffix's relative chance under the plan. Keep it if the root rules out every one. */
export function suffixShares(model: FittedSuffixes, hosted: readonly Affix[], planned: readonly number[], contexts: readonly string[]): SuffixShares {
  const lift = suffixLift(model, contexts);
  const fitted = hosted.map(({ frequency, written }) => frequency * lift(written) * (model.balance?.[written] ?? 1));
  const wanted = sum(fitted) > 0 ? fitted : planned;
  return hosted.map((affix, i) => ({ affix, before: planned[i] / sum(planned), after: wanted[i] / sum(wanted) }));
}

/**
 * Keep the planned suffix unless the root takes it less often than the plan
 * draws it. Move only that excess to the suffixes that fall short, so most
 * words stay as planned. One uniform `roll` decides both steps.
 */
export function chooseSuffix(shares: SuffixShares, planned: Affix, roll: number): Omit<SuffixChoiceTrace, "contexts"> & { affix: Affix } {
  const { before, after } = shares.find(({ affix }) => affix === planned) ?? { before: 1, after: 1 };
  const keep = Math.min(1, after / before);
  const affix = roll < keep ? planned
    : getWeightedOption(shares.map((option) => [option.affix, Math.max(0, option.after - option.before)]), () => (roll - keep) / (1 - keep));
  return { affix, planned: planned.written, selected: affix.written, before, after };
}
