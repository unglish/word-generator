import type { RNG } from "./random.js";

/** One option, each as likely as its weight. Takes one random number. */
export default function getWeightedOption<T>(options: readonly (readonly [option: T, weight: number])[], rand: RNG): T {
  const last = options.at(-1);
  if (!last) throw new Error("getWeightedOption needs at least one option.");
  const roll = rand() * options.reduce((total, [, weight]) => total + weight, 0);
  let bound = 0;
  for (const [option, weight] of options) {
    bound += weight;
    if (roll < bound) return option;
  }
  return last[0];
}

/** True with this chance, out of 100. */
export const coinFlip = (rand: RNG, chance: number): boolean => rand() * 100 < chance;
