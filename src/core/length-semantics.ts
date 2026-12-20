export interface PhonemeTargetBounds {
  minRoot: number;
  maxRoot: number;
}

export interface AttemptScore {
  phonemeDistance: number;
  total: number;
}

/** The most syllables `options.syllableCount` may ask a root to have. */
export const MAX_FORCED_SYLLABLE_COUNT = 7;

export const ROOT_ATTEMPT_CRITERIA = {
  maxAttempts: 20,
} as const;

export interface AttemptAssessment {
  acceptedBy: "exact" | null;
  failed: { phonemeTarget: boolean };
}

export function computePhonemeTargetBounds(
  forcedRootSyllableCount: number | undefined,
  maxOnsetLength: number,
  maxCodaLength: number,
): PhonemeTargetBounds {
  const minRoot = forcedRootSyllableCount ?? 1;
  const maxRoot = forcedRootSyllableCount
    ? forcedRootSyllableCount + forcedRootSyllableCount * (maxOnsetLength + maxCodaLength) + 1
    : Infinity;
  return { minRoot, maxRoot };
}

/** The sampled target belongs to the root; affix costs do not enter it. */
export function resolveRootPhonemeTarget(sampledRootTarget: number, bounds: PhonemeTargetBounds): number {
  return Math.max(bounds.minRoot, Math.min(sampledRootTarget, bounds.maxRoot));
}

function phonemeScore(phonemeDistance: number): number {
  return phonemeDistance * 2;
}

export function scoreGenerationAttempt(generatedPhonemes: number, targetPhonemes: number): AttemptScore {
  const phonemeDistance = Math.abs(generatedPhonemes - targetPhonemes);
  return { phonemeDistance, total: phonemeScore(phonemeDistance) };
}

/**
 * True when an attempt misses the phoneme target and cannot beat the best score
 * seen so far, so it need not be spelled.
 */
export function isDecidedRejection(phonemeDistance: number, bestScore: number): boolean {
  return phonemeDistance > 0 && phonemeScore(phonemeDistance) >= bestScore;
}

export function assessAttempt(score: AttemptScore): AttemptAssessment {
  const exact = score.phonemeDistance === 0;
  return {
    acceptedBy: exact ? "exact" : null,
    failed: { phonemeTarget: !exact },
  };
}
