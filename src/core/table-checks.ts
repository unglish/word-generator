/** Checks on tables that a config supplies. A table can come from JSON, where its type proves nothing. */
export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const isWeight = (value: unknown): boolean => typeof value === "number" && value >= 0 && value < Infinity;

/** Counts by name. */
export const isCounts = (value: unknown): boolean => isRecord(value) && Object.values(value).every(isWeight);

/** Check every entry of a list or a record, and name the first bad one. */
export function checkEntries(entries: unknown, path: string, isValid: (entry: unknown) => boolean): void {
  if (typeof entries !== "object" || entries === null) throw new Error(`${path} must be a table`);
  const bad = Object.keys(entries).find((key) => !isValid(entries[key as keyof typeof entries]));
  if (bad !== undefined) throw new Error(`Invalid ${path}["${bad}"]`);
}
