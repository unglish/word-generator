import { describe, expect, it } from "vitest";
import { BaseSpelling } from "./base-spelling.js";

describe("BaseSpelling", () => {
  it("gives the same units, cells and surface with and without tracing", () => {
    const phones = ["θ", "ə"].map((soundAtSpelling, id) => ({
      id, part: "root" as const, syllableIndex: 0, segment: "coda" as const, segmentIndex: id, soundAtSpelling,
    }));
    const [untraced, traced] = [false, true].map((trace) => {
      const spelling = new BaseSpelling(phones, trace);
      spelling.appendChoice(0, "th", "th");
      expect(spelling.surface()).toBe("th");
      spelling.appendChoice(1, "", "");
      return spelling.snapshot();
    });
    expect(untraced).toEqual(traced);
    expect(traced.units.map((unit) => unit.sourceCellIds)).toEqual([[0, 1], []]);
  });
});
