import { expect, it } from "vitest";
import { validateSelection } from "../../scripts/audit-rejection-trace.js";
import { findExample } from "../../src/test-support/find-example.js";
import { legacyGenerator } from "../../src/test-support/legacy-english.js";

it.each([
  { rule: "medialOnsetDoubling", firstSeed: 0, limit: 500 },
  { rule: "medialClosureSpelling", firstSeed: 2_145, limit: 3_000 },
])("audits the selected root length before $rule", ({ rule, firstSeed, limit }) => {
  const { word } = findExample(candidate =>
    candidate.trace?.baseSpelling?.edits.some(edit => edit.rule === rule) ?? false, { generator: legacyGenerator,
    property: `a bare disyllable with an edit from ${rule}`,
    options: { syllableCount: 2, morphology: false }, firstSeed, limit,
  });
  const selection = word.trace!.selection!;
  expect(selection.selected.letters).toBe(word.written.clean.length - 1);
  expect(() => validateSelection(word, selection)).not.toThrow();
  const surfaceLength = { ...selection, selected: { ...selection.selected, letters: word.written.clean.length } };
  expect(() => validateSelection(word, surfaceLength)).toThrow("Inconsistent selection trace");
});
