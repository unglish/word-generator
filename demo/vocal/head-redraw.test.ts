import { readFileSync } from "node:fs";
import type * as ThreeTypes from "three";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { AudioEngine } from "./chimera/audio/AudioEngine.ts";
import type { VoiceModel as Model } from "./chimera/ui/analysis.ts";
import type { HeadHandle } from "./chimera/ui/headView.ts";
import { DEFAULT_VIEW } from "./chimera/ui/render/anatomy.ts";
import type { Anatomy3D as Head } from "./chimera/ui/render/anatomy3d.ts";
import type { FromWorklet, TelemetryMessage, ToWorklet } from "./chimera/worklet/protocol.ts";

// Node has no graphics card: this renderer hands its picture to the page under test.
vi.resetModules();
vi.doMock("three", async (load) => ({
  ...(await load<typeof ThreeTypes>()),
  WebGLRenderer: class {
    setClearColor() {}
    setPixelRatio() {}
    setSize() {}
    render(scene: ThreeTypes.Scene, camera: ThreeTypes.PerspectiveCamera) {
      page.shown = picture({ scene, camera });
      page.draws++;
    }
  },
}));
const THREE = await import("three");
const { chimeraModule, initChimera } = await import("./chimera/wasm/chimera.ts");

// These modules ask the engine for its tables while they load, so the engine comes first.
await initChimera(readFileSync(new URL("./chimera/wasm/chimera.wasm", import.meta.url)));
// The palette asks for the system theme while it loads.
vi.stubGlobal("matchMedia", () => ({ matches: false }));
const { NEUTRAL, planPhrases, tokenizeIpa } = await import("./chimera/wasm/engine.ts");
const { VoiceModel } = await import("./chimera/ui/analysis.ts");
const { Anatomy3D, samePose } = await import("./chimera/ui/render/anatomy3d.ts");
const { mountHead } = await import("./chimera/ui/headView.ts");
// The audio thread's side of the voice.
type Voice = { port: { sent: FromWorklet[]; onmessage(e: { data: ToWorklet }): void }; process(inputs: [], outputs: Float32Array[][]): boolean };
let Voice!: new (options: object) => Voice;
vi.stubGlobal("AudioWorkletProcessor", class {
  port = { sent: [] as FromWorklet[], postMessage(m: FromWorklet) { this.sent.push(m); } };
});
vi.stubGlobal("registerProcessor", (_name: string, processor: typeof Voice) => (Voice = processor));
await import("./chimera/worklet/processor.ts");
vi.unstubAllGlobals();

afterAll(() => {
  vi.doUnmock("three");
  vi.resetModules();
});

const DT = 1 / 30;
const BODY = { female: 1, child: 0 };
const FPS = 60;
const RATE = 48000;

