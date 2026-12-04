/**
 * Default root shape planner (#555 S2 / X1 D2).
 *
 * Draws onset/coda lengths for each syllable from plan_shape, honouring fixed
 * root-edge lengths from set_constraints. Engines call it from
 * `RootEngine.planShape` with weights from their own config.
 */
import type { ClusterLimits, GenerationWeights } from "../config/language.js";
import type { GenerationMode, SyllableShapePlan } from "../types.js";
import type { RNG } from "../utils/random.js";
import getWeightedOption, { coinFlip } from "../utils/getWeightedOption.js";

const DEFAULT_PLAN_GUARD_PROBABILITY = 98;

/** Length limits shared by the planner and the root-edge samplers. */
export interface ShapeLengthLimits {
  clusterLimits?: ClusterLimits;
  maxOnsetLength: number;
  maxCodaLength: number;
}

/** Per-syllable onset and coda length weights for the shared planner. */
export interface RootShapeWeights {
  onsetLength: Pick<GenerationWeights["onsetLength"], "monosyllabic" | "followingNucleus" | "default" | "long">;
  codaLength: Pick<
    GenerationWeights["codaLength"],
    "monosyllabic" | "monosyllabicDefault" | "polysyllabicNonzero" | "zeroWeightEndOfWord" | "zeroWeightMidWord"
  >;
  /** Percent chance of steering an open boundary toward a consonant. Default 98. */
  planGuardProbability?: number;
}

/** What the shared planner reads: an engine's shape weights and the shared length limits. */
export interface ShapePlannerRuntime {
  shape: RootShapeWeights;
  limits: ShapeLengthLimits;
}

/** Root-edge length profiles sampled once per word in set_constraints. */
export interface RootEdgePolicy extends ShapeLengthLimits {
  rootInitialByMode?: GenerationWeights["onsetLength"]["rootInitialByMode"];
  rootFinalByMode?: GenerationWeights["codaLength"]["rootFinalByMode"];
  /** Reserve a consonant per medial boundary when positive. Default 98. */
  planGuardProbability?: number;
}

function maxOnsetOf(limits: ShapeLengthLimits): number {
  return limits.clusterLimits?.maxOnset ?? limits.maxOnsetLength;
}

function maxCodaOf(limits: ShapeLengthLimits): number {
  return limits.clusterLimits?.maxCoda ?? limits.maxCodaLength;
}

function getPlanGuardProbability(rt: { planGuardProbability?: number }): number {
  return rt.planGuardProbability ?? DEFAULT_PLAN_GUARD_PROBABILITY;
}

function getOnsetLengthWeights(
  rt: ShapePlannerRuntime,
  syllableCount: number,
  prevCodaLength: number,
): [number, number][] {
  const { onsetLength } = rt.shape;
  if (syllableCount === 1) return onsetLength.monosyllabic;
  if (prevCodaLength === 0) return onsetLength.followingNucleus;
  if (syllableCount >= 3 && onsetLength.long) return onsetLength.long;
  return onsetLength.default;
}

function getCodaLengthWeights(
  rt: ShapePlannerRuntime,
  syllableCount: number,
  onsetLen: number,
  isEndOfWord: boolean,
): [number, number][] {
  const { codaLength } = rt.shape;
  if (syllableCount === 1) {
    return codaLength.monosyllabic[onsetLen] ?? codaLength.monosyllabicDefault;
  }
  return [
    [
      0,
      isEndOfWord
        ? codaLength.zeroWeightEndOfWord
        : codaLength.zeroWeightMidWord,
    ],
    ...codaLength.polysyllabicNonzero,
  ];
}

function getLengthWeight(weights: [number, number][], length: number): number {
  return weights.find(([len]) => len === length)?.[1] ?? 0.0001;
}

export function sampleRootFinalCodaLength(
  rt: RootEdgePolicy,
  mode: GenerationMode,
  phones: number,
  syllables: number,
  rand: RNG,
): number | undefined {
  const profile = rt.rootFinalByMode?.[mode];
  const weights = profile?.lengths[syllables]?.[phones];
  if (!weights) return undefined;
  const rootConsonants = phones - syllables;
  const maxOnset = maxOnsetOf(rt);
  const maxCoda = maxCodaOf(rt);
  const otherSlots = maxOnset * syllables + maxCoda * (syllables - 1);
  const options: [number, number][] = [];
  for (const [length, weight] of weights) {
    if (length >= rootConsonants - otherSlots && length <= maxCoda) options.push([length, weight]);
  }
  return options.length ? getWeightedOption(options, rand) : undefined;
}

