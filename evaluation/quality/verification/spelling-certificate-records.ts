import assert from "node:assert/strict";
import { englishConfig } from "../../../src/config/english.js";
import { BaseSpelling, type SpellingPhone } from "../../../src/core/base-spelling.js";
import { spellingBoundaryContexts } from "../../../src/core/spelling-context.js";
import { createSpellingCoveragePlanner } from "../../../src/core/spelling-coverage.js";
import type { Grapheme } from "../../../src/types.js";

type RecordedChoice = [
  syllable: number, segment: SpellingPhone["segment"], sound: string, form: string,
  variant?: (grapheme: Grapheme) => boolean,
];

// Replay the selections recorded at the writer boundary. Both words have
// primary stress on the second syllable and no doubled graphemes.
function respell(choices: RecordedChoice[]): BaseSpelling {
  const phones: SpellingPhone[] = [];
  for (const [syllableIndex, segment, sound] of choices) {
    const phoneme = englishConfig.phonemes.find(entry => entry.sound === sound);
    assert.ok(phoneme, `missing English phone /${sound}/`);
    const segmentIndex = phones.filter(phone => phone.syllableIndex === syllableIndex && phone.segment === segment).length;
    phones.push({ id: phones.length, part: "root", syllableIndex, segment, segmentIndex, soundAtSpelling: sound,
      boundary: { phoneme, stress: syllableIndex === 1 ? "ˈ" : undefined } });
  }
  const base = new BaseSpelling(phones, true, true);
  const state = spellingBoundaryContexts(phones).map((context, id) => {
    const [, , sound, form, variant] = choices[id];
    const matches = englishConfig.graphemes.filter(entry =>
      entry.phoneme === sound && entry.form === form && (!variant || variant(entry)));
    assert.equal(matches.length, 1, `expected one recorded English /${sound}/ → ${form} variant`);
    const grapheme = matches[0];
    base.appendChoice(id, form, form, englishConfig.graphemes.indexOf(grapheme));
    return { ...context, grapheme, form };
  });
  assert.equal(createSpellingCoveragePlanner(englishConfig).apply(base, state, "base-before-word-rules").status, "respell");
  return base;
}

export function historicalSpellingRecords() {
  // English seed 156 at e8bac700: one certificate covers two replacements.
  const twoReplacements = respell([
    [0, "nucleus", "ə", "a"], [1, "onset", "θ", "th"], [1, "nucleus", "ɛ", "ea"],
    [2, "onset", "t", "t"], [2, "nucleus", "ɚ", "or"], [2, "coda", "tʃ", "tch"],
  ]).snapshot();
  assert.deepEqual(twoReplacements.edits.map(edit => [edit.before, edit.after]), [["tch", "ch"], ["or", "er"]]);

  // English seed 4770 at e8bac700: no-final-i consumes the certified i.
  const base = respell([
    [0, "onset", "k", "c", g => g.condition?.notRightContext?.includes("c-soft-vowel") === true],
    [0, "nucleus", "ə", "a"], [0, "coda", "n", "n"],
    [0, "coda", "s", "s", g => g.condition?.wordFinal === false],
    [1, "onset", "tʃ", "ch"], [1, "nucleus", "aɪ", "ye"],
  ]);
  const beforeWordRule = base.snapshot();
  assert.equal(beforeWordRule.surface, "canschi");
  assert.equal(beforeWordRule.cells.at(-1)?.origin.kind, "licensed");
  base.edit("word", base.length - 1, 1, "y", "spellingRule:no-final-i");
  return { twoReplacements, beforeWordRule, laterWordRule: base.snapshot() };
}
