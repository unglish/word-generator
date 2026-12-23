import type { Affix } from "../../config/language.js";
import type { Syllable } from "../../types.js";
import getWeightedOption from "../../utils/getWeightedOption.js";
import type { InflectionTrace } from "../trace.js";
import { inflectionContexts, smoothedTargetProbability, type InflectionCounts } from "./inflection-model.js";
import { matchesAffixHost } from "./attach.js";

/** Conditional on a target being selected, redirect a fraction of one target to another. */
export interface TargetTransfer {
  readonly from: string;
  readonly to: string;
  readonly probability: number;
}

export interface FittedInflections {
  readonly targets: readonly string[];
  readonly alternative: string;
  /** Limit selection to these rimes and whole final syllables, retaining broader counts for smoothing. */
  readonly onlyContexts?: readonly string[];
  /** Allow a derived config to remove or disable members of this group. */
  readonly skipIfIncomplete?: boolean;
  /** Older tables pool primary and secondary stress under S. */
  readonly separateStress?: boolean;
  /** [target observations, alternative observations] per context. */
  readonly counts: InflectionCounts;
  /** Compensates for the difference between dictionary and generated root mixes. */
  readonly oddsByFinal: Readonly<Record<string, number>>;
  /** A supported rime replaces the final-sound calibration. Zero forces the alternative on a key listed in onlyContexts. */
  readonly oddsByRime?: Readonly<Record<string, number>>;
  /** A syllable with its own calibration replaces a positive rime multiplier. Zero works as for rimes. */
  readonly oddsBySyllable?: Readonly<Record<string, number>>;
  /** Optional placement of the targets after their combined probability is fitted. */
  readonly transferByFinal?: Readonly<Record<string, TargetTransfer>>;
}

export function isFittedInflection(model: FittedInflections, affix: Affix): boolean {
  return model.alternative === affix.written || model.targets.includes(affix.written);
}

function validateOdds(odds: Readonly<Record<string, number>>, prefix: string, allowZeroFor?: readonly string[]): void {
  if (!odds || typeof odds !== "object" || Array.isArray(odds)) {
    throw new Error("Invalid morphology.fittedInflections odds");
  }
  for (const [key, value] of Object.entries(odds)) {
    if (!key.startsWith(prefix) || !Number.isFinite(value) || value < 0 || (value === 0 && !allowZeroFor?.includes(key))) {
      throw new Error(`Invalid morphology.fittedInflections odds for "${key}"`);
    }
  }
}

export function validateInflections(model: FittedInflections, suffixes: readonly Affix[]): void {
  if (!model || !Array.isArray(model.targets) || !model.targets.length ||
    (model.separateStress !== undefined && typeof model.separateStress !== "boolean") ||
    (model.skipIfIncomplete !== undefined && typeof model.skipIfIncomplete !== "boolean") ||
    !model.counts || typeof model.counts !== "object" || Array.isArray(model.counts)) {
    throw new Error("Invalid morphology.fittedInflections model");
  }
  if (model.onlyContexts !== undefined && (!Array.isArray(model.onlyContexts) || !model.onlyContexts.length ||
    model.onlyContexts.some(key => typeof key !== "string" || !/^(rime|syllable) /.test(key) || !Object.hasOwn(model.counts, key)))) {
    throw new Error("Invalid morphology.fittedInflections.onlyContexts");
  }
  validateOdds(model.oddsByFinal, "final ");
  if (model.oddsByRime !== undefined) validateOdds(model.oddsByRime, "rime ", model.onlyContexts);
  if (model.oddsBySyllable !== undefined) validateOdds(model.oddsBySyllable, "syllable ", model.onlyContexts);
  const names = [...model.targets, model.alternative];
  if (new Set(names).size !== names.length) throw new Error("Inflection groups must be disjoint and unique");
  for (const name of names) {
    const matches = suffixes.filter(suffix => suffix.written === name);
    if (model.skipIfIncomplete && (!matches.length || (matches.length === 1 && !matches[0].frequency))) continue;
    if (matches.length !== 1 || !(matches[0].frequency > 0) || matches[0].stressEffect !== "none") {
      throw new Error(`Expected one positive-weight stress-neutral inflection for "-${name}"`);
    }
  }
  for (const [key, row] of Object.entries(model.counts)) {
    if (!Array.isArray(row) || row.length !== 2 || ![row[0], row[1]].every(n => Number.isSafeInteger(n) && n >= 0)
      || row[0] + row[1] === 0) throw new Error(`Invalid inflection counts for "${key}"`);
  }
  const transfers = model.transferByFinal;
  if (transfers !== undefined) {
    if (!transfers || typeof transfers !== "object" || Array.isArray(transfers)) {
      throw new Error("Invalid morphology.fittedInflections transfers");
    }
    for (const [key, move] of Object.entries(transfers)) {
      if (!key.startsWith("final ") || !Object.hasOwn(model.counts, key) || !move || move.from === move.to ||
        !model.targets.includes(move.from) || !model.targets.includes(move.to) ||
        !Number.isFinite(move.probability) || move.probability <= 0 || move.probability >= 1) {
        throw new Error(`Invalid morphology.fittedInflections transfer for "${key}"`);
      }
    }
  }
}