export function sampleRootInitialOnsetLength(
  rt: RootEdgePolicy,
  mode: GenerationMode,
  phones: number,
  syllables: number,
  finalCodaLength: number | undefined,
  rand: RNG,
): number | undefined {
  if (finalCodaLength === undefined || syllables === 1) return undefined;
  const profile = rt.rootInitialByMode?.[mode];
  const weights = profile?.[syllables]?.[phones]?.[finalCodaLength];
  if (!weights) return undefined;

  const maxOnset = maxOnsetOf(rt);
  const maxCoda = maxCodaOf(rt);
  const remainingConsonants = phones - syllables - finalCodaLength;
  const medialBoundaries = syllables - 1;
  const medialCapacity = medialBoundaries * (maxOnset + maxCoda);
  // Reserve a consonant per medial boundary when the hiatus guard is enabled.
  const medialMinimum = getPlanGuardProbability(rt) > 0 ? medialBoundaries : 0;
  const options: [number, number][] = [];
  for (const [length, weight] of weights) {
    const medial = remainingConsonants - length;
    if (length <= maxOnset && medial >= medialMinimum && medial <= medialCapacity) {
      options.push([length, weight]);
    }
  }
  return options.length ? getWeightedOption(options, rand) : undefined;
}

export interface RootEdgeLengths {
  initialOnsetLength: number | undefined;
  finalCodaLength: number | undefined;
}

function sampleConsonantPlan(
  rt: ShapePlannerRuntime,
  syllableCount: number,
  rand: RNG,
  { initialOnsetLength, finalCodaLength }: RootEdgeLengths,
): SyllableShapePlan[] {
  const plan: SyllableShapePlan[] = [];
  let prevCodaLength = 0;

  for (let i = 0; i < syllableCount; i++) {
    const isEndOfWord = i === syllableCount - 1;
    const onsetWeights = getOnsetLengthWeights(
      rt,
      syllableCount,
      prevCodaLength,
    );
    const onsetLength = i === 0 && initialOnsetLength !== undefined
      ? initialOnsetLength
      : getWeightedOption(onsetWeights, rand);
    const codaWeights = getCodaLengthWeights(
      rt,
      syllableCount,
      onsetLength,
      isEndOfWord,
    );
    const codaLength = isEndOfWord && finalCodaLength !== undefined
      ? finalCodaLength
      : getWeightedOption(codaWeights, rand);
    plan.push({ onsetLength, codaLength });
    prevCodaLength = codaLength;
  }

  return plan;
}

