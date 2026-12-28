import { describe, expect, it } from "vitest";
import { lunarSurface } from "./moon.ts";

// Every x,y pair the moon draws: path coordinates and circle centres.
function drawnPoints(svg: string) {
  const points: [number, number][] = [];
  for (const [, d] of svg.matchAll(/ d="([^"]+)"/g)) {
    const numbers = d.match(/-?\d+(?:\.\d+)?/g)!.map(Number);
    for (let i = 0; i < numbers.length; i += 2) points.push([numbers[i], numbers[i + 1]]);
  }
  for (const [, x, y] of svg.matchAll(/cx="(-?[\d.]+)" cy="(-?[\d.]+)"/g)) {
    if (Number(x) !== 0 || Number(y) !== 0) points.push([Number(x), Number(y)]);
  }
  return points;
}

describe("the moon's surface", () => {
  it("draws every line, sea and crater inside the disc", () => {
    for (const rad of [150, 275]) {
      const points = drawnPoints(lunarSurface(rad));
      expect(points.length).toBeGreaterThan(500);
      const farthest = Math.max(...points.map(([x, y]) => Math.hypot(x, y)));
      expect(farthest).toBeLessThanOrEqual(rad + 0.1);
    }
  });

  it("gives each copy of the moon its own ids, and draws the same moon each time", () => {
    const first = lunarSurface(150);
    const second = lunarSurface(150);
    const ids = (svg: string) => [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    expect(ids(first).filter((id) => ids(second).includes(id))).toEqual([]);
    const strip = (svg: string) => svg.replace(/moon-\d+-/g, "moon-");
    expect(strip(first)).toBe(strip(second));
  });
});