/** Everything the graphics card would get for this frame: the lines, their colours, the fog and the camera. */
function picture(head: Pick<Head, "scene" | "camera">): Float32Array {
  const fog = head.scene.fog as ThreeTypes.Fog;
  head.camera.updateMatrixWorld();
  const parts: ArrayLike<number>[] = [head.camera.matrixWorld.elements, head.camera.projectionMatrix.elements, [fog.near, fog.far]];
  head.scene.traverse((part) => {
    if (part instanceof THREE.Group) parts.push(part.matrixWorld.elements);
    if (!(part instanceof THREE.Mesh)) return;
    const { instanceCount, attributes } = part.geometry as ThreeTypes.InstancedBufferGeometry;
    for (const name of ["instanceStart", "instanceColorStart"]) {
      const { data } = attributes[name] as ThreeTypes.InterleavedBufferAttribute;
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
    model = new VoiceModel(BODY, RATE);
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
      head.tick(DT, null);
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

/** The page round one head, with its own random numbers. `page` is the one whose turn it is. */
let page: Page;
class Page {
  readonly engine = { latest: null, sampleRate: RATE } as unknown as AudioEngine;
  shown: Float32Array = new Float32Array(0);
  draws = 0;
  seed = 12345;
  canvas!: EventTarget;
  frame!: (now: number) => void;
  scroll!: (seen: { isIntersecting: boolean }[]) => void;
  head: HeadHandle;

  constructor() {
    page = this;
    const wrap = { style: {}, getBoundingClientRect: () => ({ width: 600, height: 400 }), appendChild: (c: EventTarget) => (this.canvas = c) };
    this.head = mountHead(wrap as unknown as HTMLElement, this.engine, BODY);
  }

  step(now: number, tele: TelemetryMessage | null): void {
    page = this;
    // new random numbers in every frame: a page that draws fewer dots still blinks at the same time
    this.seed = 1 + ((now * 1e6) % 2147483646);
    this.engine.latest = tele;
    this.frame(now);
  }
}

describe("the head after a word", () => {
  /** when the second word starts (s) */
  const AGAIN = 10;
  /** the real voice's newest message at each frame: a word, silence, and the word again */
  let heard: TelemetryMessage[];
  const darkTheme = Object.assign(new EventTarget(), { matches: false });

  beforeAll(() => {
    vi.stubGlobal("sampleRate", RATE);
    const voice = new Voice({ processorOptions: { module: chimeraModule() } });
    const send = (data: ToWorklet) => voice.port.onmessage({ data });
    const plan = planPhrases([{ segments: tokenizeIpa("mæt") }], { body: BODY, t0: 0, rate: 1, f0: 205 });
    let due = 0;
    heard = [];
    for (let i = 0; i < 12 * FPS; i++) {
      const s = i / FPS;
      if (s === 0) send({ type: "body", body: BODY });
      if (s === 0 || s === AGAIN) send({ type: "schedule", ...plan, id: 1, replace: true });
      // the audio thread stalls for half a second when the mouth moves again, but no air yet
      const stalled = i > AGAIN * FPS + 2 && i <= AGAIN * FPS + 32;
      for (due += stalled ? 0 : RATE / FPS; due > 0; due -= 128) voice.process([], [[new Float32Array(128)]]);
      const sent = voice.port.sent.splice(0).filter((m): m is TelemetryMessage => m.type === "telemetry");
      heard.push(sent.pop() ?? heard[i - 1]);
    }

    class Canvas extends EventTarget {
      style = {};
      ownerDocument = new EventTarget();
      setAttribute() {}
      getRootNode = () => this;
      getContext = () => ({ setTransform() {}, fillRect() {}, drawImage() {} });
    }
    vi.stubGlobal("document", { createElement: () => new Canvas() });
    vi.stubGlobal("window", { devicePixelRatio: 1 });
    vi.stubGlobal("matchMedia", () => darkTheme);
    vi.stubGlobal("ResizeObserver", class { observe() {} });
    vi.stubGlobal("IntersectionObserver", class {
      constructor(seen: Page["scroll"]) { page.scroll = seen; }
      observe() {}
    });
    vi.stubGlobal("requestAnimationFrame", (frame: Page["frame"]) => (page.frame = frame));
    vi.spyOn(performance, "now").mockReturnValue(0);
    vi.spyOn(Math, "random").mockImplementation(() => (page.seed = (page.seed * 48271) % 2147483647) / 2147483647);
  }, 120_000);

  afterAll(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("rests, and yet looks in every frame as if it had been drawn again", () => {
    const always = new Page(), resting = new Page(), scrolled = new Page();
    const pages = [always, resting, scrolled];
    let worst = 0, quiet = 0;
    heard.forEach((tele, i) => {
      const s = i / FPS;
      // out of view from the middle of the word
      if (s === 0.25 || s === 8) scrolled.scroll([{ isIntersecting: s === 8 }]);
      // the theme changes while the head rests between two blinks
      if (s === 7.9) {
        darkTheme.matches = true;
        darkTheme.dispatchEvent(new Event("change"));
      }
      // another voice is chosen, then the first one again
      if (s === 8.5) for (const p of pages) p.head.setBody({ female: 0, child: 0 }, RATE);
      if (s === 9) for (const p of pages) p.head.setBody(BODY, RATE);
      // every 25th frame is late
      const now = (i * 1000) / FPS + 40 * Math.floor(i / 25);
      always.canvas.dispatchEvent(new Event("contextrestored")); // forces a draw
      for (const p of pages) p.step(now, tele);
      worst = Math.max(worst, change(resting.shown, always.shown));
      if (s < 0.25 || (s >= 8 && s < AGAIN)) worst = Math.max(worst, change(scrolled.shown, always.shown));
      if (s === 7 || s === 8.4) quiet = resting.draws - quiet;
    });
    expect(worst).toBeLessThan(1e-4);
    expect(always.draws).toBe(heard.length);
    // of 84 frames only those with a blink or a glance were drawn
    expect(quiet).toBeLessThan(42);
  });

  it("lets its airflow dots go with the air, and gets new ones with the next word", () => {
    new Page(); // for its random numbers
    const head = new Anatomy3D(), model = new VoiceModel(BODY, RATE);
    const dots: Record<number, number> = {};
    // twenty frames a second are enough here
    for (let i = 0; i < heard.length; i += 3) {
      const tele = heard[i], a = VoiceModel.articFromArray(tele.t.artic), f = model.frame(a);
      const lines = (particles: boolean, dt: number) => {
        head.update(model, f, a, tele, { ...DEFAULT_VIEW, particles }, dt);
        return picture(head).length;
      };
      head.tick(3 / FPS, tele);
      const all = lines(true, 3 / FPS);
      // each line is 12 numbers long
      if (i % 30 === 0) dots[i / FPS] = (all - lines(false, 0)) / 12;
    }
    expect(dots[0.5]).toBeGreaterThan(100);
    expect(dots[3]).toBeGreaterThan(20);
    expect([dots[6.5], dots[8], dots[AGAIN]]).toEqual([0, 0, 0]);
    expect(dots[AGAIN + 1]).toBeGreaterThan(100);
    // some of them run out during the word, so that new ones follow
    expect(dots[AGAIN + 1.5]).toBeLessThan(dots[AGAIN + 1]);
    head.dispose();
    model.dispose();
  });

  it("moves its folds between two messages, and leaves a glow where the mouth was", () => {
    const play = (messages: TelemetryMessage[]) => {
      new Page(); // for its random numbers
      const head = new Anatomy3D(), model = new VoiceModel(BODY, RATE);
      const frames = messages.map((tele) => {
        const a = VoiceModel.articFromArray(tele.t.artic);
        head.tick(1 / FPS, tele);
        head.update(model, model.frame(a), a, tele, { ...DEFAULT_VIEW, particles: false }, 1 / FPS);
        return { pose: head.silentPose(), lines: picture(head) };
      });
      head.dispose();
      model.dispose();
      return frames;
    };
    const word = heard.slice(0, 0.25 * FPS), last = word.length - 1;
    const moving = play(word), still = play(word.map(() => word[last]));
    expect(samePose(still[last].pose, still[last - 1].pose)).toBe(true);
    expect(change(still[last].lines, still[last - 1].lines)).toBeGreaterThan(1e-3);
    expect(samePose(moving[last].pose, still[last].pose)).toBe(true);
    expect(change(moving[last].lines, still[last].lines)).toBeGreaterThan(1e-3);
  });

  const foldsMove = ({ t }: TelemetryMessage) => t.glottalArea.some((v) => v !== t.glottalArea[0]);
  it.each([
    ["in mid-word", () => heard[0.25 * FPS]],
    ["when the air has stopped but the folds still move", () => heard.filter(foldsMove).pop()!],
  ])("keeps moving when the voice's messages stop %s", (_when, last) => {
    const p = new Page();
    // eight seconds, longer than any dot lives
    for (let i = 1; i <= 160; i++) p.step(i * 50, last());
    expect(p.draws).toBe(160);
  });
});
