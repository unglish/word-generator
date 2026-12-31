import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { initChimera } from "../vocal/chimera/wasm/chimera.ts";
import type {
  ChoreographySnapshot,
  computeHeadChoreography as ComputeHeadChoreographyFn,
  computeTrioPlacement as ComputeTrioPlacementFn,
  createRenderLoopController as CreateRenderLoopControllerFn,
  shouldZoomOnWheel as ShouldZoomOnWheelFn,
  stepCameraFromKey as StepCameraFromKeyFn,
} from "./headView.ts";
import type { VoicePartId } from "./carols.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "chimera.wasm");

let createRenderLoopController: typeof CreateRenderLoopControllerFn;
let computeHeadChoreography: typeof ComputeHeadChoreographyFn;
let computeTrioPlacement: typeof ComputeTrioPlacementFn;
let shouldZoomOnWheel: typeof ShouldZoomOnWheelFn;
let stepCameraFromKey: typeof StepCameraFromKeyFn;

beforeAll(async () => {
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }));
  const wasmBytes = await readFile(WASM_PATH);
  await initChimera(new Uint8Array(wasmBytes));
  const mod = await import("./headView.ts");
  createRenderLoopController = mod.createRenderLoopController;
  computeHeadChoreography = mod.computeHeadChoreography;
  computeTrioPlacement = mod.computeTrioPlacement;
  shouldZoomOnWheel = mod.shouldZoomOnWheel;
  stepCameraFromKey = mod.stepCameraFromKey;
});

interface MockObserverRecord {
  readonly callback: IntersectionObserverCallback;
  readonly options: IntersectionObserverInit | undefined;
  readonly observed: Element[];
  disconnected: boolean;
  trigger(isIntersecting: boolean): void;
}

