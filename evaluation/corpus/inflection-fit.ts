import { INFLECTION_PRIOR_COUNT } from "../../src/core/morphology/inflection-model.js";
import type { FittedInflections, TargetTransfer } from "../../src/core/morphology/inflections.js";
import type { Observation } from "./inflection-reference.js";

/** A rime has a local odds correction and a share of the group's log-odds shift. */
export interface OddsAdjustment {
  correction: number;
  weight: number;
}

export const finalOnly: OddsAdjustment = { correction: 1, weight: 1 };

/**
 * A fixed fraction of generated suffixes can take part in this choice. Match
 * the dictionary's target share among ALL suffixed forms at that coverage.
 * Keep the existing smoothed odds for variation within a rime.
 */
export function rimeAdjustment(counts: readonly number[], total: number, coverage: number, prior: number): OddsAdjustment {
  const [targets, alternatives] = counts;
  const expectedAlternatives = Math.max(0, total * coverage - targets);
  const smoothing = INFLECTION_PRIOR_COUNT * (1 - prior);
  const correction = (alternatives + smoothing) / (expectedAlternatives + smoothing);

  // Heuristic for the prototype. A well-sampled rime already near the
  // intended rate has little room for a group-wide shift. Add one vote to
  // each side so a zero count never makes an ending impossible.
  const rate = (targets + 1) / (targets + expectedAlternatives + 2);
  const variance = rate * (1 - rate);
  const noise = Math.sqrt(variance / (total + 1));
  const excess = Math.max(0, Math.abs(rate - prior) - noise);
  const backoff = INFLECTION_PRIOR_COUNT / (INFLECTION_PRIOR_COUNT + total);
  // Allow scarce rimes to borrow the group shift. Taper near either
  // probability extreme and never exceed the final-only adjustment.
  const weight = Math.min(1, 4 * variance * (4 * excess + 2 * backoff ** 2));
  return { correction, weight };
}

const SYLLABLE_THRESHOLD = 2 * INFLECTION_PRIOR_COUNT;
// Four pooled observations performed best in the prototype's grouped
// pronunciation folds. Heavier smoothing hid differences between onsets.
const OTHER_ONSET_PRIOR_COUNT = 4;

// In five pronunciation folds, eight gave the lowest held-out log loss
// among powers of two from 1 to 128 for supported rimes with only -s.
const S_ONLY_PRIOR_COUNT = 8;

/** Cap the odds multiplier for a supported rime without ruling out exceptions. */
export function sOnlyOddsLimit([targets, alternatives]: readonly number[]): number | undefined {
  if (targets !== 0 || !alternatives) return;
  return Number((S_ONLY_PRIOR_COUNT / (S_ONLY_PRIOR_COUNT + alternatives)).toFixed(6));
}

/** Taper the shared shift without changing the correction for other suffixes. */
function taperShift(parent: OddsAdjustment, counts: readonly number[], threshold: number): OddsAdjustment | undefined {
  const support = counts[0] + counts[1];
  if (support <= threshold) return;
  return { correction: parent.correction, weight: parent.weight * threshold / support };
}

// A guaranteed extra syllable gets the largest length adjustment. Once the
// rime outweighs its prior, protect its own estimate (e.g. secondary /eɪt/).
export function lengthAdjustment(rime: OddsAdjustment, counts: readonly number[]): OddsAdjustment {
  return taperShift(rime, counts, INFLECTION_PRIOR_COUNT) ?? rime;
}

export function syllableAdjustment(rime: OddsAdjustment, counts: readonly number[]): OddsAdjustment | undefined {
  return taperShift(rime, counts, SYLLABLE_THRESHOLD);
}

function smoothedOdds(targets: number, alternatives: number, rate: number, priorCount: number): number {
  return (targets + priorCount * rate) / (alternatives + priorCount * (1 - rate));
}

/**
 * If smoothing towards the remaining onsets moves a syllable further from
 * its observed count, retain some of the unsplit rime's prediction. Use
 * the sampler's prior strength so more local evidence reduces its influence.
 */
