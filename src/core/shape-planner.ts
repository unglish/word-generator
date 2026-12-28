/**
 * Default root shape planner. Draws onset/coda lengths for each syllable from
 * plan_shape, honouring fixed root-edge lengths from set_constraints.
 */
import type { GenerationWeights, RootVowelPairs } from "../config/language.js";
import type { RootSection } from "./config-sections.js";
import type { SyllableRootEngine } from "./root-engine.js";
import type { SyllableShapePlan } from "../types.js";
import type { RNG } from "../utils/random.js";
import getWeightedOption, { coinFlip } from "../utils/getWeightedOption.js";

const DEFAULT_PLAN_GUARD_PROBABILITY = 98;

export interface ShapeLengthLimits {
  maxOnsetLength: number;
  maxCodaLength: number;
}

export interface RootShapeWeights {
  initialOnset: "default" | "followingNucleus";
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
  vowelPairs?: RootVowelPairs;
}

export interface RootEdgeLengths {
  initialOnsetLength: number | undefined;
  finalCodaLength: number | undefined;
  /** Syllables planned to open with a vowel straight after the previous syllable's vowel. */
  vowelPairs?: readonly number[];
}

const guardProbOf = (rt: { planGuardProbability?: number }): number =>
  rt.planGuardProbability ?? DEFAULT_PLAN_GUARD_PROBABILITY;

function getOnsetLengthWeights(rt: ShapePlannerRuntime, syllableCount: number, prevCodaLength: number | undefined): [number, number][] {
  const { onsetLength } = rt.shape;
  if (syllableCount === 1) return onsetLength.monosyllabic;
  if (prevCodaLength === undefined) return onsetLength[rt.shape.initialOnset];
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
  const maxCoda = rt.maxCodaLength;
  const otherSlots = rt.maxOnsetLength * syllables + maxCoda * (syllables - 1);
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
  const maxOnset = rt.maxOnsetLength;
  const remaining = phones - syllables - finalCodaLength;
  const medialBoundaries = syllables - 1;
  const medialCapacity = medialBoundaries * (maxOnset + rt.maxCodaLength);
  const medialMinimum = !rt.vowelPairs && guardProbOf(rt) > 0 ? medialBoundaries : 0;
  const options: [number, number][] = weights
    .filter(([len]) => {
      const medial = remaining - len;
      return len <= maxOnset && medial >= medialMinimum && medial <= medialCapacity;
    })
    .map(([l, w]) => [l, w]);
  return options.length ? getWeightedOption(options, rand) : undefined;
}

/**
 * Draw which vowels directly follow another, from roots with the same syllable
 * count and the same number of consonants between the first and last vowels.
 * Calls `rand` only when there is a choice.
 */
export function sampleVowelPairs(
  rt: RootEdgePolicy,
  phones: number,
  syllables: number,
  { initialOnsetLength, finalCodaLength }: RootEdgeLengths,
  rand: RNG,
): readonly number[] {
  if (initialOnsetLength === undefined || finalCodaLength === undefined) return [];
  const medial = phones - syllables - initialOnsetLength - finalCodaLength;
  const capacity = rt.maxOnsetLength + rt.maxCodaLength;
  const options = Object.entries(rt.vowelPairs?.[syllables]?.[medial] ?? {})
    .map(([pattern, count]): [number[], number] => [pattern ? pattern.split(",").map(Number) : [], count])
    .filter(([pairs]) => medial <= (syllables - 1 - pairs.length) * capacity);
  if (options.length < 2) return options[0]?.[0] ?? [];
  return getWeightedOption(options, rand);
}

/** The length the root's edges or a planned vowel pair already set for syllable `i`, if any. */
function fixedOnsetLength(i: number, { initialOnsetLength, vowelPairs }: RootEdgeLengths): number | undefined {
  return i === 0 ? initialOnsetLength : vowelPairs?.includes(i) ? 0 : undefined;
}

function fixedCodaLength(
  i: number, syllableCount: number, { finalCodaLength, vowelPairs }: RootEdgeLengths,
): number | undefined {
  return i === syllableCount - 1 ? finalCodaLength : vowelPairs?.includes(i + 1) ? 0 : undefined;
}

function sampleConsonantPlan(
  rt: ShapePlannerRuntime,
  syllableCount: number,
  rand: RNG,
  edges: RootEdgeLengths,
): SyllableShapePlan[] {
  const plan: SyllableShapePlan[] = [];
  for (let i = 0; i < syllableCount; i++) {
    const isEnd = i === syllableCount - 1;
    const onsetLength = fixedOnsetLength(i, edges)
      ?? getWeightedOption(getOnsetLengthWeights(rt, syllableCount, plan[i - 1]?.codaLength), rand);
    const codaLength = fixedCodaLength(i, syllableCount, edges)
      ?? getWeightedOption(getCodaLengthWeights(rt, syllableCount, onsetLength, isEnd), rand);
    plan.push({ onsetLength, codaLength });
  }
  return plan;
}

