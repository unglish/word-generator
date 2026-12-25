import { lexiconReference } from "./lexicon-reference.js";

/**
 * Configuration constants for word generation weights and probabilities.
 *
 * These were previously inline magic numbers in generate.ts.
 * Each constant documents what it controls so future tuning is straightforward.
 */

// ---------------------------------------------------------------------------
// Sonority bonuses
// ---------------------------------------------------------------------------

/** Sonority bonus applied to voiced phonemes. */
export const VOICED_BONUS = 0.5;

/** Sonority bonus applied to tense phonemes. */
export const TENSE_BONUS = 0.25;

// ---------------------------------------------------------------------------
// Onset length weights
// ---------------------------------------------------------------------------

/** Onset length weights for monosyllabic words. CMU: only ~4% have no onset. */
export const ONSET_LENGTH_MONOSYLLABIC: [number, number][] = [
  [0, 5],
  [1, 100],
  [2, 200],
  [3, 150],
];

/** Onset length weights for polysyllabic words (following a nucleus with no coda). */
export const ONSET_LENGTH_FOLLOWING_NUCLEUS: [number, number][] = [
  [0, 0],
  [1, 675],
  [2, 125],
  [3, 80],
];

/** Onset length weights for polysyllabic words (default). */
export const ONSET_LENGTH_DEFAULT: [number, number][] = [
  [0, 30],
  [1, 675],
  [2, 125],
  [3, 80],
];

/** Onset length weights for longer words (4+ syllables). More empty onsets to match CMU. */
export const ONSET_LENGTH_LONG: [number, number][] = [
  [0, 150],
  [1, 675],
  [2, 60],
  [3, 20],
];

// ---------------------------------------------------------------------------
// Coda length weights
// ---------------------------------------------------------------------------

/** Coda length weights for monosyllabic words, keyed by onset length. CMU: ~6% have no coda. */
export const CODA_LENGTH_MONOSYLLABIC: Record<number, [number, number][]> = {
  0: [[0, 10], [1, 100], [2, 200], [3, 150]],
  1: [[0, 20], [1, 150], [2, 150], [3, 100]],
  2: [[0, 15], [1, 200], [2, 100], [3, 50]],
  3: [[0, 30], [1, 300], [2, 50], [3, 20]],
};

/** Coda length weights for monosyllabic words with onset length >= 4 (fallback). */
export const CODA_LENGTH_MONOSYLLABIC_DEFAULT: [number, number][] = [
  [0, 150],
  [1, 200],
  [2, 30],
  [3, 10],
];

/** Coda length weight for the zero-length option in polysyllabic words (end of word). */
export const CODA_ZERO_WEIGHT_END_OF_WORD = 1200;

/**
 * Coda length weight for the zero-length option in polysyllabic words (mid word).
 * Aligned with audited English roots where ~78.6% of stressed and ~92.4% of
 * unstressed medial syllables are open (#640 ST4).
 */
export const CODA_ZERO_WEIGHT_MID_WORD = 18000;

/** Coda length weights for polysyllabic words (non-zero lengths). */
export const CODA_LENGTH_POLYSYLLABIC_NONZERO: [number, number][] = [
  [1, 3000],
  [2, 900],
  [3, 100],
];

// ---------------------------------------------------------------------------
// Syllable boundary adjustment
// ---------------------------------------------------------------------------

/** Chance (out of 100) to drop a coda phoneme when sonority equals the following onset. */
export const EQUAL_SONORITY_DROP_CHANCE = 90;
/** Chance (out of 100) to drop a coda phoneme when coda sonority rises toward a consonant onset. */
export const RISING_CODA_BOUNDARY_DROP_CHANCE = 25;

// ---------------------------------------------------------------------------
// Top-down phoneme-length targets
// ---------------------------------------------------------------------------

/** Joint root weights that give finished words the syllable counts of ordinary English words. */
export const PHONEME_TO_SYLLABLE_WEIGHTS_LEXICON: Record<number, [number, number][]> =
  Object.fromEntries(Object.entries(lexiconReference.rootLengths).map(([phones, syllables]) => [
    Number(phones),
    Object.entries(syllables).map(([count, weight]) => [Number(count), weight]),
  ]));

export const PHONEME_LENGTH_WEIGHTS_LEXICON: [number, number][] =
  Object.entries(PHONEME_TO_SYLLABLE_WEIGHTS_LEXICON).map(([phones, syllables]) => [
    Number(phones),
    syllables.reduce((total, [, weight]) => total + weight, 0),
  ]);
