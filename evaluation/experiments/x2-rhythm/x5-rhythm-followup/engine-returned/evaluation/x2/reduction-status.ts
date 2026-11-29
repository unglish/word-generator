import type { Syllable } from "../../src/types.js";
import { matchesPhoneme } from "../../src/utils/phonemes.js";
import { targets } from "./config.js";

export function sameNucleus(left: Syllable, right: Syllable): boolean {
  return left.nucleus.length === right.nucleus.length
    && left.nucleus.every((vowel, i) => vowel.sound === right.nucleus[i].sound);
}

const config = targets.production;
const reduction = config.pronunciation.vowelReduction;
export const rules = new Map(reduction?.rules.map(rule => [rule.source, rule]));

export function ruleStatus(syllable: Syllable, index: number, final: number, rootFinal: number) {
  const result = new Set<string>();
  for (const vowel of syllable.nucleus) {
    const rule = rules.get(vowel.sound);
    if (!reduction?.enabled || !rule) continue;
    const finalProbability = index === final || index === rootFinal ? rule.finalProbability : undefined;
    if (vowel.tense && finalProbability === undefined) continue;
    const positional = index === 0 ? reduction.positionalModifiers?.wordInitial
      : index === final ? reduction.positionalModifiers?.wordFinal : reduction.positionalModifiers?.wordMedial;
    const probability = finalProbability ?? rule.probability * (positional ?? 1);
    const coda = syllable.coda[0];
    const codaMultiplier = coda && rule.codaModifiers?.find(filter => matchesPhoneme(coda, filter))?.multiplier;
    if (Math.round(probability * (codaMultiplier ?? 1)) > 0) result.add("active");
    else if (codaMultiplier === 0) result.add("coda-zero");
    else result.add("position-zero");
  }
  return result.has("active") ? "active" : result.has("coda-zero") ? "coda-zero"
    : result.has("position-zero") ? "position-zero" : "immune";
}

