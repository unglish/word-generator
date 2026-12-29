import { matchesPhoneme } from "../../utils/phonemes.js";
import { cloneSyllables } from "../lexical.js";
import type { Phoneme, Syllable, WordGenerationContext } from "../../types.js";
import {
  type Affix,
  type AffixSyllable,
  type AllomorphVariant,
  type BoundarySyllableCondition,
  type BoundaryTransform,
  type MorphologyConfig,
  type MorphophonemicRule,
  type StressNucleusRules,
  type StressRule,
  type SyllableStressLevel,
  type SyllableWeight,
} from "../../config/language.js";
import { optionalSetting } from "../../config/optional-setting.js";
import getWeightedOption from "../../utils/getWeightedOption.js";
import { resolveWeightedPhonemes } from "../phonotactic-tables.js";
import { WordHarmony, type VowelHarmony } from "../vowel-harmony.js";
import { readFinalE } from "./final-e.js";
import type { MorphologyPlan, NonBareMorphologyPlan } from "./plan.js";
import { snapshotAffixForm, snapshotWrittenParts, type AffixForm, type MorphologyResult, type MorphologyWrittenPart, type ResolvedAffix } from "./realization.js";
import {
  evaluateMorphophonemicReplacement,
  type MorphophonemicEvaluation,
  type MorphophonemicGuardRuntime,
} from "./morphophonemic-guard.js";

interface GeneratorRuntime extends MorphophonemicGuardRuntime {
  morphology?: MorphologyConfig;
  resolvedStress?: { readonly rule?: StressRule; readonly nucleus?: StressNucleusRules };
  vowelHarmony?: VowelHarmony;
}

function realizeBoundaryHiatus(
  rt: GeneratorRuntime,
  context: WordGenerationContext,
  left: Syllable,
  right: Syllable,
  boundary: "prefix-root" | "root-suffix",
  rightSyllableIndex: number,
  fallbackEnabled: boolean,
): void {
  if (left.coda.length > 0 || right.onset.length > 0) return;
  const bridges = rt.morphology?.boundaryPolicy?.fallbackBridgeOnsets ?? [];
  const options: [Phoneme, number][] = fallbackEnabled
    ? resolveWeightedPhonemes(bridges, rt.phonemeBySound)
    : [];
  const bridge = options.length ? getWeightedOption(options, context.rand) : undefined;
  if (bridge) {
    right.onset.unshift(bridge);
    context.trace?.recordStructural({
      event: boundary === "prefix-root" ? "morphPrefixHiatusFallback" : "morphSuffixHiatusFallback",
      inserted: bridge.sound,
      syllableIndex: rightSyllableIndex,
    });
  }
  if (left.nucleus.length > 0 && right.nucleus.length > 0) {
    context.trace?.recordStructural({
      event: "morphHiatusDecision",
      boundary,
      leftSyllableIndex: rightSyllableIndex - 1,
      rightSyllableIndex,
      leftNucleus: left.nucleus.map((p) => p.sound),
      rightNucleus: right.nucleus.map((p) => p.sound),
      fallbackEnabled,
      outcome: bridge ? "inserted" : fallbackEnabled ? "no-bridge-candidate" : "preserved",
      inserted: bridge?.sound,
    });
  }
}

type BoundarySegment = "onset" | "nucleus" | "coda";

interface BoundarySegmentRef {
  syllableIndex: number;
  segment: BoundarySegment;
  index: number;
  phoneme: Phoneme;
}

function getBoundarySegmentRef(
  syllables: Syllable[],
  isPrefix: boolean,
  target: MorphophonemicRule["target"] = "edge",
): BoundarySegmentRef | undefined {
  if (syllables.length === 0) return undefined;
  if (target === "nucleus") {
    const syllableIndex = isPrefix ? 0 : syllables.length - 1;
    const syl = syllables[syllableIndex];
    if (!syl.nucleus.length) return undefined;
    const index = isPrefix ? 0 : syl.nucleus.length - 1;
    return { syllableIndex, segment: "nucleus", index, phoneme: syl.nucleus[index] };
  }
  const order: readonly BoundarySegment[] = isPrefix ? ["onset", "nucleus", "coda"] : ["coda", "nucleus", "onset"];
  const start = isPrefix ? 0 : syllables.length - 1;
  const end = isPrefix ? syllables.length : -1;
  const step = isPrefix ? 1 : -1;
  for (let i = start; i !== end; i += step) {
    for (const segment of order) {
      const list = syllables[i][segment];
      if (!list.length) continue;
      const index = isPrefix ? 0 : list.length - 1;
      return { syllableIndex: i, segment, index, phoneme: list[index] };
    }
  }
  return undefined;
}