/**
 * After "rime U i:" add "rime 2 U i:" (carry) or "rime 3+ U i:" (family), and
 * the same for the whole syllable. The inflection fitter does not count these keys.
 */
export function withLengthKeys(contexts: readonly string[], length: number): string[] {
  if (length === 1) return [...contexts];
  return contexts.flatMap(key => /^(rime|syllable) /.test(key) ? [key, key.replace(" ", length === 2 ? " 2 " : " 3+ ")] : [key]);
}

export function rootInflectionContexts(root: readonly Syllable[], separateStress: boolean): string[] {
  const last = root.at(-1)!;
  const sounds = (phones: Syllable["onset"]) => phones.map(phone => phone.sound);
  return withLengthKeys(inflectionContexts(root.length, last.stress, sounds(last.onset), sounds(last.nucleus), sounds(last.coda), separateStress),
    root.length);
}

/** A zero multiplier overrides smoothing. Otherwise use the most specific calibration. */
function estimateTarget(model: FittedInflections, prior: number, contexts: readonly string[]) {
  let calibration: InflectionTrace["calibration"];
  for (const key of contexts) {
    if (!model.counts[key]) continue;
    const multiplier = model.oddsBySyllable?.[key] ?? model.oddsByRime?.[key] ?? model.oddsByFinal[key];
    if (multiplier === 0) return { fitted: 0, calibration: { context: key, multiplier } };
    if (multiplier !== undefined) calibration = { context: key, multiplier };
  }
  const p = smoothedTargetProbability(model.counts, prior, contexts);
  if (!calibration) return { fitted: p };
  const scaled = p * calibration.multiplier;
  return { fitted: scaled / (scaled + (1 - p)), calibration };
}

function inScope(model: FittedInflections, contexts: readonly string[]): boolean {
  return !model.onlyContexts || model.onlyContexts.some(key => contexts.includes(key));
}

export function targetProbability(model: FittedInflections, prior: number, contexts: readonly string[]): number {
  return inScope(model, contexts) ? estimateTarget(model, prior, contexts).fitted : prior;
}

function targetWeights(targets: readonly Affix[], move?: TargetTransfer): [Affix, number][] {
  const amount = move ? targets.find(target => target.written === move.from)!.frequency * move.probability : 0;
  return targets.map(target => {
    if (move?.from === target.written) return [target, target.frequency - amount];
    if (move?.to === target.written) return [target, target.frequency + amount];
    return [target, target.frequency];
  });
}

/**
 * Move only the excess probability mass. The plan supplies one uniform roll
 * shared by all attempts. Within the moved interval the rescaled roll is
 * uniform again, so no attachment or caller random stream is advanced.
 */
export function chooseInflection(model: FittedInflections, suffixes: readonly Affix[], planned: Affix,
  root: readonly Syllable[], roll: number): { affix: Affix; trace: InflectionTrace } | undefined {
  const last = root.at(-1);
  if (!last || !isFittedInflection(model, planned)) return;
  const keys = rootInflectionContexts(root, model.separateStress === true);
  if (!inScope(model, keys)) return;
  const alternative = suffixes.find(affix => affix.written === model.alternative);
  const targets = suffixes.filter(affix => model.targets.includes(affix.written));
  if (!alternative || targets.length !== model.targets.length ||
    ![alternative, ...targets].every(affix => affix.frequency > 0 && matchesAffixHost(affix, last))) return;
  const weight = targets.reduce((sum, affix) => sum + affix.frequency, 0);
  const prior = weight / (weight + alternative.frequency);
  const estimate = estimateTarget(model, prior, keys);
  const { fitted } = estimate;
  const contexts = keys.filter(key => Object.hasOwn(model.counts, key));
  const fromAlternative = planned.written === model.alternative;
  const groupSwitch = fromAlternative
    ? Math.max(0, (fitted - prior) / (1 - prior))
    : Math.max(0, (prior - fitted) / prior);
  const final = keys[2];
  const move = Object.hasOwn(model.counts, final) ? model.transferByFinal?.[final] : undefined;
  // A planned target can transfer only in the part of its roll that stays
  // in the target group. An incoming alternative uses the same proportions.
  const switchProbability = move?.from === planned.written
    ? groupSwitch + (1 - groupSwitch) * move.probability : groupSwitch;
  let affix = planned;
  if (roll < groupSwitch) {
    affix = fromAlternative
      ? getWeightedOption(targetWeights(targets, move), () => roll / groupSwitch)
      : alternative;
  } else if (move && roll < switchProbability) {
    affix = targets.find(target => target.written === move.to)!;
  }
  return {
    affix,
    trace: { planned: planned.written, selected: affix.written, contexts, prior, ...estimate, switchProbability, roll,
      ...(move && { transfer: { context: final, ...move, groupSwitch } }) },
  };
}
