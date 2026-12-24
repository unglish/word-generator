import { matchesPhoneme } from "../utils/phonemes.js";
import type { Phoneme, Syllable, WordGenerationContext } from "../types.js";
import type { RNG } from "../utils/random.js";
import type {
  AspirationPredicate,
  AspirationTargetSelector,
  ResolvedAspirationRules,
  SyllableIndexClass,
  VowelReductionConfig,
  VowelReductionRule,
} from "../config/language.js";
import { optionalSetting } from "../config/optional-setting.js";
import { coinFlip } from "../utils/getWeightedOption.js";
import {
  drawFittedStress, markStress, type FittedStressModel, type PlannedStress, type ResolvedFittedStress,
} from "./fitted-stress.js";
import type { AspirationDecisionTrace, AspirationTargetSegment } from "./trace.js";
import { clonePhoneme, cloneSyllables } from "./lexical.js";
import { completesRootNucleusTriple } from "./root-repetition.js";

export { coinFlip };

export interface CompiledVowelReductionRule {
  readonly rule: VowelReductionRule;
  readonly target: Phoneme | undefined;
}

export interface CompiledVowelReduction {
  config: VowelReductionConfig;
  rules: ReadonlyMap<string, CompiledVowelReductionRule>;
}

export interface PronunciationRuntimeConfig {
  aspiration: ResolvedAspirationRules;
  /** Absent when reduction is off. */
  vowelReduction?: CompiledVowelReduction;
  secondaryStressBan?: readonly string[];
  /** Sounds dropped from a coda unless the next sound is a vowel. */
  prevocalicOnly: ReadonlySet<string>;
}

export function compileVowelReduction(
  config: VowelReductionConfig | undefined,
  phonemeBySound: ReadonlyMap<string, Phoneme>,
): CompiledVowelReduction | undefined {
  if (!config?.enabled) return undefined;
  return {
    config,
    rules: new Map(config.rules.map((rule) => [rule.source, { rule, target: phonemeBySound.get(rule.target) }])),
  };
}

interface AspirationTargetMatch {
  segment: AspirationTargetSegment;
  index: number;
  phoneme: Phoneme;
}

const applyAspirationMarker = (phoneme: Phoneme): Phoneme => {
  if (phoneme.aspirated) return phoneme;
  const aspirated = clonePhoneme(phoneme);
  aspirated.aspirated = true;
  return aspirated;
};

const getSyllableSegment = (syllable: Syllable, segment: AspirationTargetSegment): Phoneme[] => {
  if (segment === "onset") return syllable.onset;
  if (segment === "nucleus") return syllable.nucleus;
  return syllable.coda;
};

const findAspirationTarget = (
  syllable: Syllable,
  selectors: AspirationTargetSelector[],
): AspirationTargetMatch | undefined => {
  for (const selector of selectors) {
    const segment = getSyllableSegment(syllable, selector.segment);
    const index = selector.index ?? 0;
    const phoneme = segment[index];
    if (!phoneme || !matchesPhoneme(phoneme, selector)) continue;
    return { segment: selector.segment, index, phoneme };
  }
  return undefined;
};

const classifySyllableIndex = (index: number, syllableCount: number): SyllableIndexClass => {
  if (index === 0) return "initial";
  if (index === syllableCount - 1) return "final";
  return "medial";
};

const matchesAspirationPredicate = (
  predicate: AspirationPredicate,
  syllableIndex: number,
  context: WordGenerationContext,
): boolean => {
  const syllables = context.word.syllables;
  const syllable = syllables[syllableIndex];
  const previous = syllableIndex > 0 ? syllables[syllableIndex - 1] : undefined;

  if (predicate.wordInitial !== undefined && predicate.wordInitial !== (syllableIndex === 0)) return false;
  if (predicate.stressed !== undefined && predicate.stressed !== Boolean(syllable.stress)) return false;
  if (predicate.postStressed !== undefined && predicate.postStressed !== Boolean(previous?.stress)) return false;
  if (predicate.syllableIndexClass !== undefined
    && predicate.syllableIndexClass !== classifySyllableIndex(syllableIndex, syllables.length)) return false;
  if (predicate.previousCodaSounds) {
    const previousCoda = previous?.coda.at(-1)?.sound;
    if (!previousCoda || !predicate.previousCodaSounds.includes(previousCoda)) return false;
  }
  return true;
};

