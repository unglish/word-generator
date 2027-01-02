import { describe, expect, it } from "vitest";
import { createSeededRng } from "../../index.js";
import { blendCounts, distribution, draw, drawAccepted, reweight } from "./distribution.js";

const rows = [["h", 4], ["w", 2], ["t", 1], ["n", 1]] as const;
/** What each of `count` evenly spaced random numbers draws. */
const picks = <T>(weights: readonly (readonly [T, number])[], count: number): T[] =>
  Array.from({ length: count }, (_, i) => draw(distribution(weights), () => (i + 0.5) / count));

describe("weighted draws", () => {
  it("give each value its share of the random numbers, in order", () => {
    expect(picks(rows, 8).join("")).toBe("hhhhwwtn");
  });

  it("move only the random numbers that new weights need", () => {
    // In eighths, h and w give up three and one to t and n.
    expect(picks(reweight(rows, [0.5 * 4, 2, 6, 6]), 8).join("")).toBe("httnwntn");
    expect(picks(reweight(rows, [8, 4, 2, 2]), 8)).toEqual(picks(rows, 8));
  });

  it("count as 32 observations when other counts join them", () => {
    expect(blendCounts([2, 1], [0, 32])).toEqual([1, 2]);
    expect(blendCounts([2, 1], [0, 0])).toEqual([2, 1]);
  });

  it("try 16 times for a value that is accepted, then take the first one", () => {
    let drawn = 0;
    const first = () => { drawn++; return 0; };
    expect(drawAccepted(distribution(rows), first, (value) => value !== "h")).toBe("w");
    expect(drawn).toBe(16);
    expect(drawAccepted(distribution(rows), first, () => false)).toBeUndefined();
    const rand = createSeededRng(21);
    const accepted = Array.from({ length: 64 }, () => drawAccepted(distribution(rows), rand, (value) => value !== "h"));
    expect(new Set(accepted)).toEqual(new Set(["w", "t", "n"]));
  });
});