function tweakConsonantPlanToBudget(
  rt: ShapePlannerRuntime,
  plan: SyllableShapePlan[],
  targetConsonants: number,
  rand: RNG,
  edges: RootEdgeLengths,
): SyllableShapePlan[] {
  const adjusted = plan.map((s) => ({ ...s }));
  const syllableCount = adjusted.length;
  const maxOnset = rt.limits.maxOnsetLength;
  const maxCoda = rt.limits.maxCodaLength;
  const planGuardProbability = guardProbOf(rt.shape);
  const createsHiatus = (i: number, pos: "onset" | "coda", nextLen: number): boolean =>
    pos === "onset"
      ? i > 0 && adjusted[i - 1].codaLength === 0 && nextLen === 0
      : i < syllableCount - 1 && nextLen === 0 && adjusted[i + 1].onsetLength === 0;
  const blockHiatus = (wouldCreate: boolean): boolean =>
    wouldCreate && ((edges.initialOnsetLength !== undefined && planGuardProbability > 0) || coinFlip(rand, planGuardProbability));

  let total = adjusted.reduce((sum, s) => sum + s.onsetLength + s.codaLength, 0);
  for (const delta of [1, -1] as const) {
    while (delta > 0 ? total < targetConsonants : total > targetConsonants) {
      const candidates: Array<{ syllableIndex: number; position: "onset" | "coda"; weight: number }> = [];
      for (let i = 0; i < syllableCount; i++) {
        const prevCoda = adjusted[i - 1]?.codaLength;
        const onsetWeights = getOnsetLengthWeights(rt, syllableCount, prevCoda);
        const codaWeights = getCodaLengthWeights(rt, syllableCount, adjusted[i].onsetLength, i === syllableCount - 1);
        const onset = adjusted[i].onsetLength;
        const coda = adjusted[i].codaLength;
        if (fixedOnsetLength(i, edges) === undefined && (delta > 0 ? onset < maxOnset : onset > 0)) {
          if (delta > 0 || !blockHiatus(createsHiatus(i, "onset", onset - 1))) {
            candidates.push({
              syllableIndex: i,
              position: "onset",
              weight: delta > 0 ? getLengthWeight(onsetWeights, onset + 1) : 1 / getLengthWeight(onsetWeights, onset),
            });
          }
        }
        if (fixedCodaLength(i, syllableCount, edges) === undefined && (delta > 0 ? coda < maxCoda : coda > 0)) {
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
  const maxConsonants = syllableCount * (rt.limits.maxOnsetLength + rt.limits.maxCodaLength);
  const targetConsonants = Math.max(0, Math.min(targetPhonemes - syllableCount, maxConsonants));
  const plan = sampleConsonantPlan(rt, syllableCount, rand, edges);
  const consonants = plan.reduce((sum, s) => sum + s.onsetLength + s.codaLength, 0);
  return consonants === targetConsonants
    ? plan
    : tweakConsonantPlanToBudget(rt, plan, targetConsonants, rand, edges);
}

/** Length targets are soft. An impossible target cannot license a zero-weight cluster length. */
function lengths(weights: [number, number][], planned: number, max: number, fixed?: number): number[] {
  if (fixed !== undefined && fixed <= max) return [fixed];
  return weights.filter(([length, weight]) => weight > 0 && length <= max)
    .map(([length]) => length)
    .sort((a, b) => Math.abs(a - planned) - Math.abs(b - planned));
}

/** Try the planned shape first, then the nearest shapes supported by the length weights. */
export function* supportedShapes(
  rt: ShapePlannerRuntime, plans: readonly SyllableShapePlan[], edges: RootEdgeLengths, i: number, previousCoda: number | undefined,
): Generator<SyllableShapePlan> {
  const count = plans.length;
  const onsetWeights = getOnsetLengthWeights(rt, count, previousCoda);
  const onset = fixedOnsetLength(i, edges);
  const coda = fixedCodaLength(i, count, edges);
  for (const onsetLength of lengths(onsetWeights, plans[i].onsetLength, rt.limits.maxOnsetLength, onset)) {
    const codaWeights = getCodaLengthWeights(rt, count, onsetLength, i === count - 1);
    for (const codaLength of lengths(codaWeights, plans[i].codaLength, rt.limits.maxCodaLength, coda)) {
      yield { onsetLength, codaLength };
    }
  }
}

/** Both engines sample the edges once per word and plan the interior on each attempt. */
export function createShapePlanner(
  config: Pick<RootSection, "shape" | "edges" | "vowelPairs">,
  limits: ShapeLengthLimits,
): Pick<SyllableRootEngine, "sampleEdges" | "planShape"> {
  const planner = { shape: config.shape, limits };
  const edgePolicy: RootEdgePolicy = {
    maxOnsetLength: limits.maxOnsetLength,
    maxCodaLength: limits.maxCodaLength,
    rootInitial: config.edges.initial,
    rootFinal: config.edges.final,
    planGuardProbability: config.shape.planGuardProbability,
    vowelPairs: config.vowelPairs,
  };
  return {
    sampleEdges({ phonemes, syllables }, rand) {
      const finalCodaLength = sampleRootFinalCodaLength(edgePolicy, phonemes, syllables, rand);
      const lengths = {
        finalCodaLength,
        initialOnsetLength: sampleRootInitialOnsetLength(edgePolicy, phonemes, syllables, finalCodaLength, rand),
      };
      return { ...lengths, vowelPairs: sampleVowelPairs(edgePolicy, phonemes, syllables, lengths, rand) };
    },
    planShape(targets, rand) {
      return distributePhonemes(
        planner,
        targets.phonemes,
        targets.syllables,
        rand,
        targets.edges,
      );
    },
  };
}
