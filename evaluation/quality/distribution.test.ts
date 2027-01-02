import { expect, it } from "vitest";
import { distributionDistance } from "./distribution.js";

const scores = (jensenShannonBits: number | null, missingReferenceMass: number | null, unseenGeneratedMass: number | null) =>
  ({ jensenShannonBits, missingReferenceMass, unseenGeneratedMass });

it.each([
  ["compares shares, whatever the totals", { a: 10, b: 30 }, { a: 0.25, b: 0.75 }, scores(0, 0, 0)],
  ["gives one bit to categories that never meet", { a: 2, b: 1 }, { c: 4 }, scores(1, 1, 1)],
  ["counts a category with a zero as absent", { a: 1, unused: 0 }, { b: 1, unused: 0 }, scores(1, 1, 1)],
  ["has no score without generated counts", { a: 0 }, { a: 1 }, scores(null, null, null)],
  ["has no score without a reference", { a: 1 }, {}, scores(null, null, null)],
])("%s", (_, generated, reference, score) => {
  expect(distributionDistance(generated, reference)).toEqual(score);
});

it("measures what each side lacks, and the same divergence both ways", () => {
  const forward = distributionDistance({ a: 1, b: 3 }, { b: 1, c: 1 });
  expect(forward).toMatchObject({ missingReferenceMass: 0.5, unseenGeneratedMass: 0.25 });
  const back = distributionDistance({ b: 1, c: 1 }, { a: 1, b: 3 });
  expect(back).toMatchObject({ missingReferenceMass: 0.25, unseenGeneratedMass: 0.5 });
  expect(back.jensenShannonBits).toBeCloseTo(forward.jensenShannonBits ?? 0, 14);
  expect(distributionDistance({ a: 1 }, { a: 1, b: 1 }).jensenShannonBits).toBeCloseTo(0.31127812445913283, 14);
});