export interface BoundaryTransformApplication {
  written: string;
  affixWritten?: string;
  fired: string[];
}

function syllableStressLevel(syllable: Syllable): SyllableStressLevel {
  if (syllable.stress === "ˈ") return "primary";
  if (syllable.stress === "ˌ") return "secondary";
  return "unstressed";
}

export function matchesBoundarySyllable(condition: BoundarySyllableCondition, syllable: Syllable | undefined): boolean {
  if (!syllable) return false;
  if (condition.stress && !condition.stress.includes(syllableStressLevel(syllable))) return false;
  const { nucleus, coda } = condition;
  if (nucleus && (!syllable.nucleus.length || !syllable.nucleus.every((p) => matchesPhoneme(p, nucleus)))) return false;
  if (coda) {
    const finalCoda = syllable.coda.at(-1);
    return finalCoda !== undefined && matchesPhoneme(finalCoda, coda);
  }
  return true;
}

export function matchesAffixHost(affix: Pick<Affix, "hostCondition">, boundarySyllable: Syllable | undefined): boolean {
  return !affix.hostCondition?.length || affix.hostCondition.some((c) => matchesBoundarySyllable(c, boundarySyllable));
}

function matchesFinalE(transform: BoundaryTransform, rootWritten: string, boundarySyllable: Syllable | undefined): boolean {
  const finalE = optionalSetting(transform, "finalE");
  if (!finalE) return true;
  const role = readFinalE(rootWritten, boundarySyllable);
  return role !== undefined && finalE.includes(role);
}

function copyFrozenPattern(pattern: RegExp): RegExp {
  const Pattern = (pattern.constructor as RegExpConstructor)?.[Symbol.species] ?? RegExp;
  const fields = Object.getOwnPropertyDescriptors(pattern);
  Reflect.deleteProperty(fields, "lastIndex");

  // Babel copies capture names in its constructor. Other subclasses store
  // them in fields that can differ even when the source and flags match.
  try {
    const copy = new Pattern(pattern, pattern.flags);
    if (copy.source === pattern.source && copy.flags === pattern.flags &&
        copy.lastIndex === 0 && Object.getOwnPropertyDescriptor(copy, "lastIndex")?.writable) {
      return Object.defineProperties(copy, fields);
    }
  } catch {
    // The subclass has no copy constructor.
  }
  return Object.defineProperties(Reflect.construct(RegExp, [pattern], Pattern), fields);
}

function fromStart<T>(pattern: RegExp, run: (pattern: RegExp) => T): T {
  if (!pattern.global && !pattern.sticky) return run(pattern);
  if (!Object.getOwnPropertyDescriptor(pattern, "lastIndex")?.writable) return run(copyFrozenPattern(pattern));

  // Only the original instance is guaranteed to have the subclass's private state.
  const saved = pattern.lastIndex;
  try {
    pattern.lastIndex = 0;
    return run(pattern);
  } finally {
    pattern.lastIndex = saved;
  }
}

export function applyBoundaryTransformsDetailed(
  rootWritten: string,
  transforms: BoundaryTransform[],
  boundarySyllable?: Syllable,
  resolvedAffixWritten?: string,
): BoundaryTransformApplication {
  const firedNames: string[] = [];
  let result = rootWritten;
  let affixWritten: string | undefined;
  for (let i = 0; i < transforms.length; i++) {
    const t = transforms[i];
    if (optionalSetting(t, "blockedBy")?.some((name) => firedNames.includes(name))) continue;
    const affixMatch = optionalSetting(t, "affixMatch");
    const currentAffixWritten = affixWritten ?? resolvedAffixWritten;
    if (affixMatch && (currentAffixWritten === undefined || !fromStart(affixMatch, re => re.test(currentAffixWritten)))) continue;
    const conditions = optionalSetting(t, "boundarySyllable");
    if (conditions && !conditions.some((c) => matchesBoundarySyllable(c, boundarySyllable))) continue;
    if (!matchesFinalE(t, result, boundarySyllable)) continue;
    // Even an unchanged match can block another transform or set the affix.
    if (fromStart(t.match, re => re.test(result))) {
      result = fromStart(t.match, re => result.replace(re, t.replace));
      firedNames.push(t.name);
      affixWritten = optionalSetting(t, "affixWritten") ?? affixWritten;
    }
  }
  return { written: result, affixWritten, fired: firedNames };
}

function allomorphSpecificity(variant: AllomorphVariant): number {
  const cond = variant.phonologicalCondition;
  return (cond ? (cond.manner || cond.place ? 0 : 1) : 2) + (variant.boundarySyllable ? -0.5 : 0);
}

