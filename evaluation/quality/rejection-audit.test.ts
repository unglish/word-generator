import { describe, expect, it } from "vitest";
import { validateSelection } from "../../scripts/audit-rejection-trace.js";
import { findExample } from "../../src/test-support/find-example.js";
import type { SpellingEdit } from "../../src/core/base-spelling.js";
import type { SelectionTrace } from "../../src/core/trace.js";
import type { Word } from "../../src/types.js";

function withLetters(selection: SelectionTrace, letters: number): SelectionTrace {
  return { ...selection, selected: { ...selection.selected, letters } };
}

describe("audit:rejections selection check", () => {
  const { word } = findExample(candidate => candidate.trace?.selection !== undefined, {
    property: "a bare disyllable with a selection trace",
    options: { syllableCount: 2, morphology: false }, limit: 200,
  });
  const selection = word.trace!.selection!;

  it("accepts a bare word whose selected root length is its spelled length", () => {
    expect(selection.selected.letters).toBe(word.written.clean.length);
    expect(() => validateSelection(word, selection)).not.toThrow();
  });

  it("rejects a selected root length that differs from the spelling", () => {
    for (const letters of [word.written.clean.length - 1, word.written.clean.length + 1]) {
      expect(() => validateSelection(word, withLetters(selection, letters)), `letters ${letters}`)
        .toThrow("Inconsistent selection trace");
    }
  });

  // `--generator-root` can audit a checkout from before #669, where a medial
  // spelling edit added letters after the root was selected.
  it("subtracts letters a pre-#669 medial spelling edit added", () => {
    const baseSpelling = word.trace!.baseSpelling!;
    const edit: SpellingEdit = { phase: "word", id: 0, rule: "medialOnsetDoubling", start: 0,
      input: [], output: [], before: "t", after: "tt" };
    const older: Word = { ...word, trace: { ...word.trace!, baseSpelling: { ...baseSpelling, edits: [...baseSpelling.edits, edit] } } };
    expect(() => validateSelection(older, withLetters(selection, word.written.clean.length - 1))).not.toThrow();
    expect(() => validateSelection(older, selection)).toThrow("Inconsistent selection trace");
  });
});
