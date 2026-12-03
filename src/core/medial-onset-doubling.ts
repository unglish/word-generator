import type { DoublingConfig, LanguageConfig, MedialClosureSpelling } from "../config/language.js";
import type { Syllable, WordGenerationContext } from "../types.js";
import { isVowelChar } from "../utils/letters.js";
import type { BaseSpelling, SpellingPhone, SpellingUnit } from "./base-spelling.js";
import { countDoubledLetters } from "./hard-letter.js";
import { countOwnedDoublings } from "./medial-closure-quota.js";
import { scoreLetterLength } from "./length-semantics.js";
import { rewriteOrthographyTraceSurface } from "./orthography-trace.js";
import { measureSpellingBudgets } from "./spelling-budget.js";
import { createDoublingModel } from "./spelling-doubling.js";

interface SelectedRootSpelling {
  context: WordGenerationContext;
  baseSpelling: BaseSpelling;
  root: readonly Syllable[];
  projectAttachment?: (written: string) => { prefix: string; root: string; suffix: string };
}

type Rule = "medialOnsetDoubling" | "medialClosureSpelling";
type ResolvedForm = MedialClosureSpelling & { to: string };
type RootLength = keyof MedialClosureSpelling["probability"];

function spellingPass(
  rule: Rule,
  vowels: Readonly<Record<string, string>>,
  forms: readonly MedialClosureSpelling[],
  model: ReturnType<typeof createDoublingModel>,
) {
  const bySound = new Map<string, Map<string, ResolvedForm>>();
  for (const form of forms) {
    const sources = bySound.get(form.phoneme) ?? new Map<string, ResolvedForm>();
    for (const from of form.from) {
      const to = model.medialClosureForm(form.phoneme, from, form.to);
      if (to) sources.set(from, { ...form, to });
    }
    if (sources.size) bySound.set(form.phoneme, sources);
  }
  return { rule, vowels, bySound };
}

function replaceSpelling(word: string, index: number, length: number, form: string): string {
  return word.slice(0, index) + form + word.slice(index + length);
}

function replaceInHyphenated(hyphenated: string, before: string, index: number, length: number, form: string) {
  if (hyphenated.replaceAll("&shy;", "") !== before) return;
  const parts = hyphenated.split("&shy;");
  for (const [partIndex, part] of parts.entries()) {
    if (index < part.length) {
      if (index + length > part.length) return;
      parts[partIndex] = replaceSpelling(part, index, length, form);
      return parts.join("&shy;");
    }
    index -= part.length;
  }
}

/** A following vowel may own several letters, as in the er of badger. */
function followerProbability(
  form: ResolvedForm, length: RootLength, written: string, start: number, owner: SpellingPhone, base: BaseSpelling,
): number {
  const rate = form.probability[length];
  const restricted = form.beforeVowelLetters || form.requireFollowingConsonant;
  if (!restricted && !form.probabilityByVowelLetters) return rate;
  let end = start;
  while (end < written.length && isVowelChar(written[end], end, written)) {
    if (base.letterSource(end)?.id !== owner.id) return restricted ? 0 : rate;
    end++;
  }
  const letters = written.slice(start, end);
  if ((form.beforeVowelLetters && !form.beforeVowelLetters.includes(letters)) ||
      (form.requireFollowingConsonant && end === written.length)) return 0;
  return form.probabilityByVowelLetters?.[letters] ?? rate;
}

function permitsTenseFinal(form: ResolvedForm, written: string, start: number, next: SpellingPhone, base: BaseSpelling): boolean {
  const exception = form.allowBeforeTenseFinal;
  if (next.soundAtSpelling !== exception?.phoneme || !exception.spellings.includes(written.slice(start))) return false;
  for (let i = start; i < written.length; i++) if (base.letterSource(i)?.id !== next.id) return false;
  return true;
}