function matchesAllomorph(
  variant: AllomorphVariant,
  phoneme: Phoneme | undefined,
  boundarySyllable: Syllable | undefined,
): boolean {
  const { phonologicalCondition: pCond, boundarySyllable: sCond } = variant;
  if (!pCond && !sCond) return false;
  if (pCond && (phoneme === undefined || !matchesPhoneme(phoneme, pCond))) return false;
  return !sCond || matchesBoundarySyllable(sCond, boundarySyllable);
}

export function resolveAllomorph(
  affix: Affix,
  phoneme: Phoneme | undefined,
  boundarySyllable: Syllable | undefined,
): ResolvedAffix {
  let selected: { variant: AllomorphVariant; index: number } | undefined;
  let bestSpec = Infinity;
  if (affix.allomorphs?.length) {
    for (let index = 0; index < affix.allomorphs.length; index++) {
      const variant = affix.allomorphs[index];
      const spec = allomorphSpecificity(variant);
      if (spec >= bestSpec) continue;
      if (matchesAllomorph(variant, phoneme, boundarySyllable)) {
        bestSpec = spec;
        selected = { variant, index };
      }
    }
  }
  const form = selected ? { ...selected.variant, written: selected.variant.written ?? affix.written } : affix;
  return {
    planned: snapshotAffixForm(affix),
    resolved: snapshotAffixForm(form),
    allomorphIndex: selected?.index ?? null,
    boundaryPhoneme: phoneme
      ? { sound: phoneme.sound, voiced: phoneme.voiced, mannerOfArticulation: phoneme.mannerOfArticulation, placeOfArticulation: phoneme.placeOfArticulation }
      : undefined,
  };
}

/** Whether a rule puts a vowel here. Outside a nucleus, a symbol that a consonant shares means the consonant. */
function placesVowel({ onset, coda }: GeneratorRuntime["positionPhonemes"], replaceSound: string, segment: BoundarySegmentRef["segment"] | undefined): boolean {
  return segment === "nucleus" || ![...onset, ...coda].some(({ sound }) => sound === replaceSound);
}

/** Every vowel that a suffix can bring to a word: in its forms, in the rules it applies, and in the root vowel it replaces. */
export function suffixVowels(suffix: Affix, positionPhonemes: GeneratorRuntime["positionPhonemes"]): string[] {
  const forms: Pick<AffixForm, "syllables">[] = [suffix, ...suffix.allomorphs ?? []];
  const stressed = optionalSetting(suffix, "stressedNucleus");
  return [
    ...forms.flatMap(({ syllables }) => syllables ?? []).flatMap(({ nucleus }) => nucleus),
    ...(suffix.morphophonemicRules ?? []).flatMap(({ target, replaceSound }) =>
      replaceSound && placesVowel(positionPhonemes, replaceSound, target === "nucleus" ? target : undefined) ? [replaceSound] : []),
    ...(suffix.openFinalNucleusReplacements ?? []).flatMap(({ replacements }) => replacements.map(([sound]) => sound)),
    ...(stressed ? [stressed] : []),
  ];
}

/** Change the suffix's vowels to the word's group. A consonant can share a vowel's symbol, so leave those alone. */
function matchSuffixVowels(suffix: ResolvedAffix, harmony: WordHarmony): ResolvedAffix {
  const { resolved } = suffix;
  if (!harmony.follows || !resolved.syllables?.length) return suffix;
  const syllables = resolved.syllables.map((syllable) => ({ ...syllable, nucleus: syllable.nucleus.map((sound) => harmony.match(sound)) }));
  const phonemes = syllables.flatMap(({ onset, nucleus, coda }) => [...onset, ...nucleus, ...coda]);
  return { ...suffix, resolved: { ...resolved, phonemes, syllables } };
}

function traceSuffixVowels(context: WordGenerationContext, affix: Affix, { allomorphIndex, resolved }: ResolvedAffix): void {
  const trace = context.trace?.morphologyTrace;
  if (!trace) return;
  const { phonemes } = allomorphIndex === null ? affix : affix.allomorphs![allomorphIndex];
  if (phonemes.every((sound, i) => sound === resolved.phonemes[i])) return;
  (trace.vowelHarmony ??= []).push({ suffix: affix.written, before: [...phonemes], after: resolved.phonemes });
}

function affixSyllablesToSyllables(templates: AffixSyllable[], resolve: (sound: string) => Phoneme, allowStress = true): Syllable[] {
  return templates.map((t) => ({
    onset: t.onset.map(resolve),
    nucleus: t.nucleus.map(resolve),
    coda: t.coda.map(resolve),
    stress: allowStress && t.stress === "secondary" ? "ˌ" : undefined,
  }));
}