function blendOnsetOdds(localOdds: number, rimeOdds: number, targets: number, support: number, expectedChoices: number): number {
  const local = localOdds / (1 + localOdds);
  const rime = rimeOdds / (1 + rimeOdds);
  const error = (rate: number) => Math.abs(rate * expectedChoices - targets);
  if (error(local) <= error(rime)) return localOdds;
  const rate = (support * local + INFLECTION_PRIOR_COUNT * rime) / (support + INFLECTION_PRIOR_COUNT);
  return rate / (1 - rate);
}

/**
 * A single syllable can supply most of a rime's observations (e.g. /ʃən/
 * within /ən/). Keep its own calibration, but estimate the other onsets
 * together when they have enough independent evidence.
 */
export function splitRimeCalibration(rime: string, syllables: ReadonlyMap<string, number>,
  counts: FittedInflections["counts"], coverage: number, rimeMultiplier: number) {
  const [targets, alternatives] = counts[rime];
  const support = targets + alternatives;
  const majority = [...syllables.keys()].find(key => {
    const pair = counts[key];
    return pair && pair[0] + pair[1] > support / 2;
  });
  if (!majority) return;
  const [majorityTargets, majorityAlternatives] = counts[majority];
  const remaining = support - majorityTargets - majorityAlternatives;
  if (remaining <= SYLLABLE_THRESHOLD) return;

  // One vote on each side keeps both odds finite. Estimate the sampler's
  // smoothed odds at the pooled rime rate. Correct them once, leaving any
  // variation from root length and the final sound in the sampler.
  const pooled = (targets + 1) / (support + 2);
  const other = (targets - majorityTargets + 1) / (remaining + 2);
  function multiplier(localTargets: number, localAlternatives: number, total: number): number {
    const fittedOdds = smoothedOdds(localTargets, localAlternatives, pooled, INFLECTION_PRIOR_COUNT);
    const expectedChoices = total * coverage;
    const expectedAlternatives = Math.max(0, expectedChoices - localTargets);
    const desiredOdds = smoothedOdds(localTargets, expectedAlternatives, other, OTHER_ONSET_PRIOR_COUNT);
    const odds = blendOnsetOdds(desiredOdds, fittedOdds * rimeMultiplier, localTargets,
      localTargets + localAlternatives, expectedChoices);
    return odds / fittedOdds;
  }
  const bySyllable = new Map<string, number>();
  for (const [key, total] of syllables) {
    const pair = counts[key];
    if (key !== majority && pair) bySyllable.set(key, multiplier(pair[0], pair[1], total));
  }
  return { byRime: multiplier(0, 0, 0), bySyllable };
}

export interface CalibrationSample {
  probability: number;
  adjustment: OddsAdjustment;
}

export function adjustedOdds({ correction, weight }: OddsAdjustment, shift: number): number {
  return correction * Math.exp(weight * shift);
}

function probabilityAt(sample: CalibrationSample, shift: number): number {
  const scaled = sample.probability * adjustedOdds(sample.adjustment, shift);
  return scaled / (scaled + (1 - sample.probability));
}

function solveShift(samples: readonly CalibrationSample[], prior: number, residual: (shift: number) => number): number {
  if (!samples.length || !(prior > 0 && prior < 1) || samples.some(({ probability, adjustment }) =>
    !(probability > 0 && probability < 1) || !(adjustment.weight > 0 && adjustment.weight <= 1) ||
    !(adjustment.correction > 0 && Number.isFinite(adjustment.correction)))) {
    throw new Error("Invalid inflection calibration sample");
  }
  // Bound the search so an impossible fit cannot produce a runaway multiplier.
  let low = -32;
  let high = 32;
  if (residual(low) > 0 || residual(high) < 0) throw new Error("Cannot balance inflection odds");
  for (let i = 0; i < 48; i++) {
    const mid = (low + high) / 2;
    if (residual(mid) < 0) low = mid;
    else high = mid;
  }
  return (high + low) / 2;
}

/** Solve for the shared log-odds shift after applying each rime's correction. */
export function calibrateShift(samples: readonly CalibrationSample[], prior: number): number {
  return solveShift(samples, prior, shift =>
    samples.reduce((sum, sample) => sum + probabilityAt(sample, shift), 0) / samples.length - prior);
}

