import { MorphologyConfig, Affix } from "../../config/language.js";
import { optionalSetting } from "../../config/optional-setting.js";
import { MorphologyTemplate, type Syllable } from "../../types.js";
import getWeightedOption from "../../utils/getWeightedOption.js";
import type { RNG } from "../../utils/random.js";
import type { HostRedrawTrace, InflectionTrace, SuffixChoiceTrace } from "../trace.js";
import { matchesAffixHost } from "./attach.js";
import { chooseInflection, isFittedInflection, rootInflectionContexts } from "./inflections.js";
import { chooseSuffix, suffixShares, type SuffixShares } from "./suffix-choice.js";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface MorphologyPlan {
  template: MorphologyTemplate;
  prefix?: Affix;
  suffix?: Affix;
  /** Fixed across attempts, consumed only by a fitted suffix choice. */
  suffixRoll?: number;
  /** Decides whether the suffix takes a second one, and which. */
  secondRoll?: number;
}

export type NonBareMorphologyPlan = MorphologyPlan & {
  template: Exclude<MorphologyTemplate, "bare">;
};
type GeneratedMorphologyPlan =
  | { template: "bare"; prefix?: undefined; suffix?: undefined }
  | { template: "prefixed"; prefix: Affix; suffix?: undefined }
  | { template: "suffixed"; prefix?: undefined; suffix: Affix }
  | { template: "both"; prefix: Affix; suffix: Affix };

export interface PlannedMorphologySelection {
  plan: MorphologyPlan;
  /** Legacy field: baseline affix syllables, never deducted from the root. */
  syllableReduction: number;
}

/** A word plan with each affix checked against the generated root's `hostCondition`. */
export interface ResolvedMorphologyPlan {
  plan: NonBareMorphologyPlan;
  /** Legacy field: baseline affix syllables of the resolved affixes. */
  syllableReduction: number;
  hostRedraws: HostRedrawTrace[];
  inflection?: InflectionTrace;
  suffixChoice?: SuffixChoiceTrace;
}

