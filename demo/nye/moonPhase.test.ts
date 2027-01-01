import { describe, expect, it } from "vitest";
import { litShape, moonAge } from "./moonPhase.ts";

const age = (moment: string) => moonAge(new Date(moment));
const lit = (degrees: number) => (1 - Math.cos((degrees * Math.PI) / 180)) / 2;

describe("tonight's moon", () => {
  it("is new at solar eclipses and full at lunar ones", () => {
    for (const eclipse of ["2024-04-08T18:21Z", "2026-08-12T17:46Z", "2027-08-02T10:07Z"]) {
      expect(lit(age(eclipse))).toBeLessThan(0.0005);
    }
    for (const eclipse of ["2025-09-07T18:12Z", "2026-03-03T11:34Z"]) expect(lit(age(eclipse))).toBeGreaterThan(0.9995);
  });

  it("is half lit and waning at the last quarter of December 2026", () => {
    // 30 December 2026, 18:59 UTC (US Naval Observatory).
    expect(Math.abs(age("2026-12-30T18:59Z") - 270)).toBeLessThan(1);
  });

  it("lights the side that faces the sun, which swaps south of the equator", () => {
    // How far left and right the lit shape reaches at the level of the centre.
    const sides = (degrees: number, southern = false) => {
      const [, limb, width, shadow] = /A100 100 0 0 ([01]) 0 100A([\d.]+) 100 0 0 ([01]) 0 -100Z/.exec(litShape(degrees, 100, southern))!;
      return [limb === "1" ? 100 : -100, (shadow === "1" ? -1 : 1) * Number(width)];
    };
    expect(sides(45)).toEqual([100, 70.7]); // a waxing crescent, on the right
    expect(sides(135)).toEqual([100, -70.7]); // nearly full: past the centre
    expect(sides(315)).toEqual([-100, -70.7]); // a waning crescent, on the left
    expect(sides(225)).toEqual([-100, 70.7]);
    expect(sides(315, true)).toEqual([100, 70.7]);
  });
});