function isHeavy(syllable: Syllable, next: Syllable, weight: SyllableWeight): boolean {
  const vowel = syllable.nucleus.at(-1)?.sound ?? "";
  if (syllable.nucleus.length > 1 || weight.longVowels.includes(vowel)) return true;
  const consonants = syllable.coda.length + next.onset.length + (weight.rhoticVowels?.includes(vowel) ? 1 : 0);
  return consonants >= 2;
}

/** Whether the suffix leaves the light syllable before it and stresses the one before that. */
function skipsLastRootSyllable(syllables: Syllable[], suffixStart: number, rootStart: number, weight: SyllableWeight | undefined): boolean {
  const last = suffixStart - 1;
  return weight !== undefined && last > rootStart && syllables[last].stress !== "ˈ"
    && !isHeavy(syllables[last], syllables[suffixStart], weight);
}

function attractStress(syllables: Syllable[], suffixStart: number, rootStart: number, weight: SyllableWeight | undefined): void {
  const last = suffixStart - 1;
  const skips = skipsLastRootSyllable(syllables, suffixStart, rootStart, weight);
  for (const syl of syllables) if (syl.stress === "ˈ") syl.stress = "ˌ";
  if (!skips) {
    syllables[last].stress = "ˈ";
    return;
  }
  // The root syllables beside the new main stress lose theirs: personal, not PER-SON-al.
  syllables[last].stress = undefined;
  syllables[last - 1].stress = "ˈ";
  if (last - 2 >= rootStart) syllables[last - 2].stress = undefined;
}

function adjustStress(syllables: Syllable[], affix: Affix, indices: number[], isPrefix: boolean, rootStart = 0): void {
  const { stressEffect } = affix;
  if (!indices.length) return;
  const first = indices[0];
  if (stressEffect === "none") {
    const distant = optionalSetting(affix, "pullDistantStress");
    if (!distant || isPrefix) return;
    const main = syllables.findIndex((syllable) => syllable.stress === "ˈ");
    if (main >= 0 && first - main > distant.beyond) attractStress(syllables, first, rootStart, distant.weight);
    return;
  }
  if (stressEffect === "primary" || stressEffect === "primary-no-clash") {
    for (const syl of syllables) if (syl.stress === "ˈ") syl.stress = "ˌ";
    syllables[first].stress = "ˈ";
    if (stressEffect === "primary-no-clash" && first > 0) syllables[first - 1].stress = undefined;
  } else if (stressEffect === "secondary") {
    syllables[first].stress = "ˌ";
  } else if (stressEffect === "attract-preceding" && !isPrefix && first > 0) {
    attractStress(syllables, first, rootStart, optionalSetting(affix, "skipLightSyllable"));
  }
}

interface FiredMorphophonemicRule {
  rule: string;
  affix: string;
  boundary: "prefix-root" | "root-suffix";
  soundBefore?: string;
  soundAfter?: string;
  writtenBefore?: string;
  writtenAfter?: string;
}

interface PreparedMorphophonemicRule {
  rule: MorphophonemicRule;
  event: FiredMorphophonemicRule;
  /** Where in the root the sound changed, and to what. */
  resounded?: BoundarySegmentRef;
}

export interface PreparedMorphology {
  plan: MorphologyPlan;
  prefix?: ResolvedAffix;
  suffix?: ResolvedAffix;
  harmony: WordHarmony;
  /** Whether attaching the suffix put the main stress on another syllable. */
  suffixMovedStress: boolean;
  prefixWritten: string;
  suffixWritten: string;
  rootSyllableStart: number;
  rules: PreparedMorphophonemicRule[];
  evaluations?: MorphophonemicEvaluation[];
  /** A suffix joined to the whole word so far, whose syllables `host` keeps. */
  second?: { prepared: PreparedMorphology; host: Syllable[] };
}

interface MorphophonemicPolicyContext {
  rt: MorphophonemicGuardRuntime;
  prefix?: AffixForm;
  suffix?: AffixForm;
  affixIndex: number;
  evaluations: MorphophonemicEvaluation[];
}

function matchesRuleContext(rule: MorphophonemicRule, phoneme: Phoneme, boundarySyllable: Syllable | undefined): boolean {
  if (rule.phonologicalCondition && !matchesPhoneme(phoneme, rule.phonologicalCondition)) return false;
  const conditions = optionalSetting(rule, "boundarySyllable");
  return !conditions?.length || conditions.some((c) => matchesBoundarySyllable(c, boundarySyllable));
}

