/** Picks a word's affixes, first from how common they are and then to suit the root. */
import type { Affix, MorphologyConfig, SyllableCondition } from "../../config/language.js";
import type { MorphologyTemplate, Phoneme, Syllable } from "../../types.js";
import getWeightedOption from "../../utils/getWeightedOption.js";
import { matchesPhoneme } from "../../utils/phonemes.js";
import type { RNG } from "../../utils/random.js";
import { stressLevel } from "../nucleus-repair.js";
import type { WordStreams } from "../stage-streams.js";
import type { MorphologyTrace } from "../trace.js";
import { chooseSuffix, suffixContexts, suffixShares, type FittedSuffixes, type SuffixShares } from "./suffix-choice.js";

export interface AffixPlan {
  readonly template: MorphologyTemplate;
  readonly prefix?: Affix;
  readonly suffix?: Affix;
  /** Decides how the root changes the suffix. Fixed for all of the word's roots. */
  readonly suffixRoll: number;
  /** Decides whether the suffix takes a second one, and which. */
  readonly secondRoll: number;
}

export function matchesSyllable({ stress, nucleus, coda }: SyllableCondition, syllable: Syllable): boolean {
  const last: Phoneme | undefined = syllable.coda.at(-1);
  return (stress?.includes(stressLevel(syllable)) ?? true)
    && (!nucleus || matchesPhoneme(syllable.nucleus[0], nucleus))
    && (!coda || (last !== undefined && matchesPhoneme(last, coda)));
}

const canHost = (syllable: Syllable, { hostCondition }: Affix): boolean =>
  hostCondition?.some((condition) => matchesSyllable(condition, syllable)) ?? true;

const pickAffix = (affixes: readonly Affix[], rand: RNG): Affix => getWeightedOption(affixes.map((affix) => [affix, affix.frequency]), rand);

/** Draw the template and the affixes before there is a root. */
export function planAffixes(config: MorphologyConfig, rootSyllables: number, streams: WordStreams): AffixPlan {
  const rand = streams("plan_morphology");
  const { bare, suffixed, prefixed, both } = config.templateWeightsByRootSyllables?.[rootSyllables] ?? config.templateWeights;
  const template = getWeightedOption<MorphologyTemplate>([["bare", bare], ["suffixed", suffixed], ["prefixed", prefixed], ["both", both]], rand);
  const prefix = template === "prefixed" || template === "both" ? pickAffix(config.prefixes, rand) : undefined;
  const suffix = template === "suffixed" || template === "both" ? pickAffix(config.suffixes, rand) : undefined;
  return { template, prefix, suffix, suffixRoll: suffix ? rand() : 0, secondRoll: suffix ? streams("plan_second_suffix")() : 0 };
}

/** The affixes that can replace one the root can't host: those of its own group first, then any that fit. */
function substitutes(affix: Affix, pool: readonly Affix[], syllable: Syllable): readonly Affix[] {
  const fitting = pool.filter((option) => option.frequency > 0 && canHost(syllable, option));
  const related = fitting.filter(({ hostGroup }) => hostGroup !== undefined && hostGroup === affix.hostGroup);
  return related.length ? related : fitting;
}

/** Draws only when the root can't host the planned affix and can host two others or more. */
function replaceUnhosted(affix: Affix | undefined, pool: readonly Affix[], syllable: Syllable, rand: RNG, trace: MorphologyTrace | undefined): Affix | undefined {
  if (!affix || canHost(syllable, affix)) return affix;
  const options = substitutes(affix, pool, syllable);
  const selected = options.length > 1 ? pickAffix(options, rand) : options[0] ?? affix;
  (trace && (trace.hostRedraws ??= []))?.push({ planned: affix.written, selected: selected.written, compatibleCount: options.length });
  return selected;
}

/** The relative chance of each hosted suffix after the plan and any replacement. */
function plannedWeights(suffixes: readonly Affix[], hosted: readonly Affix[], syllable: Syllable): number[] {
  const weights = new Map(hosted.map((affix) => [affix, affix.frequency]));
  for (const affix of suffixes) {
    if (hosted.includes(affix)) continue;
    const pool = substitutes(affix, suffixes, syllable);
    const total = pool.reduce((sum, { frequency }) => sum + frequency, 0);
    for (const option of pool) weights.set(option, (weights.get(option) ?? 0) + affix.frequency * option.frequency / total);
  }
  return [...weights.values()];
}

export type AffixFitter = ReturnType<typeof createAffixFitter>;

/** Fit a word's affixes to the root it got. */
export function createAffixFitter(config: MorphologyConfig) {
  const { prefixes, suffixes, fittedSuffixes, secondSuffixes } = config;
  /** The shares depend only on the root's contexts and on which suffixes it can host. */
  const known = new Map<string, SuffixShares>();

  function refitSuffix(model: FittedSuffixes, suffix: Affix, root: readonly Syllable[], roll: number, trace: MorphologyTrace | undefined): Affix {
    const last = root[root.length - 1];
    const sounds = (phonemes: readonly Phoneme[]) => phonemes.map(({ sound }) => sound);
    const contexts = suffixContexts(root.length, { onset: sounds(last.onset), nucleus: sounds(last.nucleus), coda: sounds(last.coda), stress: last.stress })
      .filter((context) => Object.hasOwn(model.contexts, context));
    const hosted = suffixes.filter((affix) => affix.frequency > 0 && canHost(last, affix));
    if (!hosted.includes(suffix)) return suffix;
    const key = [...hosted.map(({ written }) => written), ...contexts].join("|");
    let shares = known.get(key);
    if (!shares) known.set(key, shares = suffixShares(model, hosted, plannedWeights(suffixes, hosted, last), contexts));
    const { affix, ...choice } = chooseSuffix(shares, suffix, roll);
    if (trace) trace.suffixChoice = { ...choice, contexts };
    return affix;
  }

  return {
    fit({ prefix, suffix, suffixRoll }: AffixPlan, root: readonly Syllable[], rand: RNG, trace: MorphologyTrace | undefined) {
      const hostedPrefix = replaceUnhosted(prefix, prefixes, root[0], rand, trace);
      const hostedSuffix = replaceUnhosted(suffix, suffixes, root[root.length - 1], rand, trace);
      return { prefix: hostedPrefix, suffix: hostedSuffix && fittedSuffixes ? refitSuffix(fittedSuffixes, hostedSuffix, root, suffixRoll, trace) : hostedSuffix };
    },
    /** The suffix that follows `first`, if the roll gives it one that its last syllable can host. */
    second(first: Affix, last: Syllable, roll: number): Affix | undefined {
      let chance = 0;
      const chosen = Object.entries(secondSuffixes?.[first.written] ?? {}).find(([, share]) => roll < (chance += share))?.[0];
      const second = suffixes.find(({ written }) => written === chosen);
      return second && canHost(last, second) ? second : undefined;
    },
  };
}
