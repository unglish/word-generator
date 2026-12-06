/**
 * Reads an optional setting. Inherited settings and getters are valid. A config
 * that throws when asked for an absent key has omitted the setting.
 */
export function optionalSetting<T extends object, K extends keyof T>(settings: T, key: K): T[K] | undefined {
  try {
    return settings[key];
  } catch (error) {
    if (key in settings) throw error;
    return undefined;
  }
}

/** An optional setting is either omitted (`undefined`) or a settings object. */
export function assertOptionalObjectSetting<T extends object, K extends keyof T>(
  settings: T,
  key: K,
  label: string,
): void {
  const value: unknown = optionalSetting(settings, key);
  if (value === undefined) return;
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`${label} must be an object or omitted`);
  }
}
