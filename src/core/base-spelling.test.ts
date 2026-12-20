import { describe, expect, it } from "vitest";
import { generateWord } from "../index.js";
import { BaseSpelling } from "./base-spelling.js";
import type { BaseSpellingTrace, SpellingCell } from "./base-spelling.js";
import { verifyBaseSpellingEvidence } from "./spelling-evidence.js";
import { expectSameWordsAndDraws } from "../test-support/expect-same-draws.js";

function expectLedgerReplay(base: BaseSpellingTrace): void {
  const cellsById = new Map<number, SpellingCell>();
  const remember = (cell: SpellingCell): void => {
    if (cellsById.has(cell.id)) expect(cell).toBe(cellsById.get(cell.id));
    else cellsById.set(cell.id, cell);
  };
  base.cells.forEach(remember);
  for (const edit of base.edits) {
    edit.input.forEach(remember);
    edit.output.forEach(remember);
  }

  let cells: SpellingCell[] = [];
  const createdIds = new Set<number>();
  for (const unit of base.units) {
    expect(unit.sourceCellIds).toHaveLength(unit.afterDoubling.length);
    for (const [offset, id] of unit.sourceCellIds.entries()) {
      expect(createdIds.has(id)).toBe(false);
      createdIds.add(id);
      const cell = cellsById.get(id)!;
      expect(cell).toEqual({ id, text: unit.afterDoubling[offset], origin: { kind: "selection", unitId: unit.id, offset } });
      cells.push(cell);
    }
  }
  for (const [id, edit] of base.edits.entries()) {
    expect(edit.id).toBe(id);
    expect(cells.slice(edit.start, edit.start + edit.input.length)).toEqual(edit.input);
    edit.input.forEach((cell, index) => expect(cell).toBe(cells[edit.start + index]));
    expect(edit.before).toBe(edit.input.map(cell => cell.text).join(""));
    expect(edit.after).toBe(edit.output.map(cell => cell.text).join(""));
    const sourceUnitIds = [...new Set(edit.input.flatMap(cell => cell.origin.kind === "selection" ? [cell.origin.unitId] : cell.origin.sourceUnitIds))];
    for (const cell of edit.output) {
      expect(createdIds.has(cell.id)).toBe(false);
      createdIds.add(cell.id);
      expect(cell.origin).toEqual({ kind: "rewrite", editId: id, sourceUnitIds, ownership: "unresolved" });
    }
    cells = cells.slice(0, edit.start).concat(edit.output, cells.slice(edit.start + edit.input.length));
  }
  expect(cells).toEqual(base.cells);
  cells.forEach((cell, index) => expect(cell).toBe(base.cells[index]));
  expect(base.surface).toBe(cells.map(cell => cell.text).join(""));
  expect(base.unresolvedCells).toBe(cells.filter(cell => cell.origin.kind === "rewrite").length);
}

describe("exact base-spelling provenance", () => {
  it("records a replayable version-1 ledger for the fitted writer without changing untraced output", () => {
    for (let seed = 0; seed < 100; seed++) {
      const word = generateWord({ seed, trace: true });
      const base = word.trace!.baseSpelling!;
      expect(base.version).toBe(1);
      expectLedgerReplay(base);
      expect(() => verifyBaseSpellingEvidence(base)).not.toThrow();
      if (!word.trace!.summary.morphologyApplied) expect(base.surface).toBe(word.written.clean);
      const { trace, ...traced } = word;
      expect(trace).toBeDefined();
      expect(traced).toEqual(generateWord({ seed, trace: false }));
    }
  });

  it("keeps public-API trace on/off output and stage draws equal", () => {
    for (let seed = 281; seed < 281 + 100; seed++) {
      expectSameWordsAndDraws(
        () => generateWord({ seed, morphology: false, trace: true }),
        () => generateWord({ seed, morphology: false }),
        `seed ${seed}`,
      );
    }
  });

  it("keeps live IDs and cells identical when historical event retention is off", () => {
    const phones = [{ id: 0, part: "root" as const, syllableIndex: 0, segment: "coda" as const, segmentIndex: 0, soundAtSpelling: "θ" }];
    const states = [new BaseSpelling(phones, false), new BaseSpelling(phones, true)];
    for (const state of states) {
      state.appendChoice(0, "th", "th");
      state.edit("word", 0, 1, "", "cut");
      state.edit("word", 1, 0, "e", "insert");
      state.assertSurface("he");
    }
    const [off, on] = states.map(state => state.snapshot());
    expect(off.cells).toEqual(on.cells);
    expect(off.units).toEqual(on.units);
    expect(off.edits).toEqual([]);
    expect(on.edits).toHaveLength(2);
  });

  it("rejects a rewrite cell that claims an owning selection in a version-1 ledger", () => {
    const phone = { id: 0, part: "root" as const, syllableIndex: 1, segment: "onset" as const, segmentIndex: 0, soundAtSpelling: "tʃ" };
    const state = new BaseSpelling([phone], true);
    state.appendChoice(0, "ch", "ch");
    state.edit("word", 0, 1, "tc", "probe");
    const trace = state.snapshot();
    expect(() => verifyBaseSpellingEvidence(trace)).not.toThrow();
    for (const cell of trace.edits[0].output) {
      if (cell.origin.kind !== "rewrite") throw new Error("Expected a rewritten cell");
      cell.origin.spellingUnitId = 0;
    }
    expect(() => verifyBaseSpellingEvidence(trace)).toThrow(/rewrite ancestry is not ownership/);
  });
});
