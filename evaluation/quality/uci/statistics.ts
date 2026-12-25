export const ARMS = ["before", "after"] as const;
export type Arm = typeof ARMS[number];
/** A percentile strictly below this counts toward the "below 10" tail. */
export const TAIL_THRESHOLD = 10;

export function median(values: readonly number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

export function share(numerator: number, denominator: number) {
  return { numerator, denominator, rate: denominator ? numerator / denominator : null };
}

export function tail(percentiles: readonly number[]) {
  return share(percentiles.filter(value => value < TAIL_THRESHOLD).length, percentiles.length);
}

export function difference(before: number | null, after: number | null): number | null {
  return before === null || after === null ? null : after - before;
}

export function range(values: ReadonlyArray<number | null>) {
  const present = values.filter((value): value is number => value !== null);
  return present.length ? { min: Math.min(...present), max: Math.max(...present), seeds: present.length } : null;
}
