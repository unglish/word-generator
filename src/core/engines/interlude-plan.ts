import getWeightedOption from "../../utils/getWeightedOption.js";
import type { RNG } from "../../utils/random.js";
import type { InterludePlan, RootTargets, VarietyRules } from "../root-engine.js";
import { distributePhonemes } from "../shape-planner.js";
import type { FittedEngineTables, FittedWeightedOutcome } from "./fitted-data.js";

type LengthWeights = [number, number][];

function edgeLengths(rows: readonly FittedWeightedOutcome[], limit: number): LengthWeights {
  const counts = new Map<number, number>();
  for (const { outcome, weight } of rows) {
    const length = outcome ? outcome.split(" ").length : 0;
    if (length <= limit) counts.set(length, (counts.get(length) ?? 0) + weight);
  }
  return [...counts];
}

/** Mass of each possible total for the remaining slots, up to a common scale. */
function suffixWeights(slots: LengthWeights[]): Map<number, number>[] {
  const suffix: Map<number, number>[] = new Array(slots.length + 1);
  suffix[slots.length] = new Map([[0, 1]]);
  for (let i = slots.length - 1; i >= 0; i--) {
    const totals = new Map<number, number>();
    for (const [length, weight] of slots[i]) {
      for (const [rest, mass] of suffix[i + 1]) {
        const total = length + rest;
        totals.set(total, (totals.get(total) ?? 0) + weight * mass);
      }
    }
    const scale = Math.max(...totals.values());
    totals.forEach((mass, total) => totals.set(total, mass / scale));
    suffix[i] = totals;
  }
  return suffix;
}

/** Condition whole interlude and edge lengths on the word's consonant budget. */
export function makeInterludePlanner(rules: VarietyRules, fitted: FittedEngineTables,
  interludes: { pooled: LengthWeights; internal: LengthWeights; final: LengthWeights },
) {
  const { tables } = rules;
  const limits = tables.config.syllableStructure;
  const initial = edgeLengths(fitted.onsetByPos.init, tables.clusterLimits?.maxOnset ?? limits.maxOnsetLength);
  const final = edgeLengths(fitted.codaByPos.final, tables.clusterLimits?.maxCoda ?? limits.maxCodaLength);
  const cache = new Map<string, { slots: LengthWeights[]; suffix: Map<number, number>[] }>();

  return (targets: RootTargets, rand: RNG): InterludePlan => {
    const { initialOnsetLength, finalCodaLength } = targets.edges;
    if (targets.syllables === 1) {
      // The entire monosyllable consists of root edges. Keep this control
      // identical to the fitted engine, including its staged random draws.
      const [edge] = distributePhonemes(tables, targets.phonemes, 1, rand, targets.edges);
      return { initialOnsetLength: edge.onsetLength, interludeLengths: [], finalCodaLength: edge.codaLength };
    }
    const key = [targets.syllables, initialOnsetLength, finalCodaLength].join("/");
    let distribution = cache.get(key);
    if (!distribution) {
      if (!interludes.pooled.length) throw new Error("sound-first: no legal interludes in this inventory.");
      const slots: LengthWeights[] = [
        initialOnsetLength === undefined ? initial : [[initialOnsetLength, 1]],
        ...(targets.syllables === 2 ? [interludes.pooled]
          : [...Array<LengthWeights>(targets.syllables - 2).fill(interludes.internal), interludes.final]),
        finalCodaLength === undefined ? final : [[finalCodaLength, 1]],
      ];
      distribution = { slots, suffix: suffixWeights(slots) };
      cache.set(key, distribution);
    }
    const { slots, suffix } = distribution;
    const target = targets.phonemes - targets.syllables;
    // Fixed edges or the inventory can make a requested total unavailable.
    let remaining = target;
    if (!suffix[0].has(target)) {
      remaining = [...suffix[0].keys()].reduce((best, total) =>
        Math.abs(total - target) < Math.abs(best - target) ? total : best);
    }
    const chosen = slots.map((options, index) => {
      const choices: LengthWeights = [];
      for (const [length, weight] of options) {
        const mass = suffix[index + 1].get(remaining - length);
        if (mass) choices.push([length, weight * mass]);
      }
      const length = choices.length === 1 ? choices[0][0] : getWeightedOption(choices, rand);
      remaining -= length;
      return length;
    });
    return { initialOnsetLength: chosen[0], interludeLengths: chosen.slice(1, -1), finalCodaLength: chosen.at(-1)! };
  };
}
