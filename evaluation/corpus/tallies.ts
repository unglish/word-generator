/** Counts by key, and counts by two keys, for the table builders. */
export type Tally = Map<string, number>;
export type Tallies = Map<string, Tally>;

export const compare = (a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0;

export const sum = (counts: Iterable<number>): number => [...counts].reduce((total, count) => total + count, 0);

export function bump(tally: Tally, key: string, count = 1): void {
  tally.set(key, (tally.get(key) ?? 0) + count);
}

/** The value a map holds for a key, added first if it is missing. */
export function ensure<K, V>(map: Map<K, V>, key: K, empty: () => V): V {
  const held = map.get(key) ?? empty();
  map.set(key, held);
  return held;
}

export const bumpIn = (tallies: Tallies, row: string, key: string): void => bump(ensure(tallies, row, () => new Map()), key);

/** Entries in key order. */
export const byKey = <T>(map: ReadonlyMap<string, T>): [string, T][] => [...map].sort(([a], [b]) => compare(a, b));

/** Entries with the largest count first, and equal counts in key order. */
export const byCount = (tally: ReadonlyMap<string, number>): [string, number][] =>
  [...tally].sort(([a, x], [b, y]) => y - x || compare(a, b));

/** A record of rows in key order, each row formatted by `format`. */
export const rows = <T, R>(map: ReadonlyMap<string, T>, format: (row: T) => R): Record<string, R> =>
  Object.fromEntries(byKey(map).map(([key, row]) => [key, format(row)]));
