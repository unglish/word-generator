import type { StressedRootOpening, UnstressedRootEnding, UnstressedRootRespelling } from "../config/language.js";
import type { Phoneme, Syllable, Word, WordGenerationContext } from "../types.js";
import type { BaseSpelling } from "./base-spelling.js";
import { allowedRootVowel, type NucleusRepairPolicy } from "./nucleus-repair.js";
import { traceStage } from "./trace.js";

type Ending = UnstressedRootEnding | UnstressedRootRespelling;

export function matchesEnding(root: readonly Syllable[], rule: Ending): boolean {
  if (root.length < 2) return false;
  const last = root[root.length - 1];
  const coda = typeof rule.coda === "string" ? [rule.coda] : rule.coda;
  return !last.stress && last.nucleus.length === 1 && last.nucleus[0].sound === rule.source
    && last.coda.length === coda.length && last.coda.every((p, i) => p.sound === coda[i])
    && !root[root.length - 2].nucleus.some(p => p.sound === rule.target);
}

/** Apply the reading to the replayed root before affix assembly and spelling. */
export function tryEnding(
  context: WordGenerationContext,
  policy: NucleusRepairPolicy,
  rule: Ending,
): boolean {
  const root = context.word.syllables;
  if (!matchesEnding(root, rule)) return false;
  const index = root.length - 1;
  const target = allowedRootVowel(policy, root, index, rule.target);
  if (!target) return false;
  const stage = "replacement" in rule ? "respellUnstressedEnding" : "readUnstressedEnding";
  const letters = "replacement" in rule ? rule.replacement : rule.letters;
  traceStage(context.trace, stage, context.word, () => {
    root[index].nucleus[0] = target;
    context.trace?.recordRepair(stage, rule.source, rule.target, letters);
  });
  return true;
}

export function matchesOpening(root: readonly Syllable[], rule: StressedRootOpening): boolean {
  if (root.length !== 2) return false;
  const [first, second] = root;
  return first.stress === "ˈ" && !first.onset.length && first.nucleus.length === 1
    && first.nucleus[0].sound === rule.source
    && (first.coda[0] ?? second.onset[0])?.sound === rule.following;
}

export function tryOpening(
  context: WordGenerationContext,
  policy: NucleusRepairPolicy,
  rule: StressedRootOpening,
): boolean {
  const root = context.word.syllables;
  if (!matchesOpening(root, rule) || policy.stress.nucleus.stressedNucleusBan?.includes(rule.target)) return false;
  const target = allowedRootVowel(policy, root, 0, rule.target);
  if (!target) return false;
  traceStage(context.trace, "readStressedOpening", context.word, () => {
    root[0].nucleus[0] = target;
    context.trace?.recordRepair("readStressedOpening", rule.source, rule.target, rule.letter);
  });
  return true;
}

type Reading = StressedRootOpening | Ending;

export function sourceEnding(base: BaseSpelling, rule: UnstressedRootRespelling): string | undefined {
  const spelling = base.surface();
  if (rule.protectedEndings.some(end => spelling.endsWith(end))) return undefined;
  return rule.spellings.find(end => spelling.endsWith(end));
}

/** The writer must independently produce the replacement. Compare its root and
 * the full word so that earlier graphemes, affixes and hyphenation stay intact. */
function onlyEndingRespelled(
  original: Word, revised: Word, base: BaseSpelling, replay: BaseSpelling, rule: UnstressedRootRespelling,
): boolean {
  const old = sourceEnding(base, rule);
  if (!old) return false;
  const root = base.surface();
  const stem = root.slice(0, -old.length);
  if (replay.surface() !== stem + rule.replacement) return false;

  const units = base.current().units;
  const next = replay.current().units;
  const split = units.length - rule.coda.length - 1;
  if (split < 0 || units.length !== next.length
    || units.slice(0, split).some((unit, i) => unit.selected !== next[i].selected)
    || units.slice(split).map(unit => unit.selected).join("") !== old
    || next.slice(split).map(unit => unit.selected).join("") !== rule.replacement) return false;

  const start = original.written.clean.indexOf(root);
  if (start < 0 || start !== original.written.clean.lastIndexOf(root)) return false;
  const prefix = original.written.clean.slice(0, start);
  const suffix = original.written.clean.slice(start + root.length);
  const hyphenated = original.written.hyphenated;
  return revised.written.clean === prefix + replay.surface() + suffix
    && hyphenated.endsWith(old + suffix)
    && revised.written.hyphenated === hyphenated.slice(0, -old.length - suffix.length) + rule.replacement + suffix;
}

function samePhones(before: Phoneme[], after: Phoneme[]): boolean {
  return before.length === after.length && before.every((p, i) =>
    p.sound === after[i].sound && p.aspirated === after[i].aspirated,
  );
}

function onlyVowelChanged(
  before: Syllable[],
  after: Syllable[],
  index: number,
  rule: Reading,
  surface = false,
): boolean {
  if (index < 0 || index >= before.length || before.length !== after.length) return false;
  return before.every((syllable, i) => {
    const revised = after[i];
    if (syllable.stress !== revised.stress || !samePhones(syllable.onset, revised.onset)
      || !samePhones(syllable.coda, revised.coda)) return false;
    if (i !== index) return samePhones(syllable.nucleus, revised.nucleus);
    const stressMatches = "letter" in rule ? syllable.stress === "ˈ" : !syllable.stress;
    const sound = revised.nucleus[0]?.sound;
    const matches = sound === rule.target || (surface && "reducedTarget" in rule && sound === rule.reducedTarget);
    return matches && stressMatches && syllable.nucleus.length === 1 && revised.nucleus.length === 1
      && syllable.nucleus[0].sound === rule.source
      && syllable.nucleus[0].aspirated === revised.nucleus[0].aspirated;
  });
}

export function preservesOtherSoundsAndLetters(
  original: Word,
  revised: Word,
  base: BaseSpelling,
  replay: BaseSpelling,
  rule: Reading,
): boolean {
  if ("replacement" in rule) {
    if (!onlyEndingRespelled(original, revised, base, replay, rule)) return false;
  } else {
    if (original.written.clean !== revised.written.clean || original.written.hyphenated !== revised.written.hyphenated
      || base.surface() !== replay.surface()) return false;
    const units = base.current().units;
    const alternatives = replay.current().units;
    if (units.length !== alternatives.length || units.some((u, i) => u.selected !== alternatives[i].selected)) return false;
  }

  const before = original.lexical;
  const after = revised.lexical;
  if (!before || !after || before.rootSyllableStart !== after.rootSyllableStart) return false;
  const opening = "letter" in rule;
  const index = opening ? 0 : before.root.length - 1;
  const at = before.rootSyllableStart + index;
  // Reduction or an affix can introduce a neighboring short vowel after the lexical check.
  const hasTarget = (index: number) => revised.syllables[index]?.nucleus.some(p => p.sound === rule.target);
  if ("letters" in rule && (hasTarget(at - 1) || hasTarget(at + 1))) return false;
  if (opening && (base.current().units[0]?.selected !== rule.letter || before.rootSyllableStart !== 0
    || !original.pronunciation.startsWith("ˈ" + rule.source)
    || revised.pronunciation !== "ˈ" + rule.target + original.pronunciation.slice(1 + rule.source.length))) return false;
  return onlyVowelChanged(before.root, after.root, index, rule)
    && onlyVowelChanged(before.syllables, after.syllables, at, rule)
    && onlyVowelChanged(original.syllables, revised.syllables, at, rule, true);
}