export interface LengthCalibration extends CalibrationSample {
  /** Expected syllables added by a target instead of the alternative. */
  cost: number;
  /** Keep an existing calibration fixed while accounting for its syllable cost. */
  fixedShift?: number;
}

/** Give a partial cost less influence than a guaranteed change in length. */
export function lengthShift(cost: number, shift: number): number {
  return cost * Math.abs(cost) * shift;
}

// A shared length correction can overwhelm a sparse ending when switching
// always adds a syllable. Limit that contribution, retaining the local odds.
const MAX_LENGTH_SHIFT = Math.log(1.5);

export function boundedShift(shift: number): number {
  return Math.max(-MAX_LENGTH_SHIFT, Math.min(MAX_LENGTH_SHIFT, shift));
}

/** Estimate the lost syllables only when the bound improves the local fit. */
export function savedSyllables(samples: readonly CalibrationSample[], shift: number,
  targets: number, expectedChoices: number): number {
  if (!samples.length || shift <= MAX_LENGTH_SHIFT) return 0;
  let full = 0, limited = 0;
  for (const sample of samples) {
    const { weight } = sample.adjustment;
    full += probabilityAt(sample, shift);
    limited += probabilityAt(sample, boundedShift(weight * shift) / weight);
  }
  const error = (sum: number) => Math.abs(targets - expectedChoices * sum / samples.length);
  return error(limited) < error(full) ? full - limited : 0;
}

/** Only where -ing is longer than -ed can this transfer restore lost syllables. */
export function lengthTransfer(lost: number, availableEd: number): TargetTransfer | undefined {
  if (lost <= 0 || availableEd <= 0) return;
  return { from: "ed", to: "ing", probability: Math.min(0.5, lost / availableEd) };
}

// In five pronunciation folds, 64 prior observations gave the lowest
// held-out log loss for the split by final sound and stress.
const TARGET_SPLIT_PRIOR_COUNT = 64;

/** Where both targets add a syllable, estimate their split independently of word length. */
export function fitEqualLengthTransfers(rows: readonly Observation[], finals: ReadonlySet<string>,
  ingShare: number): Record<string, TargetTransfer> {
  const counts = new Map<string, { ed: number; ing: number }>();
  for (const { ending, contexts } of rows) {
    if (ending === "s") continue;
    const final = contexts.find(key => finals.has(key));
    if (!final) continue;
    const pair = counts.get(final) ?? { ed: 0, ing: 0 };
    pair[ending]++;
    counts.set(final, pair);
  }
  const transfers: Record<string, TargetTransfer> = {};
  for (const [final, { ed, ing }] of counts) {
    // Shrink toward the configured split, then express the difference
    // as a fraction of the source suffix's weight within the pair.
    const total = ed + ing;
    const delta = (ing - total * ingShare) / (total + TARGET_SPLIT_PRIOR_COUNT);
    if (delta === 0) continue;
    transfers[final] = delta > 0
      ? { from: "ed", to: "ing", probability: delta / (1 - ingShare) }
      : { from: "ing", to: "ed", probability: -delta / ingShare };
  }
  return transfers;
}

/**
 * Match the expected number of syllables added by the original plan. A
 * negative cost reverses both the shift and the contribution to the sum,
 * so the residual is still monotone.
 */
export function calibrateLength(samples: readonly LengthCalibration[], prior: number): number {
  if (!samples.some(sample => sample.fixedShift === undefined && sample.cost !== 0) ||
    samples.some(({ cost, fixedShift }) => !Number.isFinite(cost) ||
      (fixedShift !== undefined && !Number.isFinite(fixedShift)))) {
    throw new Error("Invalid inflection length calibration sample");
  }
  return solveShift(samples, prior, shift => samples.reduce((sum, sample) => {
    const local = sample.fixedShift ?? lengthShift(sample.cost, shift);
    return sum + sample.cost * (probabilityAt(sample, local) - prior);
  }, 0));
}
