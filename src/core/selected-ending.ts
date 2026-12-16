import type { StressedRootOpening } from "../config/language.js";
import type { Phoneme, Syllable, Word, WordGenerationContext } from "../types.js";
import type { BaseSpelling } from "./base-spelling.js";
import { allowedRootVowel, type NucleusRepairPolicy } from "./nucleus-repair.js";
import { traceStage } from "./trace.js";

export function matchesOpening(root: readonly Syllable[], rule: StressedRootOpening): boolean {
  if (root.length !== 2) return false;
  const [first, second] = root;
  return first.stress === "ˈ" && !first.onset.length && first.nucleus.length === 1
    && first.nucleus[0].sound === rule.source
    && (first.coda[0] ?? second.onset[0])?.sound === rule.following;
}

/** Apply the reading to the replayed root before spelling. */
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

function samePhones(before: Phoneme[], after: Phoneme[]): boolean {
  return before.length === after.length && before.every((p, i) =>
    p.sound === after[i].sound && p.aspirated === after[i].aspirated,
  );
}

function onlyVowelChanged(
  before: Syllable[],
  after: Syllable[],
  rule: StressedRootOpening,
): boolean {
  if (before.length === 0 || before.length !== after.length) return false;
  return before.every((syllable, i) => {
    const revised = after[i];
    if (syllable.stress !== revised.stress || !samePhones(syllable.onset, revised.onset)
      || !samePhones(syllable.coda, revised.coda)) return false;
    if (i !== 0) return samePhones(syllable.nucleus, revised.nucleus);
    const sound = revised.nucleus[0]?.sound;
    return sound === rule.target && syllable.stress === "ˈ" && syllable.nucleus.length === 1 && revised.nucleus.length === 1
      && syllable.nucleus[0].sound === rule.source
      && syllable.nucleus[0].aspirated === revised.nucleus[0].aspirated;
  });
}

export function preservesOtherSoundsAndLetters(
  original: Word,
  revised: Word,
  base: BaseSpelling,
  replay: BaseSpelling,
  rule: StressedRootOpening,
): boolean {
  if (original.written.clean !== revised.written.clean || original.written.hyphenated !== revised.written.hyphenated
    || base.surface() !== replay.surface()) return false;
  const units = base.current().units;
  const alternatives = replay.current().units;
  if (units.length !== alternatives.length || units.some((u, i) => u.selected !== alternatives[i].selected)) return false;

  const before = original.lexical;
  const after = revised.lexical;
  if (!before || !after || before.rootSyllableStart !== after.rootSyllableStart) return false;
  if (base.current().units[0]?.selected !== rule.letter || before.rootSyllableStart !== 0
    || !original.pronunciation.startsWith("ˈ" + rule.source)
    || revised.pronunciation !== "ˈ" + rule.target + original.pronunciation.slice(1 + rule.source.length)) return false;
  return onlyVowelChanged(before.root, after.root, rule)
    && onlyVowelChanged(before.syllables, after.syllables, rule)
    && onlyVowelChanged(original.syllables, revised.syllables, rule);
}
