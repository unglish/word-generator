/** Empty or zero everything reachable from a config, in place. */
export function wreck(value: unknown, seen = new Set<unknown>()): void {
  if (typeof value !== "object" || value === null || value instanceof RegExp || seen.has(value)) return;
  seen.add(value);
  if (value instanceof Map) {
    for (const item of value.values()) wreck(item, seen);
    value.clear();
    return;
  }
  for (const [key, item] of Object.entries(value)) {
    wreck(item, seen);
    Reflect.set(value, key, typeof item === "number" ? 0 : undefined);
  }
  if (Array.isArray(value)) Reflect.set(value, "length", 0);
}
