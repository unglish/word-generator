import type { Phoneme } from "../../types.js";
import type { RNG } from "../../utils/random.js";
import type { FittedWeightedOutcome } from "./fitted-data.js";

function clusterSounds(outcome: string): readonly string[] {
  return outcome === "" ? [] : outcome.split(" ");
}

function buildPhoneMap(pool: readonly Phoneme[]): Map<string, Phoneme> {
  const bySound = new Map<string, Phoneme>();
  for (const phone of pool) {
    if (!bySound.has(phone.sound)) bySound.set(phone.sound, phone);
  }
  return bySound;
}

function resolveSounds(
  sounds: readonly string[],
  bySound: ReadonlyMap<string, Phoneme>,
): Phoneme[] | undefined {
  const phones: Phoneme[] = [];
  for (const sound of sounds) {
    const phone = bySound.get(sound);
    if (!phone) return undefined;
    phones.push(phone);
  }
  return phones;
}

/** Resolve space-separated outcomes against the first inventory entry for each sound. */
export function createClusterResolver(pool: readonly Phoneme[]) {
  const bySound = buildPhoneMap(pool);
  return (outcome: string) => resolveSounds(clusterSounds(outcome), bySound);
}

export interface WeightedDistribution<T> {
  readonly rows: readonly T[];
  readonly cumulative: Float64Array;
  readonly ordered: boolean;
}

export function prepareDistribution<T>(
  rows: readonly T[],
  weightOf: (row: T) => number,
): WeightedDistribution<T> {
  const cumulative = new Float64Array(rows.length);
  let total = 0;
  let ordered = true;
  for (let i = 0; i < rows.length; i++) {
    const weight = weightOf(rows[i]);
    total += weight;
    cumulative[i] = total;
    if (!(weight >= 0)) ordered = false;
  }
  return { rows, cumulative, ordered };
}

export function sampleDistribution<T>(distribution: WeightedDistribution<T>, rand: RNG): T {
  const { rows, cumulative, ordered } = distribution;
  const last = rows.length - 1;
  const roll = rand() * cumulative[last];
  if (!ordered) {
    const index = cumulative.findIndex(weight => roll < weight);
    return rows[index === -1 ? last : index];
  }
  let first = 0;
  let end = last;
  while (first < end) {
    const middle = (first + end) >>> 1;
    if (roll < cumulative[middle]) end = middle;
    else first = middle + 1;
  }
  return rows[first];
}

interface ClusterRow {
  readonly phones: readonly Phoneme[] | undefined;
  readonly weight: number;
}

interface PreparedClusters {
  readonly all: WeightedDistribution<ClusterRow>;
  readonly byLength: Map<number, WeightedDistribution<ClusterRow>>;
  readonly reweightedSingles?: WeightedDistribution<ClusterRow>;
  byContext?: WeakMap<ReadonlyMap<string, number>, WeightedDistribution<ClusterRow>>;
}

/**
 * Normalize the new weights to the old total to keep as many seeds as
 * possible on the same phone. Each row keeps the overlap
 * of its old and new weights at the start of its old roll interval. Fill the
 * freed space with the extra weight other rows need, in model order. The draw
 * still takes one random number and the original rows still govern fallbacks.
 */
export function redistributeWeights<T>(rows: [T, number][], adjusted: readonly number[]): [T, number][] {
  const total = rows.reduce((sum, [, weight]) => sum + weight, 0);
  const scale = total / adjusted.reduce((sum, weight) => sum + weight, 0);
  const extra = rows.map(([value, weight], i) => ({ value, weight: adjusted[i] * scale - weight }))
    .filter(row => row.weight > 0);
  const intervals: [T, number][] = [];
  let next = 0;
  for (const [i, [value, weight]] of rows.entries()) {
    const kept = Math.min(weight, adjusted[i] * scale);
    intervals.push([value, kept]);
    let remaining = weight - kept;
    while (remaining > 0 && next < extra.length) {
      const recipient = extra[next];
      const moved = Math.min(remaining, recipient.weight);
      intervals.push([recipient.value, moved]);
      remaining -= moved;
      recipient.weight -= moved;
      if (recipient.weight === 0) next++;
    }
  }
  return intervals;
}

/** Smooth counts for available choices with 32 observations at the base probabilities. */
export function blendPhoneCounts(weights: readonly number[], observed: readonly number[]): readonly number[] {
  const seen = observed.reduce((sum, count) => sum + count, 0);
  if (!seen) return weights;
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const mix = seen / (seen + 32);
  return weights.map((weight, i) => weight * (1 - mix) + total * mix * observed[i] / seen);
}

