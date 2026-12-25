import { isRegExp } from "./language.js";

/** Most settings are plain objects, and `isRegExp` is slow to rule them out. */
export const isPattern = (value: object): value is RegExp =>
  Object.getPrototypeOf(value) !== Object.prototype && isRegExp(value);

const frozen = new WeakSet<object>();

/** Freeze a table all the way down. Nothing can edit it then, so {@link copySettings} does not copy it. */
export function freezeSettings<T extends object>(table: T): T {
  const freeze = (value: unknown): void => {
    if (typeof value !== "object" || value === null) return;
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  };
  freeze(table);
  frozen.add(table);
  return table;
}

/**
 * Deep-copy config data, so later edits to the config cannot reach a built
 * generator. An object used in several places is still one object in the copy,
 * and inherited settings are kept. Patterns are shared, because only the
 * original instance of a `RegExp` subclass has its private state. An object
 * that `copies` already maps, or that {@link freezeSettings} froze, is not
 * copied again.
 */
export function copySettings<T>(value: T, copies = new Map<unknown, unknown>()): T {
  if (typeof value !== "object" || value === null || frozen.has(value)) return value;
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

/** What a copy holds, in order: the items, or every key and then every value. A pattern has none. */
function contents(copy: object): readonly unknown[] | undefined {
  if (Array.isArray(copy)) return copy;
  if (copy instanceof Set) return [...copy];
  if (copy instanceof Map) return [...copy.keys(), ...copy.values()];
  return isPattern(copy) ? undefined : [...Object.keys(copy), ...Object.values(copy)];
}

/**
 * Whether two copies made by {@link copySettings} hold equal settings in the
 * same order. An object used in several places has to be used in the same
 * places in both. Two patterns are equal only when they are one object.
 */
export function sameSettings(a: unknown, b: unknown, pairs = new Map<unknown, unknown>()): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (pairs.has(a) || pairs.has(b)) return pairs.get(a) === b;
  if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
  pairs.set(a, b).set(b, a);
  const [left, right] = [contents(a), contents(b)];
  return !!left && left.length === right?.length
    && left.every((item, index) => sameSettings(item, right[index], pairs));
}