interface ResolvedAffixChoice {
  affix: Affix;
  redraw?: HostRedrawTrace;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function pickAffix(affixes: readonly Affix[], rand: RNG): Affix {
  if (affixes.length === 0) {
    throw new Error("getWeightedOption requires at least one option");
  }
  let totalWeight = 0;
  for (let i = 0; i < affixes.length; i++) totalWeight += affixes[i].frequency;
  const randomValue = rand() * totalWeight;
  let cumulativeWeight = 0;
  for (let i = 0; i < affixes.length; i++) {
    cumulativeWeight += affixes[i].frequency;
    if (randomValue < cumulativeWeight) return affixes[i];
  }
  return affixes[affixes.length - 1];
}

function planSuffix(config: MorphologyConfig, rand: RNG) {
  const suffix = pickAffix(config.suffixes, rand);
  const model = optionalSetting(config, "fittedInflections");
  if (optionalSetting(config, "fittedSuffixes") || (model && isFittedInflection(model, suffix))) {
    return { suffix, suffixRoll: rand() };
  }
  return { suffix };
}

function pickTemplate(
  config: MorphologyConfig,
  rand: RNG,
  rootSyllables?: number,
): MorphologyTemplate {
  const weights = config.templateWeights;
  const w = rootSyllables === undefined
    ? weights
    : weights.byRootSyllables?.[rootSyllables] ?? weights;
  const total = w.bare + w.suffixed + w.prefixed + w.both;
  const randomValue = rand() * total;
  let cumulative = w.bare;
  if (randomValue < cumulative) return "bare";
  cumulative += w.suffixed;
  if (randomValue < cumulative) return "suffixed";
  cumulative += w.prefixed;
  if (randomValue < cumulative) return "prefixed";
  return "both";
}

function hasPositiveWeight(affix: Affix): boolean {
  return Number.isFinite(affix.frequency) && affix.frequency > 0;
}

/** The affixes that can replace one whose host check fails: its own group first, then any that fit. */
function redrawPool(affix: Affix, pool: readonly Affix[], boundarySyllable: Syllable | undefined): readonly Affix[] {
  const fitting = pool.filter(
    (candidate) => hasPositiveWeight(candidate) && matchesAffixHost(candidate, boundarySyllable),
  );
  const related = affix.hostGroup ? fitting.filter(candidate => candidate.hostGroup === affix.hostGroup) : [];
  return related.length ? related : fitting;
}

/** Draws only when the planned affix fails its host and two or more affixes fit. */
function resolveCompatibleAffix(
  affix: Affix,
  pool: readonly Affix[],
  boundary: HostRedrawTrace["boundary"],
  boundarySyllable: Syllable | undefined,
  rand: RNG,
): ResolvedAffixChoice {
  if (matchesAffixHost(affix, boundarySyllable)) return { affix };
  const compatible = redrawPool(affix, pool, boundarySyllable);
  if (compatible.length === 0) {
    return {
      affix,
      redraw: {
        boundary,
        planned: affix.written,
        selected: affix.written,
        compatibleCount: 0,
        outcome: "fallback",
      },
    };
  }
  const selected = compatible.length === 1
    ? compatible[0]
    : getWeightedOption(compatible.map((candidate) => [candidate, candidate.frequency]), rand);
  return {
    affix: selected,
    redraw: {
      boundary,
      planned: affix.written,
      selected: selected.written,
      compatibleCount: compatible.length,
      outcome: "redrawn",
    },
  };
}

/** The relative chance of each hosted suffix after the plan and any host redraw. */
function drawnWeights(suffixes: readonly Affix[], hosted: readonly Affix[], last: Syllable): number[] {
  const weights = new Map(hosted.map(affix => [affix, affix.frequency]));
  for (const affix of suffixes) {
    if (!hasPositiveWeight(affix) || hosted.includes(affix)) continue;
    const pool = redrawPool(affix, suffixes, last);
    const total = pool.reduce((sum, candidate) => sum + candidate.frequency, 0);
    for (const candidate of pool) {
      weights.set(candidate, weights.get(candidate)! + affix.frequency * candidate.frequency / total);
    }
  }
  return hosted.map(affix => weights.get(affix)!);
}

interface HostedShares {
  hosted: readonly Affix[];
  shares: SuffixShares;
}

/** The shares depend only on the config, the root's contexts and which suffixes it can host. */
const shareCache = new WeakMap<MorphologyConfig, Map<string, HostedShares>>();

/** Refit the suffix to the root, unless no suffix can attach to it. */
function refitSuffix(config: MorphologyConfig, suffix: Affix, syllables: readonly Syllable[], roll: number) {
  const model = optionalSetting(config, "fittedSuffixes");
  const last = syllables.at(-1);
  if (!model || !last) return;
  const canHost = (affix: Affix) => hasPositiveWeight(affix) && matchesAffixHost(affix, last);
  if (!canHost(suffix)) return;
  let key = "";
  for (const affix of config.suffixes) key += canHost(affix) ? "1" : "0";
  // Contexts without a row do not change the shares, so leave them out.
  const contexts = rootInflectionContexts(syllables, true).filter(context => Object.hasOwn(model.contexts, context));
  for (const context of contexts) key += `|${context}`;
  let cache = shareCache.get(config);
  if (!cache) shareCache.set(config, cache = new Map());
  let entry = cache.get(key);
  if (!entry) {
    const hosted = config.suffixes.filter(canHost);
    entry = { hosted, shares: suffixShares(model, hosted, drawnWeights(config.suffixes, hosted, last), contexts) };
    cache.set(key, entry);
  }
  return chooseSuffix(entry.hosted, entry.shares, suffix, roll);
}

// ---------------------------------------------------------------------------
// Main API
// ---------------------------------------------------------------------------

/** The suffix that follows `first`, if the roll gives it one that its last syllable can host. */
export function chooseSecondSuffix(
  config: MorphologyConfig,
  first: Affix,
  last: Syllable | undefined,
  roll: number,
): Affix | undefined {
  const chances = optionalSetting(config, "secondSuffixes")?.[first.written];
  if (!chances) return undefined;
  let cumulative = 0;
  for (const [written, chance] of Object.entries(chances)) {
    cumulative += chance;
    if (roll >= cumulative) continue;
    const second = config.suffixes.find((affix) => affix.written === written);
    return second && matchesAffixHost(second, last) ? second : undefined;
  }
  return undefined;
}

/**
 * Plan morphology BEFORE root generation — picks template and affixes,
 * returns the plan and baseline affix syllable metadata. The template can
 * depend on the planned root length, and its affixes never consume that budget.
 */
export function planMorphology(
  config: MorphologyConfig,
  rand: RNG,
  rootSyllables?: number,
): PlannedMorphologySelection & { plan: GeneratedMorphologyPlan } {
  const template = pickTemplate(config, rand, rootSyllables);

  if (template === "bare") {
    return { plan: { template }, syllableReduction: 0 };
  }

  // Keep the former zero-initialized accumulator arithmetic, including coercion
  // for untyped custom affix counts, rather than changing deep-import behavior.
  if (template === "prefixed") {
    const prefix = pickAffix(config.prefixes, rand);
    return {
      plan: { template, prefix },
      syllableReduction: 0 + prefix.syllableCount,
    };
  }
  if (template === "suffixed") {
    const planned = planSuffix(config, rand);
    return {
      plan: { template, ...planned },
      syllableReduction: 0 + planned.suffix.syllableCount,
    };
  }
  const prefix = pickAffix(config.prefixes, rand);
  const planned = planSuffix(config, rand);
  return {
    plan: { template, prefix, ...planned },
    syllableReduction: 0 + prefix.syllableCount + planned.suffix.syllableCount,
  };
}

/**
 * Check a word plan's affixes against the generated root: the prefix against
 * the root's first syllable, the suffix against its last. An affix whose
 * `hostCondition` the root fails is redrawn from its pool among the affixes
 * the root does meet. `fittedSuffixes` then refits any suffix to the root.
 * `fittedInflections` applies only to an originally compatible suffix.
 */
export function resolvePlanForRoot(
  config: MorphologyConfig,
  plan: NonBareMorphologyPlan,
  syllables: readonly Syllable[],
  rand: RNG,
): ResolvedMorphologyPlan {
  const prefix = plan.prefix
    ? resolveCompatibleAffix(plan.prefix, config.prefixes, "prefix-root", syllables[0], rand)
    : undefined;
  const suffix = plan.suffix
    ? resolveCompatibleAffix(plan.suffix, config.suffixes, "root-suffix", syllables.at(-1), rand)
    : undefined;
  const hostRedraws = [prefix?.redraw, suffix?.redraw].filter(
    (redraw): redraw is HostRedrawTrace => redraw !== undefined,
  );
  const roll = plan.suffixRoll;
  const chosen = roll !== undefined && suffix ? refitSuffix(config, suffix.affix, syllables, roll) : undefined;
  const fitted = roll !== undefined && suffix && !suffix.redraw && config.fittedInflections
    ? chooseInflection(config.fittedInflections, config.suffixes, suffix.affix, syllables, roll)
    : undefined;
  const activeSuffix = chosen?.affix ?? fitted?.affix ?? suffix?.affix;
  const syllableReduction =
    0 + (prefix?.affix.syllableCount ?? 0) + (activeSuffix?.syllableCount ?? 0);
  if (!hostRedraws.length && !fitted && !chosen) return { plan, syllableReduction, hostRedraws };
  const nextPlan: NonBareMorphologyPlan = { template: plan.template };
  if (prefix) nextPlan.prefix = prefix.affix;
  if (activeSuffix) nextPlan.suffix = activeSuffix;
  return {
    plan: nextPlan,
    syllableReduction,
    hostRedraws,
    ...(fitted && { inflection: fitted.trace }),
    ...(chosen && { suffixChoice: chosen.trace }),
  };
}