function reweightSingles(
  rows: readonly ClusterRow[],
  factors?: ReadonlyMap<string, number>,
  counts?: ReadonlyMap<string, number>,
): WeightedDistribution<ClusterRow> {
  const base = rows.map(({ phones, weight }) => weight * (factors?.get(phones?.[0].sound ?? "") ?? 1));
  const adjusted = counts
    ? blendPhoneCounts(base, rows.map(({ phones }) => counts.get(phones?.[0].sound ?? "") ?? 0))
    : base;
  const intervals = redistributeWeights(rows.map(({ phones, weight }) => [phones, weight]), adjusted);
  return prepareDistribution(intervals.map(([phones, weight]) => ({ phones, weight })), row => row.weight);
}

export type ClusterSampler = (
  rows: readonly FittedWeightedOutcome[],
  rand: RNG,
  length?: number,
  accept?: (phones: readonly Phoneme[]) => boolean,
  singleCounts?: ReadonlyMap<string, number>,
) => Phoneme[];

/** Compile fixed fitted rows once per engine inventory, keeping rejected rows in the draw. */
export function createClusterSampler(pool: readonly Phoneme[], singleFactors?: ReadonlyMap<string, number>): ClusterSampler {
  const bySound = buildPhoneMap(pool);
  const resolvedOutcomes = new Map<string, { length: number; phones: readonly Phoneme[] | undefined }>();
  const prepared = new WeakMap<readonly FittedWeightedOutcome[], PreparedClusters>();

  function resolveOutcome(outcome: string) {
    let entry = resolvedOutcomes.get(outcome);
    if (!entry) {
      const sounds = clusterSounds(outcome);
      entry = { length: sounds.length, phones: resolveSounds(sounds, bySound) };
      resolvedOutcomes.set(outcome, entry);
    }
    return entry;
  }

  function prepare(rows: readonly FittedWeightedOutcome[]): PreparedClusters {
    const all: ClusterRow[] = [];
    const lengths = new Map<number, ClusterRow[]>();
    for (const { outcome, weight } of rows) {
      const { length, phones } = resolveOutcome(outcome);
      const row = { phones, weight };
      all.push(row);
      let group = lengths.get(length);
      if (!group) {
        group = [];
        lengths.set(length, group);
      }
      group.push(row);
    }
    const weightOf = (row: ClusterRow) => row.weight;
    const singles = lengths.get(1);
    return {
      all: prepareDistribution(all, weightOf),
      reweightedSingles: singles && singleFactors?.size ? reweightSingles(singles, singleFactors) : undefined,
      byLength: new Map(Array.from(lengths, ([length, group]) => [
        length, prepareDistribution(group, weightOf),
      ])),
    };
  }

  return (rows, rand, length, accept, singleCounts) => {
    let table = prepared.get(rows);
    if (!table) {
      table = prepare(rows);
      prepared.set(rows, table);
    }
    const planned = (length === undefined ? undefined : table.byLength.get(length)) ?? table.all;
    if (planned.rows.length === 0) throw new Error("Fitted engine: empty weight table.");

    let draw = length === 1 && table.reweightedSingles ? table.reweightedSingles : planned;
    if (length === 1 && singleCounts?.size && table.byLength.has(1)) {
      // Each immutable count row identifies one preceding phone and planned coda shape.
      const cache = table.byContext ??= new WeakMap();
      let adjusted = cache.get(singleCounts);
      if (!adjusted) {
        adjusted = reweightSingles(planned.rows, singleFactors, singleCounts);
        cache.set(singleCounts, adjusted);
      }
      draw = adjusted;
    }
    for (let attempt = 0; attempt < 16; attempt++) {
      const { phones } = sampleDistribution(draw, rand);
      if (phones && (!accept || accept(phones))) return phones.slice();
    }
    // Keep deterministic fallbacks in model order. Try nonempty unplanned rows
    // before a legal singleton or a final empty fallback.
    for (const { phones } of planned.rows) {
      if (phones && (!accept || accept(phones))) return phones.slice();
    }
    for (const { phones } of table.all.rows) {
      if (!phones || phones.length === 0) continue;
      if (!accept || accept(phones)) return phones.slice();
    }
    for (const phone of pool) {
      const singleton = [phone];
      if (!accept || accept(singleton)) return singleton;
    }
    if (!accept || accept([])) return [];
    if (pool.length === 0) throw new Error("Fitted engine: empty phoneme pool.");
    throw new Error("Fitted engine: no cluster satisfies variety constraints.");
  };
}