function prepareMorphophonemicRules(
  rt: GeneratorRuntime,
  rootSyllables: Syllable[],
  affix: Affix,
  isPrefix: boolean,
  harmony: WordHarmony,
  policy?: MorphophonemicPolicyContext,
  only?: MorphophonemicRule["target"],
  stressBan?: readonly string[],
): PreparedMorphophonemicRule[] {
  const rules = affix.morphophonemicRules;
  if (!rules?.length) return [];
  const sortedRules = rules
    .map((rule, ruleIndex) => ({ rule, ruleIndex }))
    .sort((a, b) => (a.rule.priority ?? 100) - (b.rule.priority ?? 100));
  const prepared: PreparedMorphophonemicRule[] = [];
  const boundary = isPrefix ? "prefix-root" : "root-suffix";
  const resolvePhoneme = phonemeResolver(rt);

  for (let i = 0; i < sortedRules.length; i++) {
    const { rule, ruleIndex } = sortedRules[i];
    if (only && (rule.target ?? "edge") !== only) continue;
    const ref = getBoundarySegmentRef(rootSyllables, isPrefix, rule.target ?? "edge");
    const harmonizes = rt.vowelHarmony && rule.replaceSound && ref && placesVowel(rt.positionPhonemes, rule.replaceSound, ref.segment);
    const replaceSound = harmonizes ? harmony.match(rule.replaceSound!) : rule.replaceSound;
    const evaluation: MorphophonemicEvaluation | undefined = policy
      ? {
        ruleIndex,
        affixIndex: policy.affixIndex,
        boundary,
        rule: rule.name,
        outcome: "target-unavailable",
        ...(ref
          ? {
            target: { syllableIndex: ref.syllableIndex, segment: ref.segment, index: ref.index },
            soundBefore: ref.phoneme.sound,
            soundProposed: replaceSound ?? ref.phoneme.sound,
          }
          : {}),
      }
      : undefined;
    if (evaluation) policy!.evaluations.push(evaluation);
    if (!ref) continue;
    if (!matchesRuleContext(rule, ref.phoneme, rootSyllables.at(isPrefix ? 0 : -1))) {
      if (evaluation) evaluation.outcome = "condition-not-matched";
      continue;
    }
    if (replaceSound && rootSyllables[ref.syllableIndex].stress === "ˈ" && stressBan?.includes(replaceSound)) {
      if (evaluation) evaluation.outcome = "rejected";
      continue;
    }
    if (evaluation) evaluation.outcome = replaceSound ? "identity" : "written-only";
    const event: FiredMorphophonemicRule = { rule: rule.name, affix: affix.written, boundary };
    if (replaceSound && replaceSound !== ref.phoneme.sound) {
      const next = resolvePhoneme(replaceSound);
      if (policy && evaluation) {
        evaluation.guard = evaluateMorphophonemicReplacement(
          policy.rt, rootSyllables, evaluation.target!, next, policy.prefix, policy.suffix, resolvePhoneme);
        evaluation.outcome = evaluation.guard.accepted ? "accepted" : "rejected";
        if (!evaluation.guard.accepted) continue;
      }
      rootSyllables[ref.syllableIndex][ref.segment][ref.index] = next;
      if (harmonizes) harmony.settle([next.sound]);
      event.soundBefore = ref.phoneme.sound;
      event.soundAfter = next.sound;
      prepared.push({ rule, event, resounded: { ...ref, phoneme: next } });
      continue;
    }
    prepared.push({ rule, event });
  }
  return prepared;
}

function attachZeroSyllableAffix(
  variant: AffixForm | undefined,
  affixSyllables: Syllable[],
  rootSyllables: Syllable[],
  isPrefix: boolean,
  resolvePhoneme: (sound: string) => Phoneme,
): void {
  if (!variant || variant.syllableCount !== 0) return;
  const target = isPrefix ? rootSyllables[0].onset : rootSyllables[rootSyllables.length - 1].coda;
  if (!affixSyllables.length && variant.phonemes.length) {
    for (const s of variant.phonemes) {
      if (isPrefix) target.unshift(resolvePhoneme(s));
      else target.push(resolvePhoneme(s));
    }
  } else if (affixSyllables.length) {
    for (const syl of affixSyllables) {
      const phones = [...syl.onset, ...syl.nucleus, ...syl.coda];
      if (isPrefix) target.unshift(...phones);
      else target.push(...phones);
    }
    affixSyllables.length = 0;
  }
}

/** Pick the suffix's form again after stress moved in the root: *documentary* ends like *binary*. */
function refitSuffix(
  word: Syllable[],
  start: number,
  affix: Affix,
  phoneme: Phoneme | undefined,
  current: ResolvedAffix,
  resolvePhoneme: (sound: string) => Phoneme,
  harmony: WordHarmony,
): ResolvedAffix {
  const listed = resolveAllomorph(affix, phoneme, word[start - 1]);
  if (listed.allomorphIndex === current.allomorphIndex || !listed.resolved.syllables?.length) return current;
  const refit = matchSuffixVowels(listed, harmony);
  const form = affixSyllablesToSyllables(refit.resolved.syllables!, resolvePhoneme);
  // Joining the vowels may already have given the suffix an onset.
  form[0].onset = word[start].onset;
  word.splice(start, word.length - start, ...form);
  return refit;
}

