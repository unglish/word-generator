/** Config objects may reject reads of absent keys. Inherited settings are valid. */
export function optionalSetting<T extends object, K extends keyof T>(settings: T, key: K): T[K] | undefined {
  return key in settings ? settings[key] : undefined;
}
