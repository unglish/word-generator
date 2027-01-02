/** Plans how many consonants open and close each syllable of a root. */
import type { ClusterLimits, GenerationWeights, RootRules, Weights } from "../config/language.js";
import getWeightedOption, { coinFlip } from "../utils/getWeightedOption.js";
import type { RNG } from "../utils/random.js";
import type { RootSize } from "./trace.js";

export interface SyllableShapePlan {
  readonly onsetLength: number;
  readonly codaLength: number;
}

/** Cluster lengths that a dictionary's counts set before the rest of the shape is planned. */
export interface RootEdges {
  readonly initialOnset?: number;
  readonly finalCoda?: number;
  /** Syllables that open with a vowel straight after the previous syllable's vowel. */
  readonly vowelPairs: readonly number[];
}

export const NO_EDGES: RootEdges = { vowelPairs: [] };

type Part = keyof SyllableShapePlan;
type OnsetRow = "default" | "followingNucleus";

const weightOf = (weights: Weights<number>, length: number): number =>
  weights.find(([option]) => option === length)?.[1] ?? 0.0001;

const countConsonants = (plan: readonly SyllableShapePlan[]): number =>
  plan.reduce((sum, { onsetLength, codaLength }) => sum + onsetLength + codaLength, 0);

/** The length that an edge or a planned vowel pair sets for one part of syllable `i`. */
function fixedLength(part: Part, i: number, count: number, { initialOnset, finalCoda, vowelPairs }: RootEdges): number | undefined {
  if (part === "onsetLength") return i === 0 ? initialOnset : vowelPairs.includes(i) ? 0 : undefined;
  return i === count - 1 ? finalCoda : vowelPairs.includes(i + 1) ? 0 : undefined;
}

export type ShapePlanner = ReturnType<typeof createShapePlanner>;

export function createShapePlanner({ generationWeights, hiatusPolicy }: RootRules, limits: ClusterLimits, firstOnset: OnsetRow) {
  const { onsetLength, codaLength }: GenerationWeights = generationWeights;
  const guard = hiatusPolicy?.planGuardProbability ?? 0;
  const maxLength: Record<Part, number> = { onsetLength: limits.maxOnset, codaLength: limits.maxCoda };

  function onsetWeights(count: number, previousCoda: number | undefined): Weights<number> {
    if (count === 1) return onsetLength.monosyllabic;
    if (previousCoda === undefined) return onsetLength[firstOnset];
    if (previousCoda === 0) return onsetLength.followingNucleus;
    return count >= 3 && onsetLength.long ? onsetLength.long : onsetLength.default;
  }

  function codaWeights(count: number, onset: number, last: boolean): Weights<number> {
    if (count === 1) return codaLength.monosyllabic[onset] ?? codaLength.monosyllabicDefault;
    return [[0, last ? codaLength.zeroWeightEndOfWord : codaLength.zeroWeightMidWord], ...codaLength.polysyllabicNonzero];
  }

  function drawPlan(count: number, edges: RootEdges, rand: RNG): SyllableShapePlan[] {
    const plan: SyllableShapePlan[] = [];
    for (let i = 0; i < count; i++) {
      const onset = fixedLength("onsetLength", i, count, edges)
        ?? getWeightedOption(onsetWeights(count, plan.at(-1)?.codaLength), rand);
      const coda = fixedLength("codaLength", i, count, edges)
        ?? getWeightedOption(codaWeights(count, onset, i === count - 1), rand);
      plan.push({ onsetLength: onset, codaLength: coda });
    }
    return plan;
  }

  /** Add or take away one consonant, where the weights like it best. Returns nothing when no syllable can change. */
  function step(plan: readonly SyllableShapePlan[], delta: 1 | -1, edges: RootEdges, rand: RNG): SyllableShapePlan[] | undefined {
    const count = plan.length;
    const keepsVowelsApart = (i: number, part: Part): boolean => {
      const neighbor = part === "onsetLength" ? plan[i - 1]?.codaLength : plan[i + 1]?.onsetLength;
      return plan[i][part] === 1 && neighbor === 0 && ((edges.initialOnset !== undefined && guard > 0) || coinFlip(rand, guard));
    };
    const candidates: [change: { i: number; part: Part }, weight: number][] = [];
    for (let i = 0; i < count; i++) {
      for (const part of ["onsetLength", "codaLength"] as const) {
        const length = plan[i][part];
        if (fixedLength(part, i, count, edges) !== undefined || length + delta < 0 || length + delta > maxLength[part]) continue;
        if (delta < 0 && keepsVowelsApart(i, part)) continue;
        const weights = part === "onsetLength"
          ? onsetWeights(count, plan[i - 1]?.codaLength)
          : codaWeights(count, plan[i].onsetLength, i === count - 1);
        candidates.push([{ i, part }, delta > 0 ? weightOf(weights, length + 1) : 1 / weightOf(weights, length)]);
      }
    }
    if (!candidates.length) return undefined;
    const { i, part } = getWeightedOption(candidates, rand);
    return plan.with(i, { ...plan[i], [part]: plan[i][part] + delta });
  }

  /** Draw each length, then add or drop consonants until the root has as many sounds as planned. */
  function planShape({ syllables, phonemes }: RootSize, edges: RootEdges, rand: RNG): readonly SyllableShapePlan[] {
    const most = syllables * (limits.maxOnset + limits.maxCoda);
    const target = Math.max(0, Math.min(phonemes - syllables, most));
    let plan: SyllableShapePlan[] = drawPlan(syllables, edges, rand);
    for (let missing = target - countConsonants(plan); missing !== 0; missing -= Math.sign(missing)) {
      const next = step(plan, missing > 0 ? 1 : -1, edges, rand);
      if (!next) break;
      plan = next;
    }
    return plan;
  }

  /** The planned shape of syllable `i` first, then the nearest ones with a positive weight. */
  function* nearbyShapes(plan: readonly SyllableShapePlan[], i: number, previousCoda: number | undefined): Generator<SyllableShapePlan> {
    const nearest = (weights: Weights<number>, part: Part) => weights
      .flatMap(([length, weight]) => weight > 0 && length <= maxLength[part] ? [length] : [])
      .sort((a, b) => Math.abs(a - plan[i][part]) - Math.abs(b - plan[i][part]));
    for (const onset of nearest(onsetWeights(plan.length, previousCoda), "onsetLength")) {
      for (const coda of nearest(codaWeights(plan.length, onset, i === plan.length - 1), "codaLength")) {
        yield { onsetLength: onset, codaLength: coda };
      }
    }
  }

  return { planShape, nearbyShapes };
}