function phonemeResolver(rt: GeneratorRuntime): (sound: string) => Phoneme {
  return (sound) => rt.phonemeBySound.get(sound) ?? {
    sound, voiced: true, mannerOfArticulation: "midVowel", placeOfArticulation: "central", startWord: 1, midWord: 1, endWord: 1,
  };
}

export function prepareMorphology(rt: GeneratorRuntime, context: WordGenerationContext, plan: NonBareMorphologyPlan, harmony?: WordHarmony): PreparedMorphology;
export function prepareMorphology(rt: GeneratorRuntime, context: WordGenerationContext, plan: MorphologyPlan, harmony?: WordHarmony): PreparedMorphology | undefined;
export function prepareMorphology(
  rt: GeneratorRuntime, context: WordGenerationContext, plan: MorphologyPlan,
  harmony = new WordHarmony(rt.vowelHarmony, context.word.syllables),
): PreparedMorphology | undefined {
  if (plan.template === "bare") return undefined;
  const syllables = context.word.syllables;
  const prefix = plan.prefix ? resolveAllomorph(plan.prefix, getBoundarySegmentRef(syllables, true)?.phoneme, syllables[0]) : undefined;
  const suffixNeighbor = getBoundarySegmentRef(syllables, false)?.phoneme;
  let suffix = plan.suffix ? matchSuffixVowels(resolveAllomorph(plan.suffix, suffixNeighbor, syllables.at(-1)), harmony) : undefined;
  const prefixVariant = prefix?.resolved;
  const suffixVariant = suffix?.resolved;
  const resolvePhoneme = phonemeResolver(rt);

  const evaluations: MorphophonemicEvaluation[] | undefined =
    rt.morphology?.morphophonemicPolicy?.preserveClusterLegality ? [] : undefined;
  const rules: PreparedMorphophonemicRule[] = [];
  for (const [affix, isPrefix, list] of [
    [plan.prefix, true, rt.morphology?.prefixes],
    [plan.suffix, false, rt.morphology?.suffixes],
  ] as const) {
    const active = isPrefix ? prefixVariant : suffixVariant;
    if (!affix || !active) continue;
    const policy = evaluations
      ? { rt, prefix: prefixVariant, suffix: suffixVariant, affixIndex: list?.indexOf(affix) ?? -1, evaluations }
      : undefined;
    rules.push(...prepareMorphophonemicRules(rt, syllables, affix, isPrefix, harmony, policy));
  }

  const allowStress = rt.resolvedStress?.rule !== "none";
  const prefixSyllables = prefixVariant?.syllables?.length ? affixSyllablesToSyllables(prefixVariant.syllables, resolvePhoneme, allowStress) : [];
  const suffixSyllables = suffixVariant?.syllables?.length ? affixSyllablesToSyllables(suffixVariant.syllables, resolvePhoneme, allowStress) : [];
  attachZeroSyllableAffix(suffixVariant, suffixSyllables, syllables, false, resolvePhoneme);
  attachZeroSyllableAffix(prefixVariant, prefixSyllables, syllables, true, resolvePhoneme);

  if (prefixSyllables.length && syllables.length) {
    realizeBoundaryHiatus(rt, context, prefixSyllables[prefixSyllables.length - 1], syllables[0], "prefix-root", prefixSyllables.length,
      rt.morphology?.boundaryPolicy?.enablePrefixRootFallback ?? true);
  }
  if (suffixSyllables.length && syllables.length) {
    realizeBoundaryHiatus(rt, context, syllables[syllables.length - 1], suffixSyllables[0], "root-suffix", prefixSyllables.length + syllables.length,
      rt.morphology?.boundaryPolicy?.enableRootSuffixFallback ?? true);
  }

  const prefixIndices = prefixSyllables.map((_, i) => i);
  const suffixIndices = suffixSyllables.map((_, i) => prefixSyllables.length + syllables.length + i);
  context.word.syllables = [...prefixSyllables, ...syllables, ...suffixSyllables];
  const mainStress = () => context.word.syllables.findIndex(({ stress }) => stress === "ˈ");
  let suffixMovedStress = false;
  if (allowStress && plan.prefix && prefixIndices.length) adjustStress(context.word.syllables, plan.prefix, prefixIndices, true);
  if (allowStress && plan.suffix && suffix && suffixIndices.length) {
    const lastStress = syllables.at(-1)?.stress;
    const stressBefore = mainStress();
    adjustStress(context.word.syllables, plan.suffix, suffixIndices, false, prefixSyllables.length);
    suffixMovedStress = mainStress() !== stressBefore;
    if (syllables.at(-1)?.stress !== lastStress) {
      suffix = refitSuffix(context.word.syllables, suffixIndices[0], plan.suffix, suffixNeighbor, suffix, resolvePhoneme, harmony);
    }
  }
  if (plan.suffix && suffix) traceSuffixVowels(context, plan.suffix, suffix);

  return {
    plan,
    prefix,
    suffix,
    harmony,
    suffixMovedStress,
    prefixWritten: prefixVariant?.written ?? "",
    suffixWritten: suffix?.resolved.written ?? "",
    rootSyllableStart: prefixSyllables.length,
    rules,
    ...(evaluations ? { evaluations } : {}),
  };
}

