import { describe, expect, it } from "vitest";
import { isDecidedRejection, scoreGenerationAttempt } from "./length-semantics.js";

describe("phoneme-only attempt scoring", () => {
  it("scores the distance from the phoneme target", () => {
    expect(scoreGenerationAttempt(4, 4)).toEqual({ phonemeDistance: 0, total: 0 });
    expect(scoreGenerationAttempt(2, 4)).toEqual({ phonemeDistance: 2, total: 4 });
  });

  it("decides a miss only when it cannot beat the best score", () => {
    expect(isDecidedRejection(0, 0)).toBe(false);
    expect(isDecidedRejection(0, Infinity)).toBe(false);
    expect(isDecidedRejection(5, Infinity)).toBe(false);
    expect(isDecidedRejection(1, 2)).toBe(true);
    expect(isDecidedRejection(1, 1.5)).toBe(true);
    expect(isDecidedRejection(1, 2.5)).toBe(false);
  });
});
