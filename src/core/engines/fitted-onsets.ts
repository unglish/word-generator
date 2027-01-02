/** Draws a syllable's opening consonants from a dictionary's counts. */
import type { FittedRootConfig, Weights } from "../../config/language.js";
import type { Phoneme } from "../../types.js";
import { memo } from "../../utils/memo.js";
import type { RNG } from "../../utils/random.js";
import { codaLengthIndex, type FittedStressTable } from "../fitted-stress-data.js";
import { isLegalCluster, type Phonology } from "../phonology.js";
import { blendCounts, distribution, drawAccepted, reweight, sum } from "./distribution.js";
import { clusterResolver, type FittedPos } from "./fitted-data.js";

type Onset = readonly Phoneme[];

/** Smooth each onset's stress counts with this many syllables at the overall share. */
const PRIOR_FINAL_ONSETS = 10;
/** Temper the weak-syllable factors, which keeps the roots' sounds close to the dictionary's. */
const WEAK_ONSET_STRENGTH = 2 / 3;

/** P(unstressed | onset) / P(unstressed), for a last syllable that opens with one consonant. */
function weakOnsetFactors(counts: FittedStressTable["finalSingleOnsets"]): ReadonlyMap<string, number> {
  const rows = Object.entries(counts).map(([onset, levels]) => ({ onset, seen: sum(levels), weak: levels[2] }));
  const share = sum(rows.map(({ weak }) => weak)) / sum(rows.map(({ seen }) => seen));
  return new Map(rows.map(({ onset, seen, weak }) =>
    [onset, ((weak + PRIOR_FINAL_ONSETS * share) / (seen + PRIOR_FINAL_ONSETS) / share) ** WEAK_ONSET_STRENGTH]));
}

export interface OnsetContext {
  readonly pos: FittedPos;
  /** The sound that ends the syllable before. */
  readonly previous: string | undefined;
  readonly length: number;
  /** The coda length of an unstressed last syllable. */
  readonly weakCoda: number | undefined;
}

export function createOnsetSampler({ fittedRoots, fittedStress }: FittedRootConfig, phonology: Phonology) {
  const resolve = clusterResolver(phonology.inventory.onset);
  const weakFactors = weakOnsetFactors(fittedStress.finalSingleOnsets);

  /** Every counted onset. One that the variety rules out keeps its weight, but a draw rejects it. */
  const rowsAt = memo((pos: FittedPos) => memo((previous: string | undefined) => {
    const atStart = pos === "mono" || pos === "init";
    return (fittedRoots.onsetByPrev[`${pos}|${previous}`] ?? fittedRoots.onsetByPos[pos]).map(({ outcome, weight }) => {
      const onset = resolve(outcome);
      const legal = onset && isLegalCluster(phonology, "onset", onset, atStart) ? onset : undefined;
      return { sound: outcome, length: outcome ? outcome.split(" ").length : 0, legal, weight };
    });
  }));

  function prepare({ pos, previous, length, weakCoda }: OnsetContext) {
    const rows = rowsAt(pos)(previous);
    const ofLength = rows.filter((row) => row.length === length);
    const weights: Weights<Onset | undefined> = ofLength.map(({ legal, weight }) => [legal, weight]);
    if (weakCoda === undefined || length !== 1 || !ofLength.length) return distribution(ofLength.length ? weights : rows.map(({ legal, weight }) => [legal, weight]));
    const factored = ofLength.map(({ sound, weight }) => weight * (weakFactors.get(sound) ?? 1));
    const seen = `${pos}|${previous}` in fittedRoots.onsetByPrev ? fittedStress.finalOnsetsByContext[previous ?? ""] ?? {} : {};
    const counts = ofLength.map(({ sound }) => seen[sound]?.[codaLengthIndex(weakCoda)] ?? 0);
    return distribution(reweight(weights, blendCounts(factored, counts)));
  }

  const prepared = new Map<string, ReturnType<typeof prepare>>();
  /** Draw an onset of the planned length, or the first that fits if none of that length does. */
  return (context: OnsetContext, fits: (onset: Onset) => boolean, rand: RNG): Phoneme[] => {
    const { pos, previous, length, weakCoda } = context;
    const key = `${pos}|${previous}|${length}|${weakCoda === undefined ? "" : codaLengthIndex(weakCoda)}`;
    let onsets = prepared.get(key);
    if (!onsets) prepared.set(key, onsets = prepare(context));
    const accepts = (onset: Onset | undefined) => onset !== undefined && fits(onset);
    return [...drawAccepted(onsets, rand, accepts)
      ?? rowsAt(pos)(previous).find(({ legal }) => legal?.length && accepts(legal))?.legal ?? []];
  };
}
