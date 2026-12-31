import { readFile } from "node:fs/promises";
import * as THREE from "three";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { initChimera } from "../vocal/chimera/wasm/chimera.ts";

let reveler: typeof import("./revelers.ts").reveler;
let FEET: number;

beforeAll(async () => {
  // The drawing code asks for the color scheme and the voice engine as it loads.
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  await initChimera(new Uint8Array(await readFile(new URL("../yule/chimera.wasm", import.meta.url))));
  ({ reveler, FEET } = await import("./revelers.ts"));
});

afterAll(() => {
  vi.unstubAllGlobals();
});

describe("New Year revelers", () => {
  it.each(["treble", "lead", "bass"] as const)("stands the %s on the ground, dressed up to the neck", (part) => {
    const { group, feet } = reveler(part);
    const box = new THREE.Box3().setFromObject(group);
    expect(feet).toBe(FEET);
    // The outline and the soles may go a hair below the ground.
    expect(Math.abs(box.min.y - FEET)).toBeLessThan(1);
    // A raised glass or sparkler reaches above the shoulders and stays inside the picture.
    expect(box.max.y).toBeGreaterThan(0);
    expect(box.max.y).toBeLessThan(35);
    group.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Line) {
        const points = Array.from(o.geometry.getAttribute("position").array as Float32Array);
        expect(points.every(Number.isFinite)).toBe(true);
      }
    });
  });

  it("lifts the glasses on the beat and draws the same picture for the same moment", () => {
    for (const part of ["treble", "lead", "bass"] as const) {
      const pose = (time: number, beat: number, energy: number) => {
        const figure = reveler(part);
        figure.update(time, beat, energy);
        return figure.group.children.filter((c) => c instanceof THREE.Group).map((c) => c.rotation.x);
      };
      expect(pose(2, 0.5, 1)).toEqual(pose(2, 0.5, 1));
      const [low, high] = [pose(2, 0, 1), pose(2, 0.5, 1)];
      expect(low).toHaveLength(2);
      low.forEach((angle, i) => expect(Math.abs(high[i] - angle)).toBeGreaterThan(0.02));
    }
  });
});