const resolveAspirationDecision = (
  syllableIndex: number,
  context: WordGenerationContext,
  rules: ResolvedAspirationRules,
): { ruleId: string | "fallback"; probability: number } => {
  for (const rule of rules.rules) {
    if (matchesAspirationPredicate(rule.when, syllableIndex, context)) {
      return { ruleId: rule.id, probability: rule.probability };
    }
  }
  return { ruleId: "fallback", probability: rules.fallbackProbability };
};

const recordAspirationDecision = (context: WordGenerationContext, payload: AspirationDecisionTrace): void => {
  if (context.trace) context.trace.recordStructural(payload);
};

const applyAspiration = (context: WordGenerationContext, rules: ResolvedAspirationRules): void => {
  const syllables = context.word.syllables;
  if (!context.trace && !rules.enabled) return;

  for (let i = 0; i < syllables.length; i++) {
    const target = findAspirationTarget(syllables[i], rules.targets);
    const eligible = !!target;

    if (!rules.enabled || !target) {
      if (context.trace) {
        recordAspirationDecision(context, {
          event: "aspirationDecision",
          evaluated: false,
          syllableIndex: i,
          ruleId: null,
          probability: null,
          roll: null,
          eligible,
          applied: false,
          targetSegment: target?.segment ?? null,
          targetIndex: target?.index ?? null,
          targetPhoneme: target?.phoneme.sound ?? null,
        });
      }
      continue;
    }

    const decision = resolveAspirationDecision(i, context, rules);
    const roll = context.rand() * 100;
    const applied = roll < decision.probability;
    if (applied) {
      getSyllableSegment(syllables[i], target.segment)[target.index] = applyAspirationMarker(target.phoneme);
    }
    if (context.trace) {
      recordAspirationDecision(context, {
        event: "aspirationDecision",
        evaluated: true,
        syllableIndex: i,
        ruleId: decision.ruleId,
        probability: decision.probability,
        roll: Number(roll.toFixed(5)),
        eligible: true,
        applied,
        targetSegment: target.segment,
        targetIndex: target.index,
        targetPhoneme: target.phoneme.sound,
      });
    }
  }
};

/** @internal exported for testing */
export const _applyAspiration = applyAspiration;

/**
 * Stress a root from its fitted stress model. `planned` is a pattern already
 * drawn from the root's shape plan; otherwise the pattern is drawn from sounds.
 */
export const applyStress = (
  context: WordGenerationContext,
  stress: ResolvedFittedStress,
  planned?: PlannedStress,
): void => {
  applyFittedStress(context, stress.fitted, planned);
};

const applyFittedStress = (
  context: WordGenerationContext,
  model: FittedStressModel,
  planned: PlannedStress | undefined,
): void => {
  const syllables = context.word.syllables;
  if (planned && planned.levels.length !== syllables.length) {
    throw new Error(`A ${planned.levels.length}-syllable stress plan cannot stress a ${syllables.length}-syllable root`);
  }
  if (syllables.length <= 1) {
    if (syllables.length === 1) syllables[0].stress = "ˈ";
    return;
  }
  const { pattern, levels, probability } = planned ?? drawFittedStress(model, syllables, context.rand);
  markStress(syllables, levels);
  if (context.trace) {
    context.trace.fittedStress = planned ? { pattern, probability, planned: true } : { pattern, probability };
  }
};

const codaMultiplier = (rule: VowelReductionRule, syllable: Syllable): number => {
  const following = syllable.coda[0];
  if (following === undefined) return 1;
  return optionalSetting(rule, "codaModifiers")?.find((m) => matchesPhoneme(following, m))?.multiplier ?? 1;
};