/** Join a second suffix to the finished word, as if the word were its root. */
export function prepareSecondSuffix(rt: GeneratorRuntime, context: WordGenerationContext, prepared: PreparedMorphology, second: Affix): void {
  const first = prepared.plan.suffix!;
  const host = cloneSyllables(context.word.syllables);
  const last = context.word.syllables.at(-1)!;
  // One "l" is heard in *finally*, though two are written.
  const onset = second.syllables?.[0]?.onset[0];
  if (onset !== undefined && last.coda.at(-1)?.sound === onset) last.coda.pop();
  const index = context.word.syllables.length - 1;
  const plan = { template: "suffixed", suffix: second } as const;
  if (rt.vowelHarmony) prepared.harmony.settle(suffixVowels(second, rt.positionPhonemes));
  prepared.second = { prepared: prepareMorphology(rt, context, plan, prepared.harmony), host };
  const stressed = optionalSetting(first, "stressedNucleus");
  const syllable = context.word.syllables[index];
  if (stressed && syllable.stress === "ˈ") syllable.nucleus = [phonemeResolver(rt)(prepared.harmony.match(stressed))];
}

function withAffixWritten(resolved: ResolvedAffix | undefined, affixWritten: string | undefined): ResolvedAffix | undefined {
  return !resolved || affixWritten === undefined ? resolved : { ...resolved, resolved: { ...resolved.resolved, written: affixWritten } };
}

export interface AttachedRootWritten {
  written: string;
  prefixOverride?: string;
  suffixOverride?: string;
  fired: FiredMorphophonemicRule[];
}

/**
 * Apply the suffix's vowel rules again after stress repair replaces the vowel
 * beside it (*human*, *humanity*). The lexical root keeps the repaired vowel.
 * With vowel harmony the counterpart of a rule's vowel may be banned under stress, and then the word keeps it too.
 */
export function changeRepairedVowel(rt: GeneratorRuntime, context: WordGenerationContext, prepared: PreparedMorphology, rootLength: number): void {
  const { plan, prefix, suffix, rootSyllableStart, evaluations } = prepared;
  if (!plan.suffix) return;
  const root = context.word.syllables.slice(rootSyllableStart, rootSyllableStart + rootLength);
  const policy = evaluations
    ? {
      rt, prefix: prefix?.resolved, suffix: suffix?.resolved, evaluations,
      affixIndex: rt.morphology?.suffixes.indexOf(plan.suffix) ?? -1,
    }
    : undefined;
  const stressBan = rt.vowelHarmony && rt.resolvedStress?.nucleus?.stressedNucleusBan;
  prepared.rules.push(...prepareMorphophonemicRules(
    rt, root, plan.suffix, false, prepared.harmony, policy, "nucleus", stressBan));
}

/** The root as it sounds beside its affixes, so a softened c is not spelled as a hard one. */
function applySoundChanges(root: readonly Syllable[], rules: readonly PreparedMorphophonemicRule[]): readonly Syllable[] {
  if (!rules.some((rule) => rule.resounded)) return root;
  const changed = cloneSyllables(root);
  for (const { event, resounded } of rules) {
    if (!resounded) continue;
    const phones = changed[resounded.syllableIndex][resounded.segment];
    // A later stress repair may already have replaced the vowel.
    if (phones[resounded.index]?.sound === event.soundBefore) phones[resounded.index] = resounded.phoneme;
  }
  return changed;
}