function tweakConsonantPlanToBudget(
  rt: ShapePlannerRuntime,
  plan: SyllableShapePlan[],
  targetConsonants: number,
  rand: RNG,
  { initialOnsetLength, finalCodaLength }: RootEdgeLengths,
): SyllableShapePlan[] {
  const adjusted = plan.map((s) => ({ ...s }));
  const syllableCount = adjusted.length;
  const canAdjustOnset = (index: number) => index !== 0 || initialOnsetLength === undefined;
  const canAdjustCoda = (index: number) => index !== syllableCount - 1 || finalCodaLength === undefined;
  const maxOnset =
    maxOnsetOf(rt.limits);
  const maxCoda =
    maxCodaOf(rt.limits);
  const createsHiatus = (
    index: number,
    position: "onset" | "coda",
    nextLen: number,
  ): boolean => {
    if (position === "onset") {
      if (index === 0) return false;
      return adjusted[index - 1].codaLength === 0 && nextLen === 0;
    }
    if (index >= adjusted.length - 1) return false;
    return nextLen === 0 && adjusted[index + 1].onsetLength === 0;
  };
  const planGuardProbability = getPlanGuardProbability(rt.shape);
  const shouldBlockHiatusMutation = (wouldCreateHiatus: boolean): boolean => {
    if (!wouldCreateHiatus) return false;
    if (initialOnsetLength !== undefined && planGuardProbability > 0) return true;
    return coinFlip(rand, planGuardProbability);
  };

  let total = adjusted.reduce(
    (sum, s) => sum + s.onsetLength + s.codaLength,
    0,
  );

  while (total < targetConsonants) {
    const candidates: Array<{
      syllableIndex: number;
      position: "onset" | "coda";
      weight: number;
    }> = [];

    for (let i = 0; i < syllableCount; i++) {
      const isEndOfWord = i === syllableCount - 1;
      const prevCodaLength = i === 0 ? 0 : adjusted[i - 1].codaLength;
      const onsetWeights = getOnsetLengthWeights(
        rt,
        syllableCount,
        prevCodaLength,
      );
      const codaWeights = getCodaLengthWeights(
        rt,
        syllableCount,
        adjusted[i].onsetLength,
        isEndOfWord,
      );

      if (canAdjustOnset(i) && adjusted[i].onsetLength < maxOnset) {
        const next = adjusted[i].onsetLength + 1;
        candidates.push({
          syllableIndex: i,
          position: "onset",
          weight: getLengthWeight(onsetWeights, next),
        });
      }
      if (canAdjustCoda(i) && adjusted[i].codaLength < maxCoda) {
        const next = adjusted[i].codaLength + 1;
        candidates.push({
          syllableIndex: i,
          position: "coda",
          weight: getLengthWeight(codaWeights, next),
        });
      }
    }

    if (candidates.length === 0) break;
    const picked = getWeightedOption(
      candidates.map((c) => [c, c.weight]),
      rand,
    );
    adjusted[picked.syllableIndex][
      picked.position === "onset" ? "onsetLength" : "codaLength"
    ]++;
    total++;
  }

  while (total > targetConsonants) {
    const candidates: Array<{
      syllableIndex: number;
      position: "onset" | "coda";
      weight: number;
    }> = [];

    for (let i = 0; i < syllableCount; i++) {
      const isEndOfWord = i === syllableCount - 1;
      const prevCodaLength = i === 0 ? 0 : adjusted[i - 1].codaLength;
      const onsetWeights = getOnsetLengthWeights(
        rt,
        syllableCount,
        prevCodaLength,
      );
      const codaWeights = getCodaLengthWeights(
        rt,
        syllableCount,
        adjusted[i].onsetLength,
        isEndOfWord,
      );

      if (canAdjustOnset(i) && adjusted[i].onsetLength > 0) {
        const curr = adjusted[i].onsetLength;
        const next = curr - 1;
        if (!shouldBlockHiatusMutation(createsHiatus(i, "onset", next))) {
          candidates.push({
            syllableIndex: i,
            position: "onset",
            weight: 1 / getLengthWeight(onsetWeights, curr),
          });
        }
      }
      if (canAdjustCoda(i) && adjusted[i].codaLength > 0) {
        const curr = adjusted[i].codaLength;
        const next = curr - 1;
        if (!shouldBlockHiatusMutation(createsHiatus(i, "coda", next))) {
          candidates.push({
            syllableIndex: i,
            position: "coda",
            weight: 1 / getLengthWeight(codaWeights, curr),
          });
        }
      }
    }

    if (candidates.length === 0) break;
    const picked = getWeightedOption(
      candidates.map((c) => [c, c.weight]),
      rand,
    );
    adjusted[picked.syllableIndex][
      picked.position === "onset" ? "onsetLength" : "codaLength"
    ]--;
    total--;
  }

  return adjusted;
}

export function distributePhonemes(
  rt: ShapePlannerRuntime,
  targetPhonemes: number,
  syllableCount: number,
  rand: RNG,
  edges: RootEdgeLengths,
): SyllableShapePlan[] {
  const maxOnset =
    maxOnsetOf(rt.limits);
  const maxCoda =
    maxCodaOf(rt.limits);
  const maxConsonants = syllableCount * (maxOnset + maxCoda);

  const rawTargetConsonants = targetPhonemes - syllableCount;
  const targetConsonants = Math.max(
    0,
    Math.min(rawTargetConsonants, maxConsonants),
  );

  const plan = sampleConsonantPlan(rt, syllableCount, rand, edges);
  const consonants = plan.reduce(
    (sum, s) => sum + s.onsetLength + s.codaLength,
    0,
  );
  if (consonants === targetConsonants) return plan;
  return tweakConsonantPlanToBudget(rt, plan, targetConsonants, rand, edges);
}

