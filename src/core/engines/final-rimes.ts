/**
 * Root-final rimes conditioned on root length.
 *
 * `rimeByPosStress["final:*"]` pools every root of two or more syllables, but
 * endings differ by length: "ayt" and "eyez" close far more three-syllable roots
 * (*celebrate*, *memorize*) than two-syllable ones. The per-length counts are
 * thin, so each length is smoothed with the pooled shares.
 */
import { codaLengthIndex, type CodaLengthCounts } from "../fitted-stress-data.js";
import {
  rootLengthClass,
  type FittedEngineTables,
  type FittedStressLetter,
  type FittedWeightedOutcome,
  type RootLengthClass,
} from "./fitted-data.js";

/** Smooth each length's rimes of one stress and coda length with this many syllables at the pooled shares. */
export const PRIOR_FINAL_RIME_SYLLABLES = 512;

type VowelFactors = ReadonlyMap<string, number>;

const STRESSES: readonly FittedStressLetter[] = ["P", "S", "U"];
const NO_FACTORS: VowelFactors = new Map();

export interface FinalRimes {
  readonly length: RootLengthClass;
  /** The model with this length's `final:*` rows in place of the pooled ones. */
  readonly model: FittedEngineTables;
  /** P(vowel | stress, coda length, root length) / P(vowel | stress, coda length), by vowel. */
  vowelFactors(stress: FittedStressLetter, codaLength: number): VowelFactors;
}

const bucketOf = ({ outcome }: FittedWeightedOutcome) => codaLengthIndex(outcome.split(" ").length - 1);

function bucketTotals(rows: readonly FittedWeightedOutcome[]): CodaLengthCounts {
  const totals: [number, number, number] = [0, 0, 0];
  for (const row of rows) totals[bucketOf(row)] += row.weight;
  return totals;
}

function vowelShares(rows: readonly FittedWeightedOutcome[]): Map<string, number>[] {
  const totals = bucketTotals(rows);
  const shares = totals.map(() => new Map<string, number>());
  for (const row of rows) {
    const bucket = bucketOf(row);
    const vowel = row.outcome.split(" ", 1)[0];
    shares[bucket].set(vowel, (shares[bucket].get(vowel) ?? 0) + row.weight / totals[bucket]);
  }
  return shares;
}

/** Add {@link PRIOR_FINAL_RIME_SYLLABLES} at the pooled shares to one length's counts, coda length by coda length. */
export function smoothFinalRimes(
  pooled: readonly FittedWeightedOutcome[],
  counts: Readonly<Record<string, number>>,
): FittedWeightedOutcome[] {
  const totals = bucketTotals(pooled);
  return pooled.map(row => ({
    outcome: row.outcome,
    weight: (counts[row.outcome] ?? 0) + PRIOR_FINAL_RIME_SYLLABLES * row.weight / totals[bucketOf(row)],
  }));
}

function buildFinalRimes(
  model: FittedEngineTables,
  length: RootLengthClass,
  counts: Readonly<Partial<Record<FittedStressLetter, Readonly<Record<string, number>>>>>,
): FinalRimes {
  const rimeByPosStress = { ...model.rimeByPosStress };
  const factors: Partial<Record<FittedStressLetter, VowelFactors[]>> = {};
  for (const stress of STRESSES) {
    const key = `final:${stress}`;
    const pooled = model.rimeByPosStress[key];
    const own = counts[stress];
    if (!pooled?.length || !own) continue;
    const smoothed = smoothFinalRimes(pooled, own);
    const base = vowelShares(pooled);
    rimeByPosStress[key] = smoothed;
    factors[stress] = vowelShares(smoothed).map((shares, bucket) =>
      new Map([...shares].map(([vowel, share]) => [vowel, share / base[bucket].get(vowel)!])));
  }
  return {
    length,
    model: { ...model, rimeByPosStress },
    vowelFactors: (stress, codaLength) => factors[stress]?.[codaLengthIndex(codaLength)] ?? NO_FACTORS,
  };
}

/**
 * Look up the root-final rimes for a root of `syllables` syllables, building each
 * length once. A model without per-length counts has none, and keeps its pooled rows.
 */
export function createFinalRimes(model: FittedEngineTables): (syllables: number) => FinalRimes | undefined {
  const built = new Map<RootLengthClass, FinalRimes>();
  return syllables => {
    const length = rootLengthClass(syllables);
    const counts = length && model.finalRimesByLength?.[length];
    if (!counts) return undefined;
    let rimes = built.get(length);
    if (!rimes) built.set(length, rimes = buildFinalRimes(model, length, counts));
    return rimes;
  };
}
