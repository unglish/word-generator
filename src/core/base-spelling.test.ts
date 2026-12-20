import { describe, expect, it } from "vitest";
import { BaseSpelling } from "./base-spelling.js";

describe("BaseSpelling state and history retention", () => {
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
    expect(on.surface).toBe("he");
    expect(on.unresolvedCells).toBe(1);
  });

  it("rejects mismatched surface assertions", () => {
    const phones = [{ id: 0, part: "root" as const, syllableIndex: 0, segment: "nucleus" as const, segmentIndex: 0, soundAtSpelling: "a" }];
    const state = new BaseSpelling(phones, true);
    state.appendChoice(0, "a", "a");
    expect(() => state.assertSurface("b")).toThrow();
  });
});
