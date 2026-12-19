/**
 * English with the written-length band it used before the band was removed:
 * `letterLengthTargets` and the `letterLengthRelaxedAfter` schedule from #657
 * and #664. English no longer chooses roots by written length. The band is
 * still a config option, so tests of its mechanics run on this config, which
 * otherwise matches {@link englishConfig}.
 *
 * Not part of the published build (excluded in tsconfig.json).
 */
import { englishConfig } from "../config/english.js";
import type { LanguageConfig } from "../config/language.js";
import { LETTER_LENGTH_TARGETS } from "../config/weights.js";
import { createDefaultRng, createGenerator, createSeededRng } from "../index.js";
import type { Word, WordGenerationOptions } from "../types.js";

export const bandedEnglishConfig: LanguageConfig = {
  ...englishConfig,
  syllableStructure: {
    ...englishConfig.syllableStructure,
    letterLengthTargets: LETTER_LENGTH_TARGETS,
    letterLengthRelaxedAfter: {
      1: { 2: 5 },
      bare: {
        1: { 1: 0, 2: 0.2, 3: 0.2 },
        2: { 3: 3.35, 4: 2.25, 5: 1.35 },
      },
    },
  },
};

/** The generator for {@link bandedEnglishConfig}. */
export const bandedGenerator = createGenerator(bandedEnglishConfig);

/** `generateWord` on {@link bandedEnglishConfig}. */
export const generateWord = bandedGenerator.generateWord;

/** `generateWords` on {@link bandedEnglishConfig}: one RNG for every word. */
export function generateWords(count: number, options: WordGenerationOptions = {}): Word[] {
  const rand = options.rand ?? (options.seed !== undefined ? createSeededRng(options.seed) : createDefaultRng());
  return Array.from({ length: count }, () => generateWord({ ...options, rand }));
}
