/**
 * English with the `legacy` writer, for tests of its spelling mechanics
 * (#604 W6). English's default writer is `fitted-pair-trigram`; a test that
 * only makes sense for `legacy` pins it here, through `legacyEnglishConfig`,
 * until `legacy` is deleted.
 *
 * `generateWord` and `generateWords` mirror the public functions of the same
 * names on this config: `generateWords` shares one RNG across its words.
 *
 * Not part of the published build (excluded in tsconfig.json).
 */
import { legacyEnglishConfig } from "../config/english.js";
import { createDefaultRng, createGenerator, createSeededRng } from "../index.js";
import type { Word, WordGenerationOptions } from "../types.js";

export { legacyEnglishConfig };

/** The `legacy` writer's English generator. */
export const legacyGenerator = createGenerator(legacyEnglishConfig);

/** `generateWord` on {@link legacyEnglishConfig}. */
export const generateWord = legacyGenerator.generateWord;

/** `generateWords` on {@link legacyEnglishConfig}: one RNG for every word. */
export function generateWords(count: number, options: WordGenerationOptions = {}): Word[] {
  const rand = options.rand ?? (options.seed !== undefined ? createSeededRng(options.seed) : createDefaultRng());
  return Array.from({ length: count }, () => generateWord({ ...options, rand }));
}
