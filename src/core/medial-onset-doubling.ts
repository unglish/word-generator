import type { DoublingConfig, LanguageConfig, MedialOnsetDoubling } from "../config/language.js";
import type { Syllable, WordGenerationContext } from "../types.js";
import { isVowelChar } from "../utils/letters.js";
import type { BaseSpelling, SpellingPhone } from "./base-spelling.js";
import { scoreLetterLength } from "./length-semantics.js";
import { measureSpellingBudgets } from "./spelling-budget.js";
import { createDoublingModel } from "./spelling-doubling.js";
import { countDoubledLetters } from "./hard-letter.js";
import { rewriteOrthographyTraceSurface } from "./orthography-trace.js";

const rule = "medialOnsetDoubling";

interface SelectedRootSpelling {
  context: WordGenerationContext;
  baseSpelling: BaseSpelling;
  root: readonly Syllable[];
  projectAttachment?: (written: string) => { prefix: string; root: string; suffix: string };
}

type ClosureSpelling = NonNullable<MedialOnsetDoubling["closureSpellings"]>["forms"][number];

function expansionPass(
  doubling: DoublingConfig,
  forms: readonly ClosureSpelling[],
  vowels: Readonly<Record<string, string>>,
  doubledForms: readonly string[],
  ordinary: boolean,
) {
  type Resolved = Pick<ClosureSpelling, "before" | "probability"> & { to: string };
  const bySound = new Map<string, Map<string, Resolved>>();
  for (const form of forms) {
    const sources = bySound.get(form.phoneme) ?? new Map<string, Resolved>();
    for (const from of form.from) {
      let to = form.to;
      if (to === undefined) {
        if (doubling.neverDouble.includes(form.phoneme) || doubling.neverDouble.includes(from)) continue;
        to = doubling.realizations?.find(r => r.phoneme === form.phoneme && r.from === from &&
          r.reading.kind === "single-phone")?.to;
      }
      if (to) sources.set(from, { to, before: form.before, probability: form.probability });
    }
    bySound.set(form.phoneme, sources);
  }
  return { bySound, vowels, doubledForms, ordinary };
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

/** Both the original and the affixed word must still have the stressed short vowel. */
function matchesShortVowel(
  selected: SelectedRootSpelling,
  phone: SpellingPhone,
  index: number,
  end: number,
  vowels: Readonly<Record<string, string>>,
  requireLax: boolean,
  doubling: NonNullable<LanguageConfig["doubling"]>,
): boolean {
  const { root, baseSpelling, context } = selected;
  const left = root[phone.syllableIndex - 1];
  const right = root[phone.syllableIndex];
  if (!left?.stress || left.coda.length || left.nucleus.length !== 1 || right.onset.length !== 1) return false;
  const sound = left.nucleus[0];
  const vowel = vowels[sound.sound];
  const written = context.word.written.clean;
  if (!vowel || written[index - 1] !== vowel || doubling.neverDoubleAfter?.includes(vowel) ||
      (requireLax && sound.tense !== false) || (doubling.suppressAfterReduction && sound.reduced)) return false;

  const previous = baseSpelling.letterSource(index - 1);
  const next = baseSpelling.letterSource(end);
  if (previous?.id !== phone.id - 1 || baseSpelling.letterSource(index - 2)?.id === previous.id ||
      next?.id !== phone.id + 1 || next.segment !== "nucleus" || !isVowelChar(written[end], end, written)) return false;

  const finalIndex = (context.word.lexical?.rootSyllableStart ?? 0) + phone.syllableIndex;
  const final = context.word.syllables;
  return !!final[finalIndex - 1]?.stress && final[finalIndex - 1].nucleus[0]?.sound === sound.sound &&
    !(doubling.suppressBeforeTense && (right.nucleus[0]?.tense || final[finalIndex]?.nucleus[0]?.tense));
}

function recordExpansion(
  selected: SelectedRootSpelling, phone: SpellingPhone, start: number, from: string, to: string, after: string, hyphenated: string,
): void {
  const { context, baseSpelling } = selected;
  const written = context.word.written;
  const before = written.clean;
  baseSpelling.edit("word", start, from.length, to, rule);
  written.clean = after;
  written.hyphenated = hyphenated;
  const trace = context.trace;
  if (!trace) return;
  const orthography = trace.orthographyTrace;
  if (orthography?.surface === before) {
    const owners = orthography.chars.map(char => char.unitId);
    owners.splice(start, from.length, ...Array<number>(to.length).fill(phone.id));
    rewriteOrthographyTraceSurface(trace, after, owners);
  }
  trace.baseSpelling = baseSpelling.snapshot();
  trace.recordLetterRespelling(phone.id, { form: to, rule });
  trace.recordRepair(rule, before, after, `selection ${phone.id}`);
}

export function createMedialOnsetDoubler(config: LanguageConfig) {
  const doubling = config.doubling;
  const policy = doubling?.medialOnset;
  if (!doubling?.enabled || doubling.probability <= 0 || !policy) return;
  const ordinaryForms = (doubling.realizations ?? [])
    .filter(({ phoneme, from, to, reading }) => phoneme === from && to === from.repeat(2) && reading.kind === "single-phone" &&
      policy.consonants.includes(from) && !doubling.neverDouble.includes(from))
    .map(({ phoneme, from, to }) => ({ phoneme, from: [from], to, probability: policy.probability }));
  const doubledForms = [...new Set(doubling.realizations?.map(realization => realization.to)
    ?? Object.values(doubling.doubledForms ?? {}))];
  const passes: ReturnType<typeof expansionPass>[] = [];
  if (ordinaryForms.length) passes.push(expansionPass(doubling, ordinaryForms, policy.nucleusSpellings, doubledForms, true));
  const closure = policy.closureSpellings;
  if (closure?.forms.length) {
    passes.push(expansionPass(doubling, closure.forms, closure.nucleusSpellings,
      [...new Set([...doubledForms, ...closure.forms.flatMap(form => form.to ?? [])])], false));
  }
  if (!passes.length) return;
  const finalOnly = new Set(doubling.finalDoublingOnly);
  const model = createDoublingModel(doubling);
  const targets = config.syllableStructure.letterLengthTargets;
  const budgets = config.writtenFormConstraints;

  function staysWithinBudgets(before: string, after: string): boolean {
    if (!budgets) return true;
    const measured = measureSpellingBudgets(after, budgets);
    if (!measured.exceeded.length) return true;
    const previous = measureSpellingBudgets(before, budgets);
    return measured.exceeded.every(key => measured.values[key] <= previous.values[key]);
  }

  // The ordinary pass has first use of its historical draws and quota.
  return (selected: SelectedRootSpelling): void => {
    const { context, baseSpelling, root, projectAttachment } = selected;
    if (root.length < 2) return;
    const length = root.length === 2 ? "two" : root.length === 3 ? "three" : "longer";
    const { cells, units, phones } = baseSpelling.current();
    const written = context.word.written;
    let count = units.filter(unit => model.isDirectForm(phones[unit.phoneIds[0]].soundAtSpelling, unit.afterDoubling)).length;

    for (const pass of passes) {
      if (pass.ordinary && policy.probability[length] <= 0) continue;
      count = Math.max(count, countDoubledLetters(written.clean, pass.doubledForms));
      if (count >= doubling.maxPerWord) return;
      for (let index = 1; index + 1 < cells.length; index++) {
        const origin = cells[index].origin;
        if (origin.kind !== "selection" || origin.offset !== 0) continue;
        const unit = units[origin.unitId];
        const phone = phones[unit.phoneIds[0]];
        if (phone.segment !== "onset" || phone.syllableIndex === 0) continue;
        const from = unit.selected;
        const spelling = pass.bySound.get(phone.soundAtSpelling)?.get(from);
        if (!spelling || unit.afterDoubling !== from) continue;
        const end = index + from.length;
        if (end >= cells.length || (spelling.before && cells[end].text !== spelling.before)) continue;
        if (pass.ordinary) {
          const blockedByFinal = phone.syllableIndex === root.length - 1 && finalOnly.size > 0 && !finalOnly.has(from);
          const blockedByStress = !root[phone.syllableIndex].stress && doubling.unstressedModifier === 0;
          if (!blockedByFinal && !blockedByStress) continue;
        }
        // Only replace an intact, single selection. Inferred ownership after a rewrite is insufficient.
        if (unit.sourceCellIds.some((id, offset) => cells[index + offset]?.id !== id)) continue;
        const requireLax = pass.ordinary && doubling.trigger === "lax-vowel";
        if (!matchesShortVowel(selected, phone, index, end, pass.vowels, requireLax, doubling)) continue;

        const to = spelling.to;
        const probability = spelling.probability[length];
        const before = written.clean;
        if (probability <= 0 || scoreLetterLength(before.length, root.length, targets) !==
            scoreLetterLength(before.length + to.length - from.length, root.length, targets)) continue;
        if (context.rand() * 100 >= probability) continue;
        const after = replaceSpelling(before, index, from.length, to);
        if (!pass.ordinary && countDoubledLetters(after, pass.doubledForms) > doubling.maxPerWord) continue;
        const hyphenated = replaceInHyphenated(written.hyphenated, before, index, from.length, to);
        if (hyphenated === undefined || !staysWithinBudgets(before, after)) continue;
        if (projectAttachment) {
          const oldParts = projectAttachment(before);
          const newParts = projectAttachment(after);
          if (oldParts.root.slice(0, end + 1) !== before.slice(0, end + 1) ||
              newParts.root !== replaceSpelling(oldParts.root, index, from.length, to) ||
              oldParts.prefix !== newParts.prefix || oldParts.suffix !== newParts.suffix ||
              countDoubledLetters(newParts.root, pass.doubledForms) > doubling.maxPerWord ||
              !staysWithinBudgets(oldParts.prefix + oldParts.root + oldParts.suffix,
                newParts.prefix + newParts.root + newParts.suffix)) continue;
        }
        recordExpansion(selected, phone, index, from, to, after, hyphenated);
        count++;
        if (count >= doubling.maxPerWord) return;
        index += to.length - 1;
      }
    }
  };
}