function setupLoopHarness(options?: { readonly withIntersectionObserver?: boolean }) {
  const withIO = options?.withIntersectionObserver ?? true;
  const listeners = new Map<string, Set<EventListener>>();
  const docState = { hidden: false };

  const mockDocument = {
    get hidden() {
      return docState.hidden;
    },
    addEventListener(type: string, listener: EventListener) {
      let set = listeners.get(type);
      if (!set) {
        set = new Set();
        listeners.set(type, set);
      }
      set.add(listener);
    },
    removeEventListener(type: string, listener: EventListener) {
      listeners.get(type)?.delete(listener);
    },
  };

  let nextRafId = 1;
  const pendingRaf = new Map<number, FrameRequestCallback>();
  const canceledIds: number[] = [];

  const mockRaf = vi.fn((cb: FrameRequestCallback): number => {
    const id = nextRafId;
    nextRafId += 1;
    pendingRaf.set(id, cb);
    return id;
  });

  const mockCancelRaf = vi.fn((id: number): void => {
    canceledIds.push(id);
    pendingRaf.delete(id);
  });

  const observers: MockObserverRecord[] = [];

  class MockIntersectionObserver {
    private readonly record: MockObserverRecord;

    constructor(callback: IntersectionObserverCallback, init?: IntersectionObserverInit) {
      const record: MockObserverRecord = {
        callback,
        options: init,
        observed: [],
        disconnected: false,
        trigger: (isIntersecting: boolean) => {
          callback(
            [{ isIntersecting } as IntersectionObserverEntry],
            this as unknown as IntersectionObserver,
          );
        },
      };
      this.record = record;
      observers.push(record);
    }

    observe(target: Element): void {
      this.record.observed.push(target);
    }

    disconnect(): void {
      this.record.disconnected = true;
    }
  }

  vi.stubGlobal("document", mockDocument);
  vi.stubGlobal("requestAnimationFrame", mockRaf);
  vi.stubGlobal("cancelAnimationFrame", mockCancelRaf);
  vi.stubGlobal("IntersectionObserver", withIO ? MockIntersectionObserver : undefined);

  const flushFrame = (now: number): void => {
    const entries = [...pendingRaf.entries()];
    pendingRaf.clear();
    for (const [, cb] of entries) {
      cb(now);
    }
  };

  const setDocumentHidden = (hidden: boolean): void => {
    docState.hidden = hidden;
    for (const listener of listeners.get("visibilitychange") ?? []) {
      listener({ type: "visibilitychange" } as Event);
    }
  };

  return {
    observers,
    pendingRaf,
    canceledIds,
    mockRaf,
    mockCancelRaf,
    listeners,
    flushFrame,
    setDocumentHidden,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("createRenderLoopController", () => {
  it("observes target with threshold 0 and pauses/resumes rAF across intersection changes", () => {
    const harness = setupLoopHarness();
    const target = { id: "head" } as unknown as Element;
    const onFrame = vi.fn();
    const onResume = vi.fn();

    const controller = createRenderLoopController({ target, onFrame, onResume });

    expect(harness.observers).toHaveLength(1);
    expect(harness.observers[0].observed).toEqual([target]);
    expect(harness.observers[0].options).toEqual({ threshold: 0 });
    expect(controller.isInView()).toBe(true);

    controller.start();
    expect(controller.isRunning()).toBe(true);
    expect(onResume).toHaveBeenCalledTimes(1);

    harness.flushFrame(16);
    expect(onFrame).toHaveBeenCalledTimes(1);
    expect(controller.isRunning()).toBe(true);

    // Scroll out of view -> cancels pending rAF and stops scheduling
    harness.observers[0].trigger(false);
    expect(controller.isInView()).toBe(false);
    expect(controller.isRunning()).toBe(false);
    expect(harness.mockCancelRaf).toHaveBeenCalledTimes(1);
    expect(harness.pendingRaf.size).toBe(0);

    // Calling start() while out of view stays paused
    controller.start();
    expect(controller.isRunning()).toBe(false);

    // Scroll back into view -> calls onResume and restarts rAF
    harness.observers[0].trigger(true);
    expect(controller.isInView()).toBe(true);
    expect(controller.isRunning()).toBe(true);
    expect(onResume).toHaveBeenCalledTimes(2);

    harness.flushFrame(32);
    expect(onFrame).toHaveBeenCalledTimes(2);

    controller.dispose();
  });

  it("gates rAF on both document.hidden and intersection state", () => {
    const harness = setupLoopHarness();
    const target = { id: "head" } as unknown as Element;
    const onFrame = vi.fn();
    const onResume = vi.fn();

    const controller = createRenderLoopController({ target, onFrame, onResume });
    controller.start();
    expect(controller.isRunning()).toBe(true);

    // Hide document while in view -> pauses
    harness.setDocumentHidden(true);
    expect(controller.isRunning()).toBe(false);

    // Scroll out and back in while document is still hidden -> must remain paused
    harness.observers[0].trigger(false);
    harness.observers[0].trigger(true);
    expect(controller.isInView()).toBe(true);
    expect(controller.isRunning()).toBe(false);

    // Unhide document while in view -> resumes
    harness.setDocumentHidden(false);
    expect(controller.isRunning()).toBe(true);

    // Scroll out of view, then toggle document visibility -> must stay paused while off-screen
    harness.observers[0].trigger(false);
    expect(controller.isRunning()).toBe(false);
    harness.setDocumentHidden(true);
    harness.setDocumentHidden(false);
    expect(controller.isRunning()).toBe(false);

    controller.dispose();
  });

  it("disconnects IntersectionObserver, removes visibility listener, and blocks restarts on dispose", () => {
    const harness = setupLoopHarness();
    const target = { id: "head" } as unknown as Element;
    const onFrame = vi.fn();
    const onResume = vi.fn();

    const controller = createRenderLoopController({ target, onFrame, onResume });
    controller.start();
    expect(harness.listeners.get("visibilitychange")?.size).toBe(1);

    controller.dispose();

    expect(controller.isRunning()).toBe(false);
    expect(harness.observers[0].disconnected).toBe(true);
    expect(harness.listeners.get("visibilitychange")?.size).toBe(0);

    // Late intersection callback or start() after dispose must not schedule rAF
    const rafCallsAfterDispose = harness.mockRaf.mock.calls.length;
    harness.observers[0].trigger(true);
    controller.start();
    expect(harness.mockRaf.mock.calls.length).toBe(rafCallsAfterDispose);
    expect(controller.isRunning()).toBe(false);
  });

  it("revive restarts a loop that missed the observer's return to view", () => {
    const harness = setupLoopHarness();
    const target = { id: "head" } as unknown as Element;
    const onFrame = vi.fn();
    const onResume = vi.fn();
    const controller = createRenderLoopController({ target, onFrame, onResume });
    controller.start();
    harness.observers[0].trigger(false);
    expect(controller.isRunning()).toBe(false);

    // Off screen or hidden: revive leaves the loop paused.
    controller.revive(false, performance.now());
    expect(controller.isRunning()).toBe(false);
    harness.setDocumentHidden(true);
    controller.revive(true, performance.now());
    expect(controller.isRunning()).toBe(false);
    harness.setDocumentHidden(false);
    expect(controller.isRunning()).toBe(false);

    // On screen, with no intersection event: revive draws again.
    controller.revive(true, performance.now());
    expect(controller.isInView()).toBe(true);
    expect(controller.isRunning()).toBe(true);
    expect(onResume).toHaveBeenCalledTimes(2);
    harness.flushFrame(16);
    expect(onFrame).toHaveBeenCalledTimes(1);

    controller.dispose();
    controller.revive(true, performance.now());
    expect(controller.isRunning()).toBe(false);
  });

  it("revive asks again for a frame that never arrived, and leaves a healthy loop alone", () => {
    const harness = setupLoopHarness();
    const target = { id: "head" } as unknown as Element;
    const onFrame = vi.fn();
    const controller = createRenderLoopController({ target, onFrame });
    controller.start();
    harness.flushFrame(16);
    expect(harness.mockRaf).toHaveBeenCalledTimes(2);

    controller.revive(true, performance.now());
    expect(harness.mockRaf).toHaveBeenCalledTimes(2);
    expect(harness.mockCancelRaf).not.toHaveBeenCalled();

    // The pending frame is lost: three seconds pass with no callback.
    controller.revive(true, performance.now() + 3000);
    expect(harness.mockCancelRaf).toHaveBeenCalledTimes(1);
    expect(harness.mockRaf).toHaveBeenCalledTimes(3);
    expect(controller.isRunning()).toBe(true);
    harness.flushFrame(32);
    expect(onFrame).toHaveBeenCalledTimes(2);

    controller.dispose();
  });

  it("defaults to inView = true when IntersectionObserver is unavailable", () => {
    const harness = setupLoopHarness({ withIntersectionObserver: false });
    const target = { id: "head" } as unknown as Element;
    const onFrame = vi.fn();

    const controller = createRenderLoopController({ target, onFrame });
    expect(controller.isInView()).toBe(true);

    controller.start();
    expect(controller.isRunning()).toBe(true);
    harness.flushFrame(16);
    expect(onFrame).toHaveBeenCalledTimes(1);

    harness.setDocumentHidden(true);
    expect(controller.isRunning()).toBe(false);

    controller.dispose();
  });
});

describe("computeHeadChoreography", () => {
  const parts: readonly VoicePartId[] = ["treble", "lead", "bass"];
  const modes: readonly ChoreographySnapshot["mode"][] = ["idle", "vamp", "singing", "decree"];

  it("returns exact zeros when reducedMotion is true across every mode and part", () => {
    for (const mode of modes) {
      const snap: ChoreographySnapshot = {
        mode,
        bpm: 132,
        beatPhase: 0.5,
        isRefrain: true,
        trebleMidi: 78,
        leadMidi: 70,
        bassMidi: 48,
      };
      parts.forEach((part, slotIndex) => {
        expect(computeHeadChoreography(part, slotIndex, snap, 3.7, 0.9, true)).toEqual({
          yawOffset: 0,
          pitchOffset: 0,
          rollOffset: 0,
          bobY: 0,
        });
      });
    }
  });

  it("produces subtle asynchronous glances in idle mode", () => {
    const snap: ChoreographySnapshot = {
      mode: "idle",
      bpm: 120,
      beatPhase: 0,
      isRefrain: false,
    };
    const treble = computeHeadChoreography("treble", 0, snap, 4.2, 0, false);
    const lead = computeHeadChoreography("lead", 1, snap, 4.2, 0, false);
    const bass = computeHeadChoreography("bass", 2, snap, 4.2, 0, false);

    expect(treble.yawOffset).not.toBeCloseTo(lead.yawOffset, 3);
    expect(lead.yawOffset).not.toBeCloseTo(bass.yawOffset, 3);
    expect(Math.abs(treble.yawOffset)).toBeLessThanOrEqual(0.2);
    expect(Math.abs(lead.bobY)).toBeLessThanOrEqual(0.2);
  });

  it("bobs on the beat and glances toward Lead in vamp mode", () => {
    const midBeat: ChoreographySnapshot = {
      mode: "vamp",
      bpm: 132,
      beatPhase: 0.5,
      isRefrain: false,
    };
    const treble = computeHeadChoreography("treble", 0, midBeat, 1.0, 0, false);
    const lead = computeHeadChoreography("lead", 1, midBeat, 1.0, 0, false);
    const bass = computeHeadChoreography("bass", 2, midBeat, 1.0, 0, false);

    expect(treble.bobY).toBeGreaterThan(0.2);
    expect(lead.bobY).toBeGreaterThan(0.2);
    expect(bass.bobY).toBeGreaterThan(0.2);
    expect(treble.yawOffset).toBeGreaterThan(0.15);
    expect(bass.yawOffset).toBeLessThan(-0.15);
    expect(lead.pitchOffset).toBeLessThan(-0.04);

    const onBeat: ChoreographySnapshot = { ...midBeat, beatPhase: 0 };
    expect(computeHeadChoreography("lead", 1, onBeat, 1.0, 0, false).bobY).toBeCloseTo(0, 5);
  });

  it("gives treble, lead, and bass distinct singing personalities", () => {
    // Treble: double-time refrain bounce and eager inward lean on high notes
    const trebleHighRefrain = computeHeadChoreography(
      "treble",
      0,
      { mode: "singing", bpm: 132, beatPhase: 0.25, isRefrain: true, trebleMidi: 78 },
      2.0,
      0.8,
      false,
    );
    const trebleLowVerse = computeHeadChoreography(
      "treble",
      0,
      { mode: "singing", bpm: 132, beatPhase: 0.25, isRefrain: false, trebleMidi: 66 },
      2.0,
      0.8,
      false,
    );
    expect(trebleHighRefrain.bobY).toBeGreaterThan(trebleLowVerse.bobY);
    expect(trebleHighRefrain.yawOffset).toBeGreaterThan(trebleLowVerse.yawOffset + 0.1);

    // Lead: crooner half-note roll sweep, downbeat chin-nod, and voicing-amplified bounce
    const leadSweepA = computeHeadChoreography(
      "lead",
      1,
      { mode: "singing", bpm: 132, beatPhase: 1.0, isRefrain: false, leadMidi: 70 },
      2.0,
      0.9,
      false,
    );
    const leadSweepB = computeHeadChoreography(
      "lead",
      1,
      { mode: "singing", bpm: 132, beatPhase: 3.0, isRefrain: false, leadMidi: 70 },
      2.0,
      0.9,
      false,
    );
    expect(leadSweepA.rollOffset).toBeGreaterThan(0.08);
    expect(leadSweepB.rollOffset).toBeLessThan(-0.08);

    const leadDownbeat = computeHeadChoreography(
      "lead",
      1,
      { mode: "singing", bpm: 132, beatPhase: 0, isRefrain: false, leadMidi: 70 },
      2.0,
      0.9,
      false,
    );
    expect(leadDownbeat.pitchOffset).toBeLessThan(-0.08);

    const leadQuiet = computeHeadChoreography(
      "lead",
      1,
      { mode: "singing", bpm: 132, beatPhase: 0.5, isRefrain: false, leadMidi: 70 },
      2.0,
      0,
      false,
    );
    const leadLoud = computeHeadChoreography(
      "lead",
      1,
      { mode: "singing", bpm: 132, beatPhase: 0.5, isRefrain: false, leadMidi: 70 },
      2.0,
      1,
      false,
    );
    expect(leadLoud.bobY).toBeGreaterThan(leadQuiet.bobY + 0.3);

    // Bass: backward chin-lift on deep notes, stoic verse glance, refrain bounce
    const bassDeepVerse = computeHeadChoreography(
      "bass",
      2,
      { mode: "singing", bpm: 132, beatPhase: 0.5, isRefrain: false, bassMidi: 48 },
      2.0,
      0.8,
      false,
    );
    const bassMidRefrain = computeHeadChoreography(
      "bass",
      2,
      { mode: "singing", bpm: 132, beatPhase: 0.5, isRefrain: true, bassMidi: 60 },
      2.0,
      0.8,
      false,
    );
    expect(bassDeepVerse.pitchOffset).toBeGreaterThan(0.1);
    expect(bassDeepVerse.yawOffset).toBeLessThan(-0.12);
    expect(bassMidRefrain.bobY).toBeGreaterThan(bassDeepVerse.bobY + 0.15);
  });

  it("poses Lead ceremonially while Treble and Bass turn inward in decree mode", () => {
    const snap: ChoreographySnapshot = {
      mode: "decree",
      bpm: 100,
      beatPhase: 0,
      isRefrain: false,
    };
    const treble = computeHeadChoreography("treble", 0, snap, 1.5, 0, false);
    const lead = computeHeadChoreography("lead", 1, snap, 1.5, 0.9, false);
    const bass = computeHeadChoreography("bass", 2, snap, 1.5, 0, false);

    expect(lead.pitchOffset).toBeLessThan(-0.1);
    expect(treble.yawOffset).toBeGreaterThan(0.18);
    expect(bass.yawOffset).toBeLessThan(-0.18);
  });

  it("keeps all choreography offsets within strict viewport-safe bounds", () => {
    const phases = [0, 0.25, 0.5, 0.75, 1, 1.5, 2.3, 3.7];
    const clocks = [0, 1.3, 5.7, 19.4];
    for (const mode of modes) {
      for (const isRefrain of [false, true]) {
        for (const beatPhase of phases) {
          for (const clockSec of clocks) {
            const snap: ChoreographySnapshot = {
              mode,
              bpm: 156,
              beatPhase,
              isRefrain,
              trebleMidi: 84,
              leadMidi: 72,
              bassMidi: 42,
            };
            parts.forEach((part, slotIndex) => {
              const pose = computeHeadChoreography(part, slotIndex, snap, clockSec, 1, false);
              expect(Math.abs(pose.yawOffset)).toBeLessThanOrEqual(0.35);
              expect(Math.abs(pose.pitchOffset)).toBeLessThanOrEqual(0.24);
              expect(Math.abs(pose.rollOffset)).toBeLessThanOrEqual(0.22);
              expect(Math.abs(pose.bobY)).toBeLessThanOrEqual(1.2);
            });
          }
        }
      }
    }
  });
});

describe("computeTrioPlacement", () => {
  it("places a trio in a symmetric semicircle with Lead forward and flanks angled inward", () => {
    const left = computeTrioPlacement(0, 3);
    const lead = computeTrioPlacement(1, 3);
    const right = computeTrioPlacement(2, 3);

    // Distinct non-overlapping world positions in one shared space
    expect(left.x).toBeLessThan(-15);
    expect(lead.x).toBe(0);
    expect(right.x).toBeGreaterThan(15);
    expect(left.x).toBeCloseTo(-right.x, 5);
    expect(left.y).toBe(right.y);
    expect(left.z).toBe(right.z);

    // Lead stands slightly forward and lifted in the spotlight
    expect(lead.z).toBeGreaterThan(left.z);
    expect(lead.y).toBeGreaterThan(left.y);

    // Local +X nose rotated by baseYaw: x' = cos(yaw), z' = -sin(yaw)
    // All three face the viewer (+Z), and left/right angle symmetrically inward toward x=0
    for (const slot of [left, lead, right]) {
      expect(-Math.sin(slot.baseYaw)).toBeGreaterThan(0.8);
    }
    expect(Math.cos(left.baseYaw)).toBeGreaterThan(0.3);
    expect(Math.cos(right.baseYaw)).toBeLessThan(-0.3);
    expect(Math.cos(left.baseYaw)).toBeCloseTo(-Math.cos(right.baseYaw), 5);
    expect(left.baseYaw + right.baseYaw).toBeCloseTo(-Math.PI, 5);
  });

  it("handles solo and duet counts cleanly", () => {
    const solo = computeTrioPlacement(0, 1);
    expect(solo.x).toBe(0);
    expect(solo.y).toBe(0);
    expect(solo.z).toBe(0);
    expect(-Math.sin(solo.baseYaw)).toBeGreaterThan(0.8);

    const duetLeft = computeTrioPlacement(0, 2);
    const duetRight = computeTrioPlacement(1, 2);
    expect(duetLeft.x).toBeLessThan(0);
    expect(duetRight.x).toBeCloseTo(-duetLeft.x, 5);
    expect(Math.cos(duetLeft.baseYaw)).toBeGreaterThan(0);
    expect(Math.cos(duetRight.baseYaw)).toBeCloseTo(-Math.cos(duetLeft.baseYaw), 5);
  });
});

describe("stepCameraFromKey", () => {
  const base = { azimuth: 0.25, elevation: 0.06, zoom: 1.0 };

  it("steps azimuth left and right by 0.12", () => {
    const left = stepCameraFromKey(base, "ArrowLeft");
    expect(left.handled).toBe(true);
    expect(left.azimuth).toBeCloseTo(0.37, 10);
    expect(left.elevation).toBe(base.elevation);
    expect(left.zoom).toBe(base.zoom);

    const right = stepCameraFromKey(base, "ArrowRight");
    expect(right.handled).toBe(true);
    expect(right.azimuth).toBeCloseTo(0.13, 10);
    expect(right.elevation).toBe(base.elevation);
    expect(right.zoom).toBe(base.zoom);
  });

  it("steps elevation up and down by 0.08 clamped to [-0.52, 0.68]", () => {
    const up = stepCameraFromKey(base, "ArrowUp");
    expect(up.handled).toBe(true);
    expect(up.elevation).toBeCloseTo(0.14, 10);
    expect(up.azimuth).toBe(base.azimuth);
    expect(up.zoom).toBe(base.zoom);

    const down = stepCameraFromKey(base, "ArrowDown");
    expect(down.handled).toBe(true);
    expect(down.elevation).toBeCloseTo(-0.02, 10);

    const clampedHigh = stepCameraFromKey({ azimuth: 0, elevation: 0.65, zoom: 1 }, "ArrowUp");
    expect(clampedHigh.handled).toBe(true);
    expect(clampedHigh.elevation).toBe(0.68);

    const clampedLow = stepCameraFromKey({ azimuth: 0, elevation: -0.49, zoom: 1 }, "ArrowDown");
    expect(clampedLow.handled).toBe(true);
    expect(clampedLow.elevation).toBe(-0.52);
  });

  it("zooms in on +/= and out on -/_ clamped to [0.58, 2.0]", () => {
    for (const key of ["+", "="]) {
      const zoomedIn = stepCameraFromKey(base, key);
      expect(zoomedIn.handled).toBe(true);
      expect(zoomedIn.zoom).toBeCloseTo(1.0 / 1.12, 10);
      expect(zoomedIn.azimuth).toBe(base.azimuth);
      expect(zoomedIn.elevation).toBe(base.elevation);
    }

    for (const key of ["-", "_"]) {
      const zoomedOut = stepCameraFromKey(base, key);
      expect(zoomedOut.handled).toBe(true);
      expect(zoomedOut.zoom).toBeCloseTo(1.0 * 1.12, 10);
      expect(zoomedOut.azimuth).toBe(base.azimuth);
      expect(zoomedOut.elevation).toBe(base.elevation);
    }

    const minZoom = stepCameraFromKey({ azimuth: 0, elevation: 0.06, zoom: 0.6 }, "+");
    expect(minZoom.handled).toBe(true);
    expect(minZoom.zoom).toBe(0.58);

    const maxZoom = stepCameraFromKey({ azimuth: 0, elevation: 0.06, zoom: 1.9 }, "-");
    expect(maxZoom.handled).toBe(true);
    expect(maxZoom.zoom).toBe(2.0);
  });

  it("resets camera on 0, r, R, and Home", () => {
    const moved = { azimuth: -0.9, elevation: 0.5, zoom: 1.75 };
    for (const key of ["0", "r", "R", "Home"]) {
      expect(stepCameraFromKey(moved, key)).toEqual({
        azimuth: 0,
        elevation: 0.06,
        zoom: 1,
        handled: true,
      });
    }
  });

  it("returns handled: false with unchanged state for unhandled keys", () => {
    for (const key of [" ", "Enter", "Tab", "a"]) {
      expect(stepCameraFromKey(base, key)).toEqual({
        azimuth: base.azimuth,
        elevation: base.elevation,
        zoom: base.zoom,
        handled: false,
      });
    }
  });
});

describe("shouldZoomOnWheel", () => {
  it("returns false for plain wheel without modifier keys", () => {
    expect(shouldZoomOnWheel({ ctrlKey: false, metaKey: false })).toBe(false);
  });

  it("returns true when ctrlKey is pressed", () => {
    expect(shouldZoomOnWheel({ ctrlKey: true, metaKey: false })).toBe(true);
  });

  it("returns true when metaKey is pressed", () => {
    expect(shouldZoomOnWheel({ ctrlKey: false, metaKey: true })).toBe(true);
  });

  it("returns true when both ctrlKey and metaKey are pressed", () => {
    expect(shouldZoomOnWheel({ ctrlKey: true, metaKey: true })).toBe(true);
  });
});
