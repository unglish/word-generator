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
}

export type ClusterSampler = (
  rows: readonly FittedWeightedOutcome[],
  rand: RNG,
  length?: number,
  accept?: (phones: readonly Phoneme[]) => boolean,
) => Phoneme[];

/** Compile fixed fitted rows once per engine inventory, keeping rejected rows in the draw. */
export function createClusterSampler(pool: readonly Phoneme[]): ClusterSampler {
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
    return {
      all: prepareDistribution(all, weightOf),
      byLength: new Map(Array.from(lengths, ([length, group]) => [
        length, prepareDistribution(group, weightOf),
      ])),
    };
  }

  return (rows, rand, length, accept) => {
    let table = prepared.get(rows);
    if (!table) {
      table = prepare(rows);
      prepared.set(rows, table);
    }
    const planned = (length === undefined ? undefined : table.byLength.get(length)) ?? table.all;
    if (planned.rows.length === 0) throw new Error("Fitted engine: empty weight table.");

    for (let attempt = 0; attempt < 16; attempt++) {
      const { phones } = sampleDistribution(planned, rand);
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
