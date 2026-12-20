import { describe, expect, it } from "vitest";
import {
  assessAttempt,
  isDecidedRejection,
  scoreGenerationAttempt,
} from "./length-semantics.js";

describe("phoneme-only attempt scoring and acceptance", () => {
  it("accepts only exact phoneme matches", () => {
    const exact = scoreGenerationAttempt(4, 4);
    expect(exact).toEqual({ phonemeDistance: 0, total: 0 });
    expect(assessAttempt(exact)).toEqual({ acceptedBy: "exact", failed: { phonemeTarget: false } });

    const miss = scoreGenerationAttempt(2, 4);
    expect(miss).toEqual({ phonemeDistance: 2, total: 4 });
    expect(assessAttempt(miss)).toEqual({ acceptedBy: null, failed: { phonemeTarget: true } });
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
