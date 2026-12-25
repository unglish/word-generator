import { readFileSync } from "node:fs";
import * as THREE from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { VoiceModel as Model } from "./chimera/ui/analysis.ts";
import { DEFAULT_VIEW } from "./chimera/ui/render/anatomy.ts";
import type { Anatomy3D as Head } from "./chimera/ui/render/anatomy3d.ts";
import { initChimera } from "./chimera/wasm/chimera.ts";

// These modules ask the engine for its tables while they load, so the engine comes first.
await initChimera(readFileSync(new URL("./chimera/wasm/chimera.wasm", import.meta.url)));
// The palette asks for the system theme while it loads.
vi.stubGlobal("matchMedia", () => ({ matches: false }));
const { NEUTRAL } = await import("./chimera/wasm/engine.ts");
const { VoiceModel } = await import("./chimera/ui/analysis.ts");
const { Anatomy3D, samePose } = await import("./chimera/ui/render/anatomy3d.ts");
vi.unstubAllGlobals();

const DT = 1 / 30;

/** Everything the graphics card would get for this frame: the lines, their colours, the fog and the camera. */
function picture(head: Head): Float32Array {
  const fog = head.scene.fog as THREE.Fog;
  head.camera.updateMatrixWorld();
  const parts: ArrayLike<number>[] = [head.camera.matrixWorld.elements, head.camera.projectionMatrix.elements, [fog.near, fog.far]];
  head.scene.traverse((part) => {
    if (part instanceof THREE.Group) parts.push(part.matrixWorld.elements);
    if (!(part instanceof THREE.Mesh)) return;
    const { instanceCount, attributes } = part.geometry as THREE.InstancedBufferGeometry;
    for (const name of ["instanceStart", "instanceColorStart"]) {
      const { data } = attributes[name] as THREE.InterleavedBufferAttribute;
      parts.push(data.array.slice(0, instanceCount * data.stride));
    }
  });
  const all = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    all.set(p, at);
    at += p.length;
  }
  return all;
}

/** The largest difference between two pictures; far below a pixel until about 1e-3. */
function change(a: Float32Array, b: Float32Array): number {
  if (a.length !== b.length) return Infinity;
  let most = 0;
  for (let i = 0; i < a.length; i++) most = Math.max(most, Math.abs(a[i] - b[i]));
  return most;
}

describe("the silent head's redraw rule", () => {
  let head: Head;
  let model: Model;
  const draw = (): Float32Array => {
    head.update(model, model.frame(NEUTRAL), NEUTRAL, null, DEFAULT_VIEW, DT);
    return picture(head);
  };

  beforeEach(() => {
    let seed = 12345;
    vi.spyOn(Math, "random").mockImplementation(() => (seed = (seed * 48271) % 2147483647) / 2147483647);
    model = new VoiceModel({ female: 1, child: 0 }, 48000);
    head = new Anatomy3D();
    head.camera.position.copy(head.poses(model).home);
  });

  afterEach(() => {
    head.dispose();
    model.dispose();
    vi.restoreAllMocks();
  });

  it("skips no frame whose picture differs from the drawn one", () => {
    let pose = head.silentPose(), drawn = draw(), draws = 0, skips = 0, worst = 0;
    for (let i = 0; i < 300; i++) {
      head.face.update(null, DT);
      head.tick(DT);
      const next = head.silentPose();
      if (!samePose(next, pose)) {
        [pose, drawn] = [next, draw()];
        draws++;
        // every tenth skipped frame is enough, and keeps the test quick
      } else if (skips++ % 10 === 0) {
        worst = Math.max(worst, change(draw(), drawn));
      }
    }
    expect(worst).toBeLessThan(1e-5);
    // it blinked or glanced, and rested in between
    expect(draws).toBeGreaterThan(30);
    expect(skips).toBeGreaterThan(100);
  });

  it("notices every face, eye and camera value that changes the picture", () => {
    const { face, camera } = head;
    const { gaze } = head as unknown as { gaze: object };
    const parts = { face, gaze, position: camera.position, turn: camera.quaternion };
    const changing: string[] = [], missed: string[] = [];
    for (const [name, part] of Object.entries(parts)) {
      const values = part as unknown as Record<string, number>;
      for (const key of Object.keys(values).filter((k) => typeof values[k] === "number")) {
        const pose = head.silentPose(), before = draw(), was = values[key];
        values[key] = was + 0.3;
        const changed = change(draw(), before) > 1e-5;
        if (changed) changing.push(`${name}.${key}`);
        if (changed && samePose(head.silentPose(), pose)) missed.push(`${name}.${key}`);
        values[key] = was;
      }
    }
    expect(missed).toEqual([]);
    expect(changing).toEqual(expect.arrayContaining(["face.lid", "face.puff", "face.nod", "gaze.yaw", "position.x"]));
  });
});
