export const ARMS = ["before", "after"] as const;
export type Arm = typeof ARMS[number];
export type ByArm<T> = Record<Arm, T>;
export type Measure = number | null;

/** A percentile strictly below this counts toward the "below 10" tail. */
const TAIL_THRESHOLD = 10;

export function median(values: readonly number[]): Measure {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

export const share = (numerator: number, denominator: number) =>
  ({ numerator, denominator, rate: denominator ? numerator / denominator : null });
export type Share = ReturnType<typeof share>;

/** The middle of some percentiles, and how many are in the tail. Words without peers have none. */
export function percentiles(values: readonly Measure[]) {
  const ranked = values.filter(value => value !== null);
  return { median: median(ranked), below10: share(ranked.filter(value => value < TAIL_THRESHOLD).length, ranked.length) };
}

export const difference = (before: Measure, after: Measure): Measure => before === null || after === null ? null : after - before;

/** The spread of one measure over the seeds that have it. */
export function spread(values: readonly Measure[]) {
  const present = values.filter(value => value !== null);
  if (!present.length) return null;
  const mean = present.reduce((sum, value) => sum + value, 0) / present.length;
  return { min: Math.min(...present), max: Math.max(...present), mean, seeds: present.length };
}
export type Spread = ReturnType<typeof spread>;