export function attachRootWritten(prepared: PreparedMorphology, rootWritten: string, root: readonly Syllable[]): AttachedRootWritten {
  const { plan, prefix, suffix } = prepared;
  const prefixVariant = prefix?.resolved;
  const suffixVariant = suffix?.resolved;
  let written = rootWritten;
  let prefixOverride: string | undefined;
  let suffixOverride: string | undefined;
  const fired: FiredMorphophonemicRule[] = [];
  for (const { rule, event } of prepared.rules) {
    const { writtenMatch, writtenReplace } = rule;
    const before = written;
    if (writtenMatch && writtenReplace !== undefined) {
      written = fromStart(writtenMatch, re => before.replace(re, writtenReplace));
    }
    if (written !== before) {
      fired.push({ ...event, writtenBefore: before, writtenAfter: written });
    } else if (event.soundAfter !== undefined) {
      fired.push({ ...event });
    }
  }
  const joined = applySoundChanges(root, prepared.rules);
  if (plan.prefix?.boundaryTransforms) {
    const transformed = applyBoundaryTransformsDetailed(written, plan.prefix.boundaryTransforms, joined[0], prefixVariant?.written);
    written = transformed.written;
    prefixOverride = transformed.affixWritten;
  }
  if (plan.suffix?.boundaryTransforms) {
    const transformed = applyBoundaryTransformsDetailed(written, plan.suffix.boundaryTransforms, joined.at(-1), suffixVariant?.written);
    written = transformed.written;
    suffixOverride = transformed.affixWritten;
  }
  return { written, prefixOverride, suffixOverride, fired };
}

/** The root's syllables with the stress they carry in the whole word, which a suffix may have moved. */
function withWordStress(root: readonly Syllable[], word: readonly Syllable[], rootStart: number): Syllable[] {
  return root.map((syllable, i) => ({ ...syllable, stress: word[rootStart + i]?.stress }));
}

export function writeMorphology(context: WordGenerationContext, prepared: PreparedMorphology, root: readonly Syllable[]): MorphologyResult {
  const { prefix, suffix } = prepared;
  const { written: rootWritten, prefixOverride, suffixOverride, fired } = attachRootWritten(
    prepared, context.word.written.clean, withWordStress(root, context.word.syllables, prepared.rootSyllableStart));
  const prefixWritten = prefixOverride ?? prepared.prefixWritten;
  const suffixWritten = suffixOverride ?? prepared.suffixWritten;
  const resolvedPrefix = withAffixWritten(prefix, prefixOverride);
  const resolvedSuffix = withAffixWritten(suffix, suffixOverride);
  if (context.trace?.morphologyTrace && fired.length > 0) context.trace.morphologyTrace.alternations = fired;
  context.word.written.clean = prefixWritten + rootWritten + suffixWritten;
  const parts: MorphologyWrittenPart[] = [];
  if (resolvedPrefix) parts.push({ role: "prefix", text: prefixWritten });
  parts.push({ role: "root", text: rootWritten });
  if (resolvedSuffix) parts.push({ role: "suffix", text: suffixWritten });
  context.word.written.hyphenated = parts.filter((part) => part.role === "root" || part.text).map((part) => part.text).join("-");
  if (context.trace?.morphologyTrace) {
    context.trace.morphologyTrace.realization = {
      prefix: resolvedPrefix,
      suffix: resolvedSuffix,
      assembledParts: snapshotWrittenParts(parts),
      emittedParts: snapshotWrittenParts(parts),
    };
  }
  if (prepared.second) addSecondSuffix(context, prepared.second, parts);
  return { prefix: resolvedPrefix, suffix: resolvedSuffix, parts };
}

function addSecondSuffix(context: WordGenerationContext, { prepared, host }: NonNullable<PreparedMorphology["second"]>, parts: MorphologyWrittenPart[]): void {
  const { written, suffixOverride } = attachRootWritten(prepared, context.word.written.clean, host);
  // The join can change the end of the first suffix, as in *real-iti-es*.
  const before = parts.slice(0, -1).reduce((length, part) => length + part.text.length, 0);
  parts.at(-1)!.text = written.slice(before);
  parts.push({ role: "suffix", text: suffixOverride ?? prepared.suffixWritten });
  context.word.written.clean = parts.map((part) => part.text).join("");
  context.word.written.hyphenated = parts.filter((part) => part.role === "root" || part.text).map((part) => part.text).join("-");
  const realization = context.trace?.morphologyTrace?.realization;
  if (realization) realization.assembledParts.push({ role: "suffix", text: prepared.suffixWritten });
}

export function applyMorphology(rt: GeneratorRuntime, context: WordGenerationContext, plan: MorphologyPlan): MorphologyResult {
  const root = cloneSyllables(context.word.syllables);
  const prepared = prepareMorphology(rt, context, plan);
  return prepared ? writeMorphology(context, prepared, root) : { parts: [{ role: "root", text: context.word.written.clean }] };
}
