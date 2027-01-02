import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** Whether Node was started with this module, rather than importing it. */
export function isMain(moduleUrl: string): boolean {
  return realpathSync(process.argv[1] ?? "/") === fileURLToPath(moduleUrl);
}

export function wholeNumber(text: string, flag: string): number {
  const value = Number(text);
  if (!Number.isSafeInteger(value) || value < 1) throw new Error(`${flag} must be a positive integer.`);
  return value;
}

/** Distinct seeds of the generator's 32-bit random numbers, separated by commas. */
export function parseSeeds(text: string): number[] {
  const tokens = text.split(",").map(token => token.trim());
  if (!tokens.every(token => /^\d+$/.test(token) && Number(token) < 2 ** 32)) {
    throw new Error("Seeds must be unsigned 32-bit integers.");
  }
  const seeds = tokens.map(Number);
  if (new Set(seeds).size !== seeds.length) throw new Error("Each seed can be used only once.");
  return seeds;
}
