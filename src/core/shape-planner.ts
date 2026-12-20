/**
 * Default root shape planner. Draws onset/coda lengths for each syllable from
 * plan_shape, honouring fixed root-edge lengths from set_constraints.
 */
import type { ClusterLimits, GenerationWeights } from "../config/language.js";
import type { SyllableShapePlan } from "../types.js";
import type { RNG } from "../utils/random.js";
import getWeightedOption, { coinFlip } from "../utils/getWeightedOption.js";

const DEFAULT_PLAN_GUARD_PROBABILITY = 98;

export interface ShapeLengthLimits {
  clusterLimits?: ClusterLimits;
  maxOnsetLength: number;
  maxCodaLength: number;
}

export interface RootShapeWeights {
  onsetLength: Pick<GenerationWeights["onsetLength"], "monosyllabic" | "followingNucleus" | "default" | "long">;
  codaLength: Pick<
    GenerationWeights["codaLength"],
    "monosyllabic" | "monosyllabicDefault" | "polysyllabicNonzero" | "zeroWeightEndOfWord" | "zeroWeightMidWord"
  >;
  planGuardProbability?: number;
}

export interface ShapePlannerRuntime {
  shape: RootShapeWeights;
  limits: ShapeLengthLimits;
}

export interface RootEdgePolicy extends ShapeLengthLimits {
  rootInitial?: GenerationWeights["onsetLength"]["rootInitial"];
  rootFinal?: GenerationWeights["codaLength"]["rootFinal"];
  planGuardProbability?: number;
}

export interface RootEdgeLengths {
  initialOnsetLength: number | undefined;
  finalCodaLength: number | undefined;
}

const maxOnsetOf = (limits: ShapeLengthLimits): number => limits.clusterLimits?.maxOnset ?? limits.maxOnsetLength;
const maxCodaOf = (limits: ShapeLengthLimits): number => limits.clusterLimits?.maxCoda ?? limits.maxCodaLength;
const guardProbOf = (rt: { planGuardProbability?: number }): number =>
  rt.planGuardProbability ?? DEFAULT_PLAN_GUARD_PROBABILITY;

function getOnsetLengthWeights(rt: ShapePlannerRuntime, syllableCount: number, prevCodaLength: number): [number, number][] {
  const { onsetLength } = rt.shape;
  if (syllableCount === 1) return onsetLength.monosyllabic;
  if (prevCodaLength === 0) return onsetLength.followingNucleus;
  return syllableCount >= 3 && onsetLength.long ? onsetLength.long : onsetLength.default;
}

function getCodaLengthWeights(
  rt: ShapePlannerRuntime,
  syllableCount: number,
  onsetLen: number,
  isEndOfWord: boolean,
): [number, number][] {
  const { codaLength } = rt.shape;
  if (syllableCount === 1) return codaLength.monosyllabic[onsetLen] ?? codaLength.monosyllabicDefault;
  return [[0, isEndOfWord ? codaLength.zeroWeightEndOfWord : codaLength.zeroWeightMidWord], ...codaLength.polysyllabicNonzero];
}

const getLengthWeight = (weights: [number, number][], length: number): number =>
  weights.find(([len]) => len === length)?.[1] ?? 0.0001;

export function sampleRootFinalCodaLength(rt: RootEdgePolicy, phones: number, syllables: number, rand: RNG): number | undefined {
  const weights = rt.rootFinal?.lengths[syllables]?.[phones];
  if (!weights) return undefined;
  const maxCoda = maxCodaOf(rt);
  const otherSlots = maxOnsetOf(rt) * syllables + maxCoda * (syllables - 1);
  const minLength = phones - syllables - otherSlots;
  const options: [number, number][] = weights.filter(([len]) => len >= minLength && len <= maxCoda).map(([l, w]) => [l, w]);
  return options.length ? getWeightedOption(options, rand) : undefined;
}