const reduceUnstressedVowels = (
  context: WordGenerationContext,
  { config, rules }: CompiledVowelReduction,
  rand: RNG,
  secondaryStressBan?: readonly string[],
): void => {
  const { word, rootRepetition } = context;
  const syllables = word.syllables;
  if (syllables.length <= 1) return;

  const rootFinal = word.lexical
    ? word.lexical.rootSyllableStart + word.lexical.root.length - 1
    : syllables.length - 1;
  const lexical = word.lexical;
  const tripleReductionMultiplier = rootRepetition?.tripleReductionMultiplier ?? 1;
  const minimumNucleusSyllables = rootRepetition?.minimumNucleusSyllables ?? 3;
  const root = lexical && lexical.root.length >= minimumNucleusSyllables && tripleReductionMultiplier !== 1
    ? { start: lexical.rootSyllableStart, end: lexical.rootSyllableStart + lexical.root.length }
    : undefined;

  for (let si = 0; si < syllables.length; si++) {
    const syllable = syllables[si];
    const final = si === syllables.length - 1 || si === rootFinal;
    if (syllable.stress === "ˈ") continue;
    if (syllable.stress === "ˌ" && !config.reduceSecondaryStress) continue;

    let positionalMod = 1.0;
    if (config.positionalModifiers) {
      if (si === 0) positionalMod = config.positionalModifiers.wordInitial ?? 1.0;
      else if (si === syllables.length - 1) positionalMod = config.positionalModifiers.wordFinal ?? 1.0;
      else positionalMod = config.positionalModifiers.wordMedial ?? 1.0;
    }

    for (let i = 0; i < syllable.nucleus.length; i++) {
      const vowel = syllable.nucleus[i];
      const entry = rules.get(vowel.sound);
      if (!entry) continue;
      const { rule, target } = entry;
      const finalProbability = final ? optionalSetting(rule, "finalProbability") : undefined;
      if (vowel.tense && finalProbability === undefined) continue;
      if (syllable.stress === "ˌ" && secondaryStressBan?.includes(rule.target)) continue;

      let prob = (finalProbability ?? rule.probability * positionalMod) * codaMultiplier(rule, syllable);
      if (syllable.stress === "ˌ" && config.secondaryStressProbability != null) {
        prob *= config.secondaryStressProbability / 100;
      }
      prob = Math.min(100, Math.max(0, Math.round(prob)));
      if (i === 0 && vowel.sound !== rule.target && root && completesRootNucleusTriple(syllables, si, rule.target, root)) {
        prob *= tripleReductionMultiplier;
      }

      if (!target) continue;
      if (coinFlip(rand, prob)) {
        const reduced = clonePhoneme(target);
        reduced.reduced = true;
        syllable.nucleus[i] = reduced;
      }
    }
  }
};

/** @internal exported for testing */
export const _reduceUnstressedVowels = reduceUnstressedVowels;

function dropUnlessPrevocalic(syllables: Syllable[], sounds: ReadonlySet<string>): void {
  syllables.forEach((syllable, i) => {
    const vowelFollows = syllables[i + 1]?.onset.length === 0;
    syllable.coda = syllable.coda.filter(({ sound }, j) =>
      !sounds.has(sound) || (vowelFollows && j === syllable.coda.length - 1));
  });
}

export const realizePronunciation = (
  context: WordGenerationContext,
  pronunciation: PronunciationRuntimeConfig,
): void => {
  if (context.word.lexical) {
    context.word.syllables = cloneSyllables(context.word.lexical.syllables);
  }
  applyAspiration(context, pronunciation.aspiration);
  if (pronunciation.vowelReduction) {
    reduceUnstressedVowels(
      context,
      pronunciation.vowelReduction,
      context.rand,
      pronunciation.secondaryStressBan,
    );
  }
  dropUnlessPrevocalic(context.word.syllables, pronunciation.prevocalicOnly);
};