function medialProbability(
  selected: SelectedRootSpelling, unit: SpellingUnit, start: number, form: ResolvedForm,
  pass: ReturnType<typeof spellingPass>, doubling: DoublingConfig,
): number {
  const { root, baseSpelling, context } = selected;
  const phone = baseSpelling.current().phones[unit.choiceId];
  const left = root[phone.syllableIndex - 1];
  const right = root[phone.syllableIndex];
  if (!left.stress || left.coda.length || left.nucleus.length !== 1 || right.onset.length !== 1) return 0;
  const sound = left.nucleus[0];
  const vowel = pass.vowels[sound.sound];
  const written = context.word.written.clean;
  if (!vowel || written[start - 1] !== vowel || doubling.neverDoubleAfter?.includes(vowel) ||
      (doubling.suppressAfterReduction && sound.reduced)) return 0;
  const previous = baseSpelling.letterSource(start - 1);
  if (previous?.id !== phone.id - 1 || baseSpelling.letterSource(start - 2)?.id === previous.id) return 0;

  const end = start + unit.selected.length;
  const next = baseSpelling.letterSource(end);
  if (next?.id !== phone.id + 1 || next.segment !== "nucleus" || !isVowelChar(written[end], end, written)) return 0;
  const finalIndex = (context.word.lexical?.rootSyllableStart ?? 0) + phone.syllableIndex;
  const final = context.word.syllables;
  if (!final[finalIndex - 1]?.stress || final[finalIndex - 1].nucleus[0]?.sound !== sound.sound) return 0;
  if (doubling.suppressBeforeTense && (right.nucleus[0]?.tense || final[finalIndex]?.nucleus[0]?.tense) &&
      (final[finalIndex]?.nucleus[0]?.sound !== next.soundAtSpelling ||
       !permitsTenseFinal(form, written, end, next, baseSpelling))) return 0;

  if (pass.rule === "medialOnsetDoubling") {
    if (doubling.trigger === "lax-vowel" && sound.tense !== false) return 0;
    const finalOnly = doubling.finalDoublingOnly;
    const blockedByFinal = phone.syllableIndex === root.length - 1 && finalOnly?.length && !finalOnly.includes(phone.soundAtSpelling);
    const blockedByStress = !right.stress && doubling.unstressedModifier === 0;
    if (!blockedByFinal && !blockedByStress) return 0;
  }
  const length = root.length === 2 ? "two" : root.length === 3 ? "three" : "longer";
  return followerProbability(form, length, written, end, next, baseSpelling);
}

function recordExpansion(
  selected: SelectedRootSpelling, unit: SpellingUnit, start: number, form: string, after: string, hyphenated: string, rule: Rule,
): void {
  const { context, baseSpelling } = selected;
  const written = context.word.written;
  const before = written.clean;
  baseSpelling.respellSelection(start, unit, form, rule);
  written.clean = after;
  written.hyphenated = hyphenated;
  const trace = context.trace;
  if (!trace) return;
  const orthography = trace.orthographyTrace;
  if (orthography?.surface === before) {
    const owners = orthography.chars.map(char => char.unitId);
    owners.splice(start, unit.selected.length, ...Array<number>(form.length).fill(unit.choiceId));
    rewriteOrthographyTraceSurface(trace, after, owners);
  }
  trace.baseSpelling = baseSpelling.snapshot();
  trace.recordLetterRespelling(unit.choiceId, { form, rule });
  trace.recordRepair(rule, before, after, `selection ${unit.choiceId}`);
}