export function sampleRootInitialOnsetLength(
  rt: RootEdgePolicy,
  phones: number,
  syllables: number,
  finalCodaLength: number | undefined,
  rand: RNG,
): number | undefined {
  if (finalCodaLength === undefined || syllables === 1) return undefined;
  const weights = rt.rootInitial?.[syllables]?.[phones]?.[finalCodaLength];
  if (!weights) return undefined;
  const maxOnset = maxOnsetOf(rt);
  const remaining = phones - syllables - finalCodaLength;
  const medialBoundaries = syllables - 1;
  const medialCapacity = medialBoundaries * (maxOnset + maxCodaOf(rt));
  const medialMinimum = guardProbOf(rt) > 0 ? medialBoundaries : 0;
  const options: [number, number][] = weights
    .filter(([len]) => {
      const medial = remaining - len;
      return len <= maxOnset && medial >= medialMinimum && medial <= medialCapacity;
    })
    .map(([l, w]) => [l, w]);
  return options.length ? getWeightedOption(options, rand) : undefined;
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
    const isEnd = i === syllableCount - 1;
    const onsetLength = i === 0 && initialOnsetLength !== undefined
      ? initialOnsetLength
      : getWeightedOption(getOnsetLengthWeights(rt, syllableCount, prevCodaLength), rand);
    const codaLength = isEnd && finalCodaLength !== undefined
      ? finalCodaLength
      : getWeightedOption(getCodaLengthWeights(rt, syllableCount, onsetLength, isEnd), rand);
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
  const maxOnset = maxOnsetOf(rt.limits);
  const maxCoda = maxCodaOf(rt.limits);
  const planGuardProbability = guardProbOf(rt.shape);
  const createsHiatus = (i: number, pos: "onset" | "coda", nextLen: number): boolean =>
    pos === "onset"
      ? i > 0 && adjusted[i - 1].codaLength === 0 && nextLen === 0
      : i < syllableCount - 1 && nextLen === 0 && adjusted[i + 1].onsetLength === 0;
  const blockHiatus = (wouldCreate: boolean): boolean =>
    wouldCreate && ((initialOnsetLength !== undefined && planGuardProbability > 0) || coinFlip(rand, planGuardProbability));

  let total = adjusted.reduce((sum, s) => sum + s.onsetLength + s.codaLength, 0);
  for (const delta of [1, -1] as const) {
    while (delta > 0 ? total < targetConsonants : total > targetConsonants) {
      const candidates: Array<{ syllableIndex: number; position: "onset" | "coda"; weight: number }> = [];
      for (let i = 0; i < syllableCount; i++) {
        const prevCoda = i === 0 ? 0 : adjusted[i - 1].codaLength;
        const onsetWeights = getOnsetLengthWeights(rt, syllableCount, prevCoda);
        const codaWeights = getCodaLengthWeights(rt, syllableCount, adjusted[i].onsetLength, i === syllableCount - 1);
        const onset = adjusted[i].onsetLength;
        const coda = adjusted[i].codaLength;
        if ((i !== 0 || initialOnsetLength === undefined) && (delta > 0 ? onset < maxOnset : onset > 0)) {
          if (delta > 0 || !blockHiatus(createsHiatus(i, "onset", onset - 1))) {
            candidates.push({
              syllableIndex: i,
              position: "onset",
              weight: delta > 0 ? getLengthWeight(onsetWeights, onset + 1) : 1 / getLengthWeight(onsetWeights, onset),
            });
          }
        }
        if ((i !== syllableCount - 1 || finalCodaLength === undefined) && (delta > 0 ? coda < maxCoda : coda > 0)) {
          if (delta > 0 || !blockHiatus(createsHiatus(i, "coda", coda - 1))) {
            candidates.push({
              syllableIndex: i,
              position: "coda",
              weight: delta > 0 ? getLengthWeight(codaWeights, coda + 1) : 1 / getLengthWeight(codaWeights, coda),
            });
          }
        }
      }
      if (!candidates.length) break;
      const picked = getWeightedOption(candidates.map((c) => [c, c.weight]), rand);
      adjusted[picked.syllableIndex][picked.position === "onset" ? "onsetLength" : "codaLength"] += delta;
      total += delta;
    }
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
  const maxConsonants = syllableCount * (maxOnsetOf(rt.limits) + maxCodaOf(rt.limits));
  const targetConsonants = Math.max(0, Math.min(targetPhonemes - syllableCount, maxConsonants));
  const plan = sampleConsonantPlan(rt, syllableCount, rand, edges);
  const consonants = plan.reduce((sum, s) => sum + s.onsetLength + s.codaLength, 0);
  return consonants === targetConsonants
    ? plan
    : tweakConsonantPlanToBudget(rt, plan, targetConsonants, rand, edges);
}
