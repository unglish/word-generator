import { isRegExp } from "./language.js";

/** Most settings are plain objects, and `isRegExp` is slow to rule them out. */
export const isPattern = (value: object): value is RegExp =>
  Object.getPrototypeOf(value) !== Object.prototype && isRegExp(value);

/**
 * Deep-copy config data, so later edits to the config cannot reach a built
 * generator. An object used in several places is still one object in the copy,
 * and inherited settings are kept. Patterns are shared, because only the
 * original instance of a `RegExp` subclass has its private state. An object
 * that `copies` already maps is not copied again.
 */
export function copySettings<T>(value: T, copies = new Map<unknown, unknown>()): T {
  if (typeof value !== "object" || value === null) return value;
  if (copies.has(value)) return copies.get(value) as T;
  if (Array.isArray(value)) {
    const copy: unknown[] = [];
    copies.set(value, copy);
    for (const item of value) copy.push(copySettings(item, copies));
    return copy as T;
  }
  if (value instanceof Map) {
    const copy = new Map<unknown, unknown>();
    copies.set(value, copy);
    for (const [key, item] of value) {
      copy.set(copySettings(key, copies), copySettings(item, copies));
    }
    return copy as T;
  }
  if (isPattern(value)) return value;
  const copy: Partial<T> = {};
  copies.set(value, copy);
  for (const key in value) copy[key] = copySettings(value[key], copies);
  return copy as T;
}