export function createMedialOnsetDoubler(config: LanguageConfig) {
  const doubling = config.doubling;
  const policy = doubling?.medialOnset;
  if (!doubling?.enabled || doubling.probability <= 0 || !policy) return;
  const model = createDoublingModel(doubling);
  const ordinary = doubling.realizations?.filter(r => r.scope !== "medial-closure");
  const doubledForms = [...new Set(ordinary?.map(r => r.to) ?? Object.values(doubling.doubledForms ?? {}))];
  const ordinaryForms = (ordinary ?? []).filter(r => r.phoneme === r.from && r.to === r.from.repeat(2) &&
    r.reading.kind === "single-phone" && policy.consonants.includes(r.from) && !doubling.neverDouble.includes(r.from))
    .map(r => ({ phoneme: r.phoneme, from: [r.from], to: r.to, probability: policy.probability }));
  const passes = [spellingPass("medialOnsetDoubling", policy.nucleusSpellings, ordinaryForms, model)];
  const closure = policy.closureSpellings;
  if (closure) passes.push(spellingPass("medialClosureSpelling", closure.nucleusSpellings, closure.forms, model));
  const active = passes.filter(p => p.bySound.size);
  if (!active.length) return;

  const targets = config.syllableStructure.letterLengthTargets;
  const budgets = config.writtenFormConstraints;
  function staysWithinBudgets(before: string, after: string): boolean {
    if (!budgets) return true;
    const measured = measureSpellingBudgets(after, budgets);
    if (!measured.exceeded.length) return true;
    const previous = measureSpellingBudgets(before, budgets);
    return measured.exceeded.every(key => measured.values[key] <= previous.values[key]);
  }

  return (selected: SelectedRootSpelling): void => {
    const { context, baseSpelling, root, projectAttachment } = selected;
    if (root.length < 2) return;
    const { cells, units, phones } = baseSpelling.current();
    const written = context.word.written;
    for (const pass of active) {
      const isClosure = pass.rule === "medialClosureSpelling";
      // Adding a closure policy must not change an existing ordinary doubling decision.
      let used = isClosure ? undefined : Math.max(countDoubledLetters(written.clean, doubledForms),
        units.filter(unit => model.isDirectForm(phones[unit.choiceId].soundAtSpelling, unit.afterDoubling)).length);
      if (used !== undefined && used >= doubling.maxPerWord) continue;
      for (let start = 1; start + 1 < cells.length; start++) {
        const unit = baseSpelling.intactSelectionAt(start);
        if (!unit) continue;
        const phone = phones[unit.choiceId];
        if (phone.segment !== "onset" || phone.syllableIndex === 0 || baseSpelling.hadDoublingRoll(unit.choiceId)) continue;
        const from = unit.selected;
        const form = pass.bySound.get(phone.soundAtSpelling)?.get(from);
        if (!form || unit.afterDoubling !== from) continue;
        const probability = medialProbability(selected, unit, start, form, pass, doubling);
        if (probability <= 0) continue;
        const before = written.clean;
        const to = form.to;
        if (scoreLetterLength(before.length, root.length, targets) !==
            scoreLetterLength(before.length + to.length - from.length, root.length, targets)) continue;
        used ??= countOwnedDoublings(baseSpelling, model.isDirectForm);
        if (used >= doubling.maxPerWord) break;
        baseSpelling.recordDoublingRoll(unit.choiceId);
        if (context.rand() * 100 >= probability) continue;

        const after = replaceSpelling(before, start, from.length, to);
        const edit = { start, unit, to };
        const nextUsed: number = isClosure ? countOwnedDoublings(baseSpelling, model.isDirectForm, edit) : used + 1;
        if (nextUsed > doubling.maxPerWord) continue;
        const hyphenated = replaceInHyphenated(written.hyphenated, before, start, from.length, to);
        if (hyphenated === undefined || !staysWithinBudgets(before, after)) continue;
        if (projectAttachment) {
          const oldParts = projectAttachment(before);
          const newParts = projectAttachment(after);
          const end = start + from.length;
          const projectedQuota = isClosure ? countOwnedDoublings(baseSpelling, model.isDirectForm, edit, newParts.root) :
            countDoubledLetters(newParts.root, doubledForms);
          if (oldParts.root.slice(0, end + 1) !== before.slice(0, end + 1) ||
              newParts.root !== replaceSpelling(oldParts.root, start, from.length, to) ||
              oldParts.prefix !== newParts.prefix || oldParts.suffix !== newParts.suffix ||
              projectedQuota > doubling.maxPerWord ||
              !staysWithinBudgets(oldParts.prefix + oldParts.root + oldParts.suffix,
                newParts.prefix + newParts.root + newParts.suffix)) continue;
        }
        recordExpansion(selected, unit, start, to, after, hyphenated, pass.rule);
        used = nextUsed;
        if (used >= doubling.maxPerWord) break;
        start += to.length - 1;
      }
    }
  };
}
