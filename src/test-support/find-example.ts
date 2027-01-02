/**
 * Finds example words by property. Tests must not tie a seed to a word, because any
 * change to how a stage draws can give that seed another word. The golden fixtures
 * alone record exact output.
 */
import { generateWord } from "../index.js";
import type { Word, WordGenerationOptions } from "../types.js";

export interface SeedSearch {
  /** Names the property in the failure message, such as "a b before a final y". */
  property: string;
  /** How many seeds to try: a few times the gap you expect. */
  limit: number;
  firstSeed?: number;
}

export interface ExampleSearch extends SeedSearch {
  /** The default English generator if left out. */
  generator?: { generateWord(options?: WordGenerationOptions): Word };
  options?: Omit<WordGenerationOptions, "seed" | "rand" | "trace">;
}

export interface Example {
  seed: number;
  word: Word;
  /** Options that make `word` again. */
  options: WordGenerationOptions & { seed: number; trace: true };
}

/** The first result of `probe` over consecutive seeds. Throws if there is none, which means the property became rare or impossible. */
export function searchSeeds<T>({ property, limit, firstSeed = 0 }: SeedSearch, probe: (seed: number) => T | undefined): T {
  for (let seed = firstSeed; seed < firstSeed + limit; seed++) {
    const found = probe(seed);
    if (found !== undefined) return found;
  }
  throw new Error(`No example of ${property} in ${limit} words from seed ${firstSeed}. Find out why before you raise the limit.`);
}

/** The first traced word that satisfies `predicate`. */
export function findExample(predicate: (word: Word) => boolean, { generator = { generateWord }, ...search }: ExampleSearch): Example {
  return searchSeeds(search, (seed) => {
    const options = { ...search.options, seed, trace: true as const };
    const word = generator.generateWord(options);
    return predicate(word) ? { seed, word, options } : undefined;
  });
}
