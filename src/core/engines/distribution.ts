/** Weighted choices prepared for many draws. */
import type { Weights } from "../../config/language.js";
import type { RNG } from "../../utils/random.js";

export interface Distribution<T> {
  readonly values: readonly T[];
  readonly cumulative: Float64Array;
}

export const sum = (numbers: readonly number[]): number => numbers.reduce((total, n) => total + n, 0);

export function distribution<T>(weights: Weights<T>): Distribution<T> {
  const cumulative = new Float64Array(weights.length);
  let total = 0;
  for (const [i, [, weight]] of weights.entries()) cumulative[i] = total += weight;
  return { values: weights.map(([value]) => value), cumulative };
}

/** Takes one random number. */
export function draw<T>({ values, cumulative }: Distribution<T>, rand: RNG): T {
  let end = values.length - 1;
  const roll = rand() * cumulative[end];
  let first = 0;
  while (first < end) {
    const middle = (first + end) >>> 1;
    if (roll < cumulative[middle]) end = middle;
    else first = middle + 1;
  }
  return values[first];
}

const MAX_TRIES = 16;

/** Draw again until a value is accepted, then settle for the first one that is. */
export function drawAccepted<T>(choices: Distribution<T>, rand: RNG, accept: (value: T) => boolean): T | undefined {
  for (let tries = 0; tries < MAX_TRIES; tries++) {
    const value = draw(choices, rand);
    if (accept(value)) return value;
  }
  return choices.values.find(accept);
}

/** Smooth counts with 32 observations at the base weights. */
export function blendCounts(weights: readonly number[], counts: readonly number[]): readonly number[] {
  const seen = sum(counts);
  if (!seen) return weights;
  const total = sum(weights);
  const mix = seen / (seen + 32);
  return weights.map((weight, i) => weight * (1 - mix) + total * mix * counts[i] / seen);
}

/**
 * Give each row a new weight but keep as many seeds as possible on the same row.
 * A row that shrinks keeps the start of its old interval and hands the rest to
 * the rows that grow, in order.
 */
export function reweight<T>(rows: Weights<T>, adjusted: readonly number[]): Weights<T> {
  const scale = sum(rows.map(([, weight]) => weight)) / sum(adjusted);
  const growing = rows.map(([value, weight], i) => ({ value, missing: adjusted[i] * scale - weight })).filter(({ missing }) => missing > 0);
  return rows.flatMap(([value, weight], i) => {
    const kept = Math.min(weight, adjusted[i] * scale);
    const intervals: [T, number][] = [[value, kept]];
    for (let spare = weight - kept; spare > 0 && growing.length;) {
      const [next] = growing;
      const moved = Math.min(spare, next.missing);
      intervals.push([next.value, moved]);
      spare -= moved;
      next.missing -= moved;
      if (next.missing === 0) growing.shift();
    }
    return intervals;
  });
}
