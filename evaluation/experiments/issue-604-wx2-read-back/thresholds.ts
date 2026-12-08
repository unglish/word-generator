import type { Scores } from "./reader.js";

/**
 * The recommended read-back flag: a word is misread when the weakest unit on
 * its intended path has a local ratio below these values. The ratio is the
 * reader's probability for the intended sounds of that letter group, in that
 * place, over its probability for the group's best reading. Consonant and
 * vowel units take separate thresholds because English vowel letters are far
 * more ambiguous. README.md says how they were chosen.
 */
export const READ_BACK = { consonant: 0.02, vowel: 0.001 } as const;

/** Thresholds for the score forms that were compared and not chosen. */
export const COMPARED = { weakestAll: 0.01, posterior: 0.01, ser: 0.2 } as const;

export const FLAGS = {
  readBack: (s: Scores) => s.weakestConsonant < READ_BACK.consonant || s.weakestVowel < READ_BACK.vowel,
  consonant: (s: Scores) => s.weakestConsonant < READ_BACK.consonant,
  vowel: (s: Scores) => s.weakestVowel < READ_BACK.vowel,
  weakestAll: (s: Scores) => s.weakest < COMPARED.weakestAll,
  posterior: (s: Scores) => s.posterior < COMPARED.posterior,
  ser: (s: Scores) => s.ser >= COMPARED.ser,
  notExact: (s: Scores) => !s.exact,
} as const;
export type FlagName = keyof typeof FLAGS;

export const FLAG_LABELS: Record<FlagName, string> = {
  readBack: `read-back (consonant < ${READ_BACK.consonant} or vowel < ${READ_BACK.vowel})`,
  consonant: `consonant unit < ${READ_BACK.consonant}`,
  vowel: `vowel unit < ${READ_BACK.vowel}`,
  weakestAll: `any unit < ${COMPARED.weakestAll}`,
  posterior: `posterior < ${COMPARED.posterior}`,
  ser: `SER ≥ ${COMPARED.ser}`,
  notExact: "best reading ≠ intended",
};
