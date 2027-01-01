import * as THREE from "three";
import { Anatomy3D } from "../vocal/chimera/ui/render/anatomy3d.ts";
import { DEFAULT_VIEW } from "../vocal/chimera/ui/render/anatomy.ts";
import { VoiceModel } from "../vocal/chimera/ui/analysis.ts";
import { sameBody, type BodyMix } from "../vocal/chimera/ui/body.ts";
import type { SkinColors } from "../vocal/chimera/ui/render/skin3d.ts";
import { V, clearHex, isDarkTheme, syncTheme } from "../vocal/chimera/ui/colors.ts";
import { NEUTRAL } from "../vocal/chimera/wasm/engine.ts";
import type { TelemetryMessage } from "../vocal/chimera/worklet/protocol.ts";
import { yearRungIn } from "./edition.ts";
import type { ColorSpot, ConcreteHeadpieceId, VoicePartId } from "./carols.ts";

const easeOutCubic = (t: number): number => 1 - (1 - t) ** 3;
const clamp = (value: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, value));

interface HeadpieceColors {
  readonly primary: string;
  readonly secondary: string;
  readonly faint: string;
  readonly gold: string;
  readonly red: string;
  readonly green: string;
}

interface HeadpieceBuildResult {
  readonly group: THREE.Group;
  readonly pom?: THREE.Object3D;
  readonly pomRestY?: number;
}

export interface ChoirSlotConfig {
  readonly part: VoicePartId;
  readonly label: string;
  readonly body: BodyMix;
  readonly hat: ConcreteHeadpieceId;
  readonly colorSpot: ColorSpot;
}

export interface ChoirTelemetrySource {
  readonly sampleRate: number;
  telemetryFor(part: VoicePartId): TelemetryMessage | null;
}

export interface ChoirHandle {
  setSlots(slots: readonly ChoirSlotConfig[], sampleRate?: number): void;
  getCanvas(): HTMLCanvasElement | null;
  captureSnapshot?(width: number, height: number): HTMLCanvasElement | null;
  dispose(): void;
}

export interface ChoreographySnapshot {
  readonly mode: "idle" | "vamp" | "singing" | "decree";
  readonly bpm: number;
  readonly beatPhase: number;
  readonly isRefrain: boolean;
  readonly leadMidi?: number;
  readonly bassMidi?: number;
  readonly trebleMidi?: number;
}

export interface HeadChoreographyPose {
  readonly yawOffset: number;
  readonly pitchOffset: number;
  readonly rollOffset: number;
  readonly bobY: number;
}

/** A body for one head, drawn in the head's own space. */
export interface Figure {
  readonly group: THREE.Group;
  /** Fills the head, which is see-through without it. */
  readonly skin?: SkinColors;
  /** Height of the soles, below zero. */
  readonly feet: number;
  update(time: number, beat: number, energy: number): void;
}

export interface MountYuleChoirOptions {
  readonly soloPreview?: () => boolean;
  /** Gives each head a body to stand on. The view steps back to show all of it. */
  readonly figures?: (part: VoicePartId) => Figure;
  readonly introTween?: boolean;
  readonly getChoreography?: () => ChoreographySnapshot;
}

const ZERO_CHOREOGRAPHY_POSE: HeadChoreographyPose = {
  yawOffset: 0,
  pitchOffset: 0,
  rollOffset: 0,
  bobY: 0,
};

const DEFAULT_CHOREOGRAPHY: ChoreographySnapshot = {
  mode: "idle",
  bpm: 120,
  beatPhase: 0,
  isRefrain: false,
};

const MAX_YAW_OFFSET = 0.35;
const MAX_PITCH_OFFSET = 0.24;
const MAX_ROLL_OFFSET = 0.22;
const MAX_BOB_Y = 1.2;

const IDLE_PERIODS_A: readonly [number, number, number] = [7.0, 11.0, 13.0];
const IDLE_PERIODS_B: readonly [number, number, number] = [17.0, 19.0, 23.0];

function clampPose(
  yawOffset: number,
  pitchOffset: number,
  rollOffset: number,
  bobY: number,
): HeadChoreographyPose {
  return {
    yawOffset: clamp(yawOffset, -MAX_YAW_OFFSET, MAX_YAW_OFFSET),
    pitchOffset: clamp(pitchOffset, -MAX_PITCH_OFFSET, MAX_PITCH_OFFSET),
    rollOffset: clamp(rollOffset, -MAX_ROLL_OFFSET, MAX_ROLL_OFFSET),
    bobY: clamp(bobY, -MAX_BOB_Y, MAX_BOB_Y),
  };
}

function idleGlanceWave(clockSec: number, periodA: number, periodB: number, phase: number): number {
  const wA = (Math.PI * 2) / periodA;
  const wB = (Math.PI * 2) / periodB;
  return Math.sin(clockSec * wA + phase) * 0.65 + Math.sin(clockSec * wB + phase * 1.73) * 0.35;
}

export function computeHeadChoreography(
  part: VoicePartId,
  slotIndex: number,
  snap: ChoreographySnapshot,
  clockSec: number,
  voicing: number,
  reducedMotion: boolean,
): HeadChoreographyPose {
  if (reducedMotion) {
    return ZERO_CHOREOGRAPHY_POSE;
  }

  const t = Number.isFinite(clockSec) ? clockSec : 0;
  const beatPhase = Number.isFinite(snap.beatPhase) ? snap.beatPhase : 0;
  const v = clamp(Number.isFinite(voicing) ? voicing : 0, 0, 1);

  if (snap.mode === "idle") {
    const idx = ((slotIndex % 3) + 3) % 3;
    const periodA = IDLE_PERIODS_A[idx];
    const periodB = IDLE_PERIODS_B[idx];
    const phase = idx * 2.13 + (part === "treble" ? 0.3 : part === "bass" ? 1.4 : 0.85);
    const glance = idleGlanceWave(t, periodA, periodB, phase);
    const tilt = idleGlanceWave(t, periodB * 0.71, periodA * 1.37, phase + 1.1);
    const breath = Math.sin(t * (0.85 + idx * 0.19) + idx * 1.31);
    const nod = Math.sin(t * ((Math.PI * 2) / (periodA * 1.21)) + phase * 0.7);
    return clampPose(glance * 0.14, nod * 0.032, tilt * 0.048, breath * 0.14);
  }

  if (snap.mode === "vamp") {
    const beatBounce = Math.abs(Math.sin(beatPhase * Math.PI));
    const beatSway = Math.sin(beatPhase * Math.PI);
    const halfSway = Math.sin(beatPhase * Math.PI * 0.5);

    if (part === "treble") {
      return clampPose(
        0.19 + 0.06 * beatBounce,
        -0.05 * beatBounce,
        0.08 * beatSway + 0.035,
        0.44 * beatBounce,
      );
    }
    if (part === "bass") {
      return clampPose(
        -0.19 - 0.06 * beatBounce,
        -0.04 * beatBounce,
        -0.06 * beatSway - 0.03,
        0.34 * beatBounce,
      );
    }
    return clampPose(
      0.08 * halfSway,
      -0.1 * beatBounce + 0.025 * Math.cos(beatPhase * Math.PI),
      0.07 * beatSway,
      0.48 * beatBounce,
    );
  }

  if (snap.mode === "decree") {
    if (part === "treble") {
      return clampPose(
        0.24 + 0.03 * Math.sin(t * 1.1),
        -0.045 - 0.025 * Math.sin(t * 1.6),
        0.085 + 0.02 * Math.sin(t * 0.8),
        0.1 * Math.sin(t * 1.3),
      );
    }
    if (part === "bass") {
      return clampPose(
        -0.24 + 0.03 * Math.sin(t * 0.95 + 1.1),
        -0.035 - 0.025 * Math.sin(t * 1.4 + 0.5),
        -0.08 + 0.02 * Math.sin(t * 0.7),
        0.08 * Math.sin(t * 1.1 + 0.7),
      );
    }
    const cadence = Math.abs(Math.sin(t * 2.5));
    return clampPose(
      0.055 * Math.sin(t * 0.9),
      -0.12 - 0.075 * cadence * (0.4 + 0.6 * v),
      0.035 * Math.sin(t * 1.2),
      0.22 * (0.35 + 0.65 * v) * cadence,
    );
  }

  // Singing mode: distinct personality per voice part
  const beatPulse = Math.abs(Math.sin(beatPhase * Math.PI));
  const doubleTimePulse = Math.abs(Math.sin(beatPhase * Math.PI * 2));
  const beatSway = Math.sin(beatPhase * Math.PI);
  const halfNoteSway = Math.sin(beatPhase * Math.PI * 0.5);
  const downbeatNod = Math.max(0, Math.cos(beatPhase * Math.PI)) ** 2;
  const voiceLift = 0.38 + 0.62 * v;

  if (part === "treble") {
    const highNote =
      snap.trebleMidi !== undefined && snap.trebleMidi >= 74
        ? clamp((snap.trebleMidi - 72) / 8, 0.3, 1)
        : 0;
    const bounceWave = snap.isRefrain ? doubleTimePulse : beatPulse;
    return clampPose(
      0.06 * halfNoteSway + highNote * 0.2,
      (snap.isRefrain ? -0.065 * doubleTimePulse : -0.045 * beatPulse) + highNote * 0.08,
      (snap.isRefrain ? 0.145 : 0.1) * beatSway + highNote * 0.04,
      (snap.isRefrain ? 0.72 : 0.44) * bounceWave * (0.55 + 0.45 * v) + 0.08 * v,
    );
  }

  if (part === "bass") {
    const slowPendulum = Math.sin(beatPhase * Math.PI * 0.25);
    const deepNote =
      snap.bassMidi !== undefined && snap.bassMidi <= 52
        ? clamp((54 - snap.bassMidi) / 8, 0.35, 1)
        : 0;
    return clampPose(
      snap.isRefrain
        ? -0.07 + 0.06 * halfNoteSway
        : -0.19 + 0.03 * slowPendulum,
      deepNote * 0.19 - (snap.isRefrain ? 0.055 * beatPulse : 0.02 * Math.abs(slowPendulum)),
      0.085 * slowPendulum + (snap.isRefrain ? 0.055 * beatSway : 0),
      snap.isRefrain
        ? 0.5 * beatPulse * (0.55 + 0.45 * v)
        : 0.11 * Math.abs(slowPendulum) + 0.06 * v,
    );
  }

  // Lead (center, crimson cap): theatrical crooner sway, emphatic downbeat nods, voicing-amplified bounce
  return clampPose(
    0.11 * Math.sin(beatPhase * Math.PI * 0.25 + 0.4) * (0.65 + 0.35 * v),
    -0.145 * downbeatNod * voiceLift + 0.04 * halfNoteSway,
    0.155 * halfNoteSway * (0.6 + 0.4 * v),
    (0.32 + 0.62 * v) * beatPulse * (snap.isRefrain ? 1.18 : 1),
  );
}

/** A requested animation frame that has not arrived after this long is lost. */
const STALLED_FRAME_MS = 2000;
/** How long the browser gets to give back a lost GPU context before the TV builds a new one. */
const CONTEXT_RESTORE_WAIT_MS = 2000;
const WATCHDOG_INTERVAL_MS = 1000;

export interface RenderLoopControllerOptions {
  readonly target: Element;
  readonly onFrame: (now: number) => void;
  readonly onResume?: () => void;
}

export interface RenderLoopController {
  isInView(): boolean;
  isRunning(): boolean;
  start(): void;
  /**
   * Restart drawing if the target is on screen but the loop has stopped, or
   * if it asked for a frame and none came. Missed observer or visibility
   * events would otherwise leave the last frame on screen.
   */
  revive(onScreen: boolean, now: number): void;
  dispose(): void;
}

export function createRenderLoopController(
  options: RenderLoopControllerOptions,
): RenderLoopController {
  let raf = 0;
  let disposed = false;
  let inView = true;
  let requestedAt = 0;
  let lastFrameAt = 0;

  const stopRaf = (): void => {
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };

  const request = (): void => {
    requestedAt = performance.now();
    raf = requestAnimationFrame(loop);
  };

  const loop = (now: number): void => {
    lastFrameAt = performance.now();
    if (disposed || document.hidden || !inView) {
      raf = 0;
      return;
    }
    options.onFrame(now);
    if (disposed || document.hidden || !inView) {
      raf = 0;
      return;
    }
    request();
  };

  const startLoop = (): void => {
    if (disposed || document.hidden || !inView || raf) return;
    options.onResume?.();
    request();
  };

  const onVisibility = (): void => {
    if (document.hidden) {
      stopRaf();
    } else {
      startLoop();
    }
  };

  let io: IntersectionObserver | null = null;
  if (typeof IntersectionObserver !== "undefined") {
    io = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;
        if (!entry.isIntersecting) {
          inView = false;
          stopRaf();
        } else {
          inView = true;
          startLoop();
        }
      },
      { threshold: 0 },
    );
    io.observe(options.target);
  }

  document.addEventListener("visibilitychange", onVisibility);

  return {
    isInView: () => inView,
    isRunning: () => raf !== 0,
    start: startLoop,
    revive(onScreen: boolean, now: number) {
      if (disposed || document.hidden || !onScreen) return;
      inView = true;
      if (raf && now - Math.max(requestedAt, lastFrameAt) > STALLED_FRAME_MS) stopRaf();
      startLoop();
    },
    dispose() {
      disposed = true;
      stopRaf();
      io?.disconnect();
      io = null;
      document.removeEventListener("visibilitychange", onVisibility);
    },
  };
}

interface SlotRuntime {
  config: ChoirSlotConfig;
  readonly anatomy: Anatomy3D;
  model: VoiceModel;
  readonly slotRoot: THREE.Group;
  readonly choreoPivot: THREE.Group;
  readonly localOffset: THREE.Group;
  readonly beamsGroup: THREE.Object3D | null;
  readonly headpieceAnchor: THREE.Group;
  activeBuild: HeadpieceBuildResult;
  readonly figure?: Figure;
}

export interface TrioSlotPlacement {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly baseYaw: number;
}

export function computeTrioPlacement(slotIndex: number, count: number): TrioSlotPlacement {
  if (count <= 1) {
    return { x: 0, y: 0, z: 0, baseYaw: -Math.PI / 2 + 0.35 };
  }
  if (count === 2) {
    const isLeft = slotIndex === 0;
    return {
      x: isLeft ? -13.5 : 13.5,
      y: 0,
      z: 0,
      baseYaw: -Math.PI / 2 + (isLeft ? 0.36 : -0.36),
    };
  }
  if (count === 3) {
    if (slotIndex === 0) {
      return { x: -21.5, y: 0, z: -3.5, baseYaw: -Math.PI / 2 + 0.42 };
    }
    if (slotIndex === 1) {
      return { x: 0, y: 0.8, z: 3.2, baseYaw: -Math.PI / 2 + 0.14 };
    }
    return { x: 21.5, y: 0, z: -3.5, baseYaw: -Math.PI / 2 - 0.42 };
  }
  const spread = slotIndex - (count - 1) / 2;
  return {
    x: spread * 21.5,
    y: 0,
    z: -Math.abs(spread) * 2.5,
    baseYaw: -Math.PI / 2 - Math.sign(spread) * Math.min(0.45, Math.abs(spread) * 0.25),
  };
}

function headpieceColors(): HeadpieceColors {
  return {
    primary: V.white,
    secondary: V.blue,
    faint: V.blueMid,
    gold: isDarkTheme ? "#e2be64" : "#9c7318",
    red: isDarkTheme ? "#e06d6d" : "#9b2226",
    green: isDarkTheme ? "#6bbf8a" : "#1f5c3a",
  };
}

export function addPolyline(
  parent: THREE.Group,
  points: THREE.Vector3[],
  color: string,
  opacity = 0.85,
): THREE.Line {
  const geom = new THREE.BufferGeometry().setFromPoints(points);
  const mat = new THREE.LineBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity,
    fog: true,
  });
  const line = new THREE.Line(geom, mat);
  parent.add(line);
  return line;
}

export function addSegments(
  parent: THREE.Group,
  points: THREE.Vector3[],
  color: string,
  opacity = 0.8,
): THREE.LineSegments {
  const geom = new THREE.BufferGeometry().setFromPoints(points);
  const mat = new THREE.LineBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity,
    fog: true,
  });
  const segs = new THREE.LineSegments(geom, mat);
  parent.add(segs);
  return segs;
}

function disposeGroup(group: THREE.Group): void {
  group.traverse((obj: THREE.Object3D) => {
    if (obj instanceof THREE.Line || obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) {
        for (const m of obj.material) m.dispose();
      } else {
        obj.material.dispose();
      }
    }
  });
  group.clear();
}

function buildCap(k: number, colors: HeadpieceColors): HeadpieceBuildResult {
  const group = new THREE.Group();
  const pivot = new THREE.Group();
  pivot.position.set(0.3 * k, 19.6 * k, 0);
  pivot.rotation.z = 0.14;
  group.add(pivot);

  const cuffRx = 7.8 * k;
  const cuffRz = 7.8 * k;
  const ringSteps = 44;

  const cuffLevels = [
    { y: -0.75 * k, rScale: 1.02, color: colors.secondary, opacity: 0.72 },
    { y: 0.1 * k, rScale: 1.05, color: colors.gold, opacity: 0.92 },
    { y: 0.95 * k, rScale: 0.99, color: colors.primary, opacity: 0.84 },
  ];

  for (const level of cuffLevels) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= ringSteps; i += 1) {
      const a = (i / ringSteps) * Math.PI * 2;
      const wave = 1 + 0.025 * Math.sin(a * 12);
      pts.push(
        new THREE.Vector3(
          Math.cos(a) * cuffRx * level.rScale * wave,
          level.y + 0.12 * k * Math.sin(a * 8),
          Math.sin(a) * cuffRz * level.rScale * wave,
        ),
      );
    }
    addPolyline(pivot, pts, level.color, level.opacity);
  }

  const stitchPts: THREE.Vector3[] = [];
  const ribs = 24;
  for (let i = 0; i < ribs; i += 1) {
    const a = (i / ribs) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    stitchPts.push(
      new THREE.Vector3(ca * cuffRx * 1.02, -0.7 * k, sa * cuffRz * 1.02),
      new THREE.Vector3(ca * cuffRx * 0.99, 0.95 * k, sa * cuffRz * 0.99),
    );
  }
  addSegments(pivot, stitchPts, colors.faint, 0.56);

  const spine = new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 0.9 * k, 0),
    new THREE.Vector3(-0.3 * k, 6.8 * k, 0.3 * k),
    new THREE.Vector3(-4.2 * k, 9.2 * k, 1.2 * k),
    new THREE.Vector3(-7.6 * k, 7.6 * k, 1.8 * k),
  );

  const conePoint = (t: number, angle: number): THREE.Vector3 => {
    const c = spine.getPoint(t);
    const tan = spine.getTangent(t).normalize();
    const refUp = Math.abs(tan.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const n1 = new THREE.Vector3().crossVectors(tan, refUp).normalize();
    const n2 = new THREE.Vector3().crossVectors(tan, n1).normalize();
    const radius = 7.6 * k * Math.pow(1 - t, 0.86);
    return c
      .clone()
      .addScaledVector(n1, Math.cos(angle) * radius)
      .addScaledVector(n2, Math.sin(angle) * radius);
  };

  for (const t of [0.16, 0.34, 0.52, 0.7, 0.86]) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 32; i += 1) {
      pts.push(conePoint(t, (i / 32) * Math.PI * 2));
    }
    addPolyline(pivot, pts, colors.secondary, 0.68);
  }

  const meridians = 12;
  for (let m = 0; m < meridians; m += 1) {
    const angle = (m / meridians) * Math.PI * 2;
    const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= 18; s += 1) {
      pts.push(conePoint(s / 18, angle));
    }
    const isSeam = m === 0 || m === meridians / 2 || m === meridians / 4 || m === (meridians * 3) / 4;
    addPolyline(pivot, pts, isSeam ? colors.red : colors.primary, isSeam ? 0.92 : 0.7);
  }

  const tip = spine.getPoint(1);
  const pom = new THREE.Group();
  pom.position.copy(tip);
  const outerPomGeom = new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.7 * k, 1));
  const outerPomMat = new THREE.LineBasicMaterial({
    color: colors.primary,
    transparent: true,
    opacity: 0.9,
    fog: true,
  });
  pom.add(new THREE.LineSegments(outerPomGeom, outerPomMat));

  const innerPomGeom = new THREE.WireframeGeometry(new THREE.OctahedronGeometry(0.75 * k, 0));
  const innerPomMat = new THREE.LineBasicMaterial({
    color: colors.red,
    transparent: true,
    opacity: 0.92,
    fog: true,
  });
  pom.add(new THREE.LineSegments(innerPomGeom, innerPomMat));
  pivot.add(pom);

  return { group, pom, pomRestY: tip.y };
}

function addTaperedTube(
  parent: THREE.Group,
  curve: THREE.Curve<THREE.Vector3>,
  rStart: number,
  rEnd: number,
  rings: number,
  rails: number,
  color: string,
  ringColor: string,
): void {
  const frameAt = (t: number): { c: THREE.Vector3; n1: THREE.Vector3; n2: THREE.Vector3 } => {
    const c = curve.getPoint(t);
    const tan = curve.getTangent(t).normalize();
    const ref = Math.abs(tan.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const n1 = new THREE.Vector3().crossVectors(tan, ref).normalize();
    const n2 = new THREE.Vector3().crossVectors(tan, n1).normalize();
    return { c, n1, n2 };
  };

  for (let r = 0; r < rails; r += 1) {
    const a = (r / rails) * Math.PI * 2;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 18; i += 1) {
      const t = i / 18;
      const rad = rStart + (rEnd - rStart) * Math.pow(t, 0.85);
      const { c, n1, n2 } = frameAt(t);
      pts.push(
        c
          .clone()
          .addScaledVector(n1, Math.cos(a) * rad)
          .addScaledVector(n2, Math.sin(a) * rad),
      );
    }
    addPolyline(parent, pts, color, 0.88);
  }

  for (let i = 0; i < rings; i += 1) {
    const t = i / Math.max(1, rings);
    const rad = rStart + (rEnd - rStart) * Math.pow(t, 0.85);
    const { c, n1, n2 } = frameAt(t);
    const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= 12; s += 1) {
      const a = (s / 12) * Math.PI * 2;
      pts.push(
        c
          .clone()
          .addScaledVector(n1, Math.cos(a) * rad)
          .addScaledVector(n2, Math.sin(a) * rad),
      );
    }
    addPolyline(parent, pts, ringColor, 0.68);
  }
}

function buildAntlers(k: number, colors: HeadpieceColors): HeadpieceBuildResult {
  const group = new THREE.Group();

  for (const side of [1, -1] as const) {
    const beam = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.0 * k, 21.3 * k, side * 3.6 * k),
      new THREE.Vector3(0.4 * k, 24.4 * k, side * 6.2 * k),
      new THREE.Vector3(-0.7 * k, 27.6 * k, side * 9.0 * k),
      new THREE.Vector3(-1.7 * k, 30.4 * k, side * 11.1 * k),
      new THREE.Vector3(-2.4 * k, 32.5 * k, side * 11.4 * k),
    ]);
    addTaperedTube(group, beam, 0.82 * k, 0.14 * k, 9, 4, colors.primary, colors.secondary);

    const browBase = beam.getPoint(0.2);
    const brow = new THREE.CatmullRomCurve3([
      browBase,
      new THREE.Vector3(browBase.x + 2.3 * k, browBase.y + 1.1 * k, browBase.z + side * 0.9 * k),
      new THREE.Vector3(browBase.x + 4.4 * k, browBase.y + 3.2 * k, browBase.z + side * 1.1 * k),
    ]);
    addTaperedTube(group, brow, 0.48 * k, 0.1 * k, 4, 3, colors.secondary, colors.green);

    const trezBase = beam.getPoint(0.5);
    const trez = new THREE.CatmullRomCurve3([
      trezBase,
      new THREE.Vector3(trezBase.x + 1.9 * k, trezBase.y + 2.1 * k, trezBase.z + side * 1.4 * k),
      new THREE.Vector3(trezBase.x + 3.2 * k, trezBase.y + 4.8 * k, trezBase.z + side * 1.8 * k),
    ]);
    addTaperedTube(group, trez, 0.44 * k, 0.09 * k, 4, 3, colors.secondary, colors.faint);

    const royalBase = beam.getPoint(0.76);
    const royal = new THREE.CatmullRomCurve3([
      royalBase,
      new THREE.Vector3(royalBase.x + 1.2 * k, royalBase.y + 2.1 * k, royalBase.z - side * 0.6 * k),
      new THREE.Vector3(royalBase.x + 1.8 * k, royalBase.y + 4.2 * k, royalBase.z - side * 1.4 * k),
    ]);
    addTaperedTube(group, royal, 0.36 * k, 0.08 * k, 3, 3, colors.green, colors.primary);

    const burrPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 16; i += 1) {
      const a = (i / 16) * Math.PI * 2;
      burrPts.push(
        new THREE.Vector3(
          1.0 * k + Math.cos(a) * 1.15 * k,
          21.3 * k + Math.sin(a) * 0.35 * k,
          side * 3.6 * k + Math.sin(a) * 1.15 * k,
        ),
      );
    }
    addPolyline(group, burrPts, colors.green, 0.92);
  }

  const starCenter = new THREE.Vector3(3.2 * k, 27.2 * k, 0);
  const starR = 1.65 * k;
  const starSegs: THREE.Vector3[] = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (i * Math.PI) / 3;
    starSegs.push(
      starCenter.clone(),
      new THREE.Vector3(
        starCenter.x,
        starCenter.y + Math.cos(a) * starR,
        starCenter.z + Math.sin(a) * starR,
      ),
    );
  }
  starSegs.push(
    new THREE.Vector3(starCenter.x - starR * 0.45, starCenter.y, starCenter.z),
    new THREE.Vector3(starCenter.x + starR * 0.45, starCenter.y, starCenter.z),
  );
  addSegments(group, starSegs, colors.gold, 0.9);

  return { group };
}

function buildCrown(k: number, colors: HeadpieceColors): HeadpieceBuildResult {
  const group = new THREE.Group();
  const pivot = new THREE.Group();
  pivot.position.set(0.3 * k, 19.3 * k, 0);
  pivot.rotation.z = 0.08;
  group.add(pivot);

  const points = 8;
  const verts = points * 2;
  const rx = 8.0 * k;
  const rz = 8.0 * k;
  const baseY = 0;
  const bandY = 1.05 * k;
  const valleyY = 2.7 * k;
  const peakY = 5.1 * k;

  const baseRing: THREE.Vector3[] = [];
  const bandRing: THREE.Vector3[] = [];
  const topEdge: THREE.Vector3[] = [];
  const creaseSegs: THREE.Vector3[] = [];

  for (let i = 0; i <= verts; i += 1) {
    const a = (i / verts) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const isPeak = i % 2 === 0;
    const flare = isPeak ? 1.08 : 1.03;
    const topY = isPeak ? peakY : valleyY;

    const pBase = new THREE.Vector3(ca * rx, baseY, sa * rz);
    const pBand = new THREE.Vector3(ca * rx * 1.01, bandY, sa * rz * 1.01);
    const pTop = new THREE.Vector3(ca * rx * flare, topY, sa * rz * flare);

    baseRing.push(pBase);
    bandRing.push(pBand);
    topEdge.push(pTop);
    if (i < verts) {
      creaseSegs.push(pBase, pTop);
    }
  }

  addPolyline(pivot, baseRing, colors.primary, 0.88);
  addPolyline(pivot, bandRing, colors.gold, 0.92);
  addPolyline(pivot, topEdge, colors.gold, 0.96);
  addSegments(pivot, creaseSegs, colors.secondary, 0.72);

  const gemX = rx * 1.06;
  const gemY = (bandY + valleyY) * 0.52;
  const gemH = 1.05 * k;
  const gemW = 0.72 * k;
  const gemLoop = [
    new THREE.Vector3(gemX, gemY + gemH, 0),
    new THREE.Vector3(gemX, gemY, gemW),
    new THREE.Vector3(gemX, gemY - gemH, 0),
    new THREE.Vector3(gemX, gemY, -gemW),
    new THREE.Vector3(gemX, gemY + gemH, 0),
  ];
  addPolyline(pivot, gemLoop, colors.red, 0.94);

  return { group };
}

const ring = (radius: number, y: number, steps = 40, zig = 0): THREE.Vector3[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    return new THREE.Vector3(Math.cos(a) * radius, y + (i % 2 ? zig : 0), Math.sin(a) * radius);
  });

/** A paper cone with a pompom, worn slightly askew. */
function buildPartyHat(k: number, colors: HeadpieceColors): HeadpieceBuildResult {
  const group = new THREE.Group();
  const pivot = new THREE.Group();
  pivot.position.set(0.3 * k, 20.4 * k);
  pivot.rotation.set(0.16, 0, 0.12);
  group.add(pivot);
  const radius = 6 * k;
  const height = 12.5 * k;
  const at = (t: number) => radius * (1 - t);
  addPolyline(pivot, ring(radius, 0), colors.primary, 0.95);
  addPolyline(pivot, ring(at(0.08), height * 0.08), colors.gold, 0.9);
  for (const t of [0.3, 0.55, 0.78]) addPolyline(pivot, ring(at(t), height * t - 0.6 * k, 24, 1.2 * k), colors.gold, 0.92);
  const seams: THREE.Vector3[] = [];
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * Math.PI * 2;
    seams.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius), new THREE.Vector3(0, height, 0));
  }
  addSegments(pivot, seams, colors.secondary, 0.6);
  const pom = new THREE.Group();
  pom.position.set(0, height + 0.8 * k, 0);
  const tufts: THREE.Vector3[] = [];
  for (let i = 0; i < 26; i += 1) {
    const up = 1 - (2 * (i + 0.5)) / 26;
    const around = i * 2.39996;
    const flat = Math.sqrt(1 - up * up);
    tufts.push(new THREE.Vector3(), new THREE.Vector3(Math.cos(around) * flat, up, Math.sin(around) * flat).multiplyScalar(1.9 * k));
  }
  addSegments(pom, tufts, colors.primary, 0.95);
  pivot.add(pom);
  return { group, pom, pomRestY: pom.position.y };
}

function buildTopHat(k: number, colors: HeadpieceColors): HeadpieceBuildResult {
  const group = new THREE.Group();
  const pivot = new THREE.Group();
  pivot.position.set(0.3 * k, 19.8 * k, 0);
  pivot.rotation.set(-0.1, 0, 0.1);
  group.add(pivot);
  const height = 10.5 * k;
  const side = (t: number) => (7.3 - 0.9 * Math.sin(t * Math.PI) + 0.5 * t) * k;
  for (const [radius, y, opacity] of [[11, 0.5, 0.95], [10.7, 0.1, 0.6], [9.2, -0.1, 0.45], [7.4, 0, 0.9]] as const) {
    addPolyline(pivot, ring(radius * k, y * k), colors.primary, opacity);
  }
  for (const t of [0.07, 0.26]) addPolyline(pivot, ring(side(t) * 1.02, height * t), colors.red, 0.95);
  for (const t of [0.45, 0.62, 0.8]) addPolyline(pivot, ring(side(t), height * t), colors.secondary, 0.45);
  addPolyline(pivot, ring(side(1), height), colors.primary, 0.95);
  for (const r of [0.66, 0.33]) addPolyline(pivot, ring(side(1) * r, height), colors.secondary, 0.4);
  for (let i = 0; i < 20; i += 1) {
    const a = (i / 20) * Math.PI * 2;
    const line = Array.from({ length: 11 }, (_, j) => {
      const t = j / 10;
      return new THREE.Vector3(Math.cos(a) * side(t), height * t, Math.sin(a) * side(t));
    });
    addPolyline(pivot, line, colors.secondary, 0.55);
  }
  return { group };
}

// Seven-segment strokes of each digit: top, upper right, lower right, bottom, lower left, upper left, middle.
const DIGIT_SEGMENTS = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f];

/** Party glasses in the shape of the year, with the eyes behind its middle digits. */
function buildGlasses(k: number, colors: HeadpieceColors): HeadpieceBuildResult {
  const group = new THREE.Group();
  const pivot = new THREE.Group();
  pivot.position.set(GLASSES.x * k, GLASSES.y * k, 0);
  group.add(pivot);
  const digits = [...String(yearRungIn(new Date()))].map(Number);
  const w = 1.65 * k;
  const h = 3 * k;
  const pitch = 4.3 * k;
  // The frame curves back around the face.
  const at = (z: number, y: number) => new THREE.Vector3(-(z * z) / (55 * k), y, z);
  const corners = [[-w, h], [w, h], [w, 0], [w, -h], [-w, -h], [-w, 0]] as const;
  const strokes = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [5, 2]] as const;
  digits.forEach((digit, i) => {
    const z = (1.5 - i) * pitch;
    const strips: THREE.Vector3[] = [];
    strokes.forEach(([from, to], bit) => {
      if (!(DIGIT_SEGMENTS[digit] & (1 << bit))) return;
      // Lines are one pixel wide, so a bold stroke is several side by side.
      for (const inset of [0, 0.12, 0.24, 0.36, 0.48]) {
        const corner = (n: number) => {
          const [x, y] = corners[n];
          // Text reads from the wearer's right to their left. The middle stroke widens both ways.
          const inner = bit === 6 ? y + (inset - 0.24) * k : y - Math.sign(y) * inset * k;
          return at(z - (x - Math.sign(x) * inset * k), inner);
        };
        strips.push(corner(from), corner(to));
      }
    });
    addSegments(pivot, strips, colors.primary, 1);
  });
  const bridge: THREE.Vector3[] = [];
  for (const z of [-1, 0, 1]) bridge.push(at(z * pitch - (pitch / 2 - w), 0.4 * k), at(z * pitch + (pitch / 2 - w), 0.4 * k));
  for (const side of [-1, 1]) {
    const edge = at(side * (1.5 * pitch + w), 0.6 * k);
    bridge.push(edge, new THREE.Vector3(-9 * k, 0.4 * k, side * 8.4 * k));
  }
  addSegments(pivot, bridge, colors.primary, 0.95);
  return { group };
}

/** Where the glasses rest: just in front of the eyes. */
const GLASSES = { x: 8.6, y: 14.6 } as const;

function buildNone(): HeadpieceBuildResult {
  return { group: new THREE.Group() };
}

const HEADPIECE_BUILDERS: Readonly<
  Record<ConcreteHeadpieceId, (scale: number, colors: HeadpieceColors) => HeadpieceBuildResult>
> = {
  cap: buildCap,
  antlers: buildAntlers,
  crown: buildCrown,
  party: buildPartyHat,
  tophat: buildTopHat,
  glasses: buildGlasses,
  none: buildNone,
};

const DEFAULT_ELEVATION = 0.06;
/** What the camera shows of a choir with bodies, in head units. */
const FIGURE_FRAME = { middle: -17, halfHeight: 54 } as const;

export function stepCameraFromKey(
  state: { readonly azimuth: number; readonly elevation: number; readonly zoom: number },
  key: string,
): { readonly azimuth: number; readonly elevation: number; readonly zoom: number; readonly handled: boolean } {
  switch (key) {
  case "ArrowLeft":
    return {
      azimuth: state.azimuth + 0.12,
      elevation: state.elevation,
      zoom: state.zoom,
      handled: true,
    };
  case "ArrowRight":
    return {
      azimuth: state.azimuth - 0.12,
      elevation: state.elevation,
      zoom: state.zoom,
      handled: true,
    };
  case "ArrowUp":
    return {
      azimuth: state.azimuth,
      elevation: clamp(state.elevation + 0.08, -0.52, 0.68),
      zoom: state.zoom,
      handled: true,
    };
  case "ArrowDown":
    return {
      azimuth: state.azimuth,
      elevation: clamp(state.elevation - 0.08, -0.52, 0.68),
      zoom: state.zoom,
      handled: true,
    };
  case "+":
  case "=":
    return {
      azimuth: state.azimuth,
      elevation: state.elevation,
      zoom: clamp(state.zoom / 1.12, 0.58, 2.0),
      handled: true,
    };
  case "-":
  case "_":
    return {
      azimuth: state.azimuth,
      elevation: state.elevation,
      zoom: clamp(state.zoom * 1.12, 0.58, 2.0),
      handled: true,
    };
  case "0":
  case "r":
  case "R":
  case "Home":
    return {
      azimuth: 0,
      elevation: DEFAULT_ELEVATION,
      zoom: 1,
      handled: true,
    };
  default:
    return {
      azimuth: state.azimuth,
      elevation: state.elevation,
      zoom: state.zoom,
      handled: false,
    };
  }
}

export function shouldZoomOnWheel(
  event: Pick<WheelEvent, "ctrlKey" | "metaKey">,
): boolean {
  return Boolean(event.ctrlKey || event.metaKey);
}

export function mountYuleChoir(
  wrap: HTMLElement,
  audio: ChoirTelemetrySource,
  initialSlots: readonly ChoirSlotConfig[],
  opts?: MountYuleChoirOptions,
): ChoirHandle {
  const introTween = opts?.introTween ?? true;
  const getChoreography = opts?.getChoreography;
  // The heads' lines add light, so they only show on a dark ground. The choir
  // always stands on dark glass, on the TV and on the saved card, and always
  // draws in the dark palette.
  syncTheme(true);

  const createRenderer = (): THREE.WebGLRenderer => {
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    renderer.setClearColor(0, 0);
    return renderer;
  };

  let gl: THREE.WebGLRenderer;
  try {
    gl = createRenderer();
  } catch {
    wrap.textContent =
      "3D choir requires WebGL. Enable hardware acceleration or try another browser; audio and lyrics still work.";
    wrap.classList.add("head-failed");
    return {
      setSlots() {},
      getCanvas() {
        return null;
      },
      captureSnapshot() {
        return null;
      },
      dispose() {},
    };
  }
  const sharedScene = new THREE.Scene();
  sharedScene.fog = new THREE.Fog(clearHex, 40, 180);
  const sharedCamera = new THREE.PerspectiveCamera(26, 1, 5, 2000);

  let canvas = gl.domElement;
  const dressCanvas = (el: HTMLCanvasElement): void => {
    el.tabIndex = 0;
    el.setAttribute(
      "aria-label",
      "Chimera 3D Yuletide wireframe choir. Drag or use arrow keys to turn all heads together, hold Control or Command while scrolling, pinch, or press plus and minus to zoom, and double-click or press R to reset view.",
    );
    el.setAttribute("role", "img");
    el.style.display = "block";
    el.style.width = "100%";
    el.style.height = "100%";
    el.style.touchAction = "pan-y";
  };
  dressCanvas(canvas);
  wrap.appendChild(canvas);

  const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");

  let runtimes: SlotRuntime[] = [];
  let dirty = true;

  const createRuntime = (cfg: ChoirSlotConfig, sampleRate: number): SlotRuntime => {
    const anatomy = new Anatomy3D();
    anatomy.centred = true;
    anatomy.facing = 1;

    const model = new VoiceModel(cfg.body, sampleRate || audio.sampleRate || 32000);
    const beamsGroup = anatomy.scene.children[0] ?? null;

    const slotRoot = new THREE.Group();
    const choreoPivot = new THREE.Group();
    choreoPivot.rotation.order = "YXZ";
    const localOffset = new THREE.Group();
    const headpieceAnchor = new THREE.Group();

    const centerY = anatomy.poses(model).target.y;
    choreoPivot.position.set(0, centerY, 0);
    localOffset.position.set(0, -centerY, 0);

    if (beamsGroup) {
      localOffset.add(beamsGroup);
    }
    localOffset.add(headpieceAnchor);
    choreoPivot.add(localOffset);
    slotRoot.add(choreoPivot);
    sharedScene.add(slotRoot);

    const figure = opts?.figures?.(cfg.part);
    if (figure) {
      slotRoot.add(figure.group);
      if (figure.skin) anatomy.wearSkin(figure.skin);
    }

    const activeBuild = HEADPIECE_BUILDERS[cfg.hat](model.tract.scale, headpieceColors());
    headpieceAnchor.add(activeBuild.group);

    return {
      config: cfg,
      anatomy,
      model,
      slotRoot,
      choreoPivot,
      localOffset,
      beamsGroup,
      headpieceAnchor,
      activeBuild,
      figure,
    };
  };

  const disposeRuntime = (rt: SlotRuntime): void => {
    sharedScene.remove(rt.slotRoot);
    disposeGroup(rt.headpieceAnchor);
    if (rt.figure) {
      disposeGroup(rt.figure.group);
    }
    rt.anatomy.dispose();
    rt.model.dispose();
  };

  const syncSlots = (nextSlots: readonly ChoirSlotConfig[], sampleRate?: number): void => {
    const sr = sampleRate || audio.sampleRate || 32000;
    const existingByPart = new Map<VoicePartId, SlotRuntime>();
    for (const rt of runtimes) {
      existingByPart.set(rt.config.part, rt);
    }

    const nextRuntimes: SlotRuntime[] = [];
    const keepParts = new Set<VoicePartId>();

    for (const cfg of nextSlots) {
      keepParts.add(cfg.part);
      const existing = existingByPart.get(cfg.part);
      if (existing) {
        const bodyChanged = !sameBody(existing.model.body, cfg.body);
        const hatChanged = existing.config.hat !== cfg.hat;
        existing.config = cfg;
        if (bodyChanged) {
          existing.model.dispose();
          existing.model = new VoiceModel(cfg.body, sr);
        }
        if (bodyChanged || hatChanged) {
          disposeGroup(existing.headpieceAnchor);
          existing.activeBuild = HEADPIECE_BUILDERS[cfg.hat](
            existing.model.tract.scale,
            headpieceColors(),
          );
          existing.headpieceAnchor.add(existing.activeBuild.group);
        }
        nextRuntimes.push(existing);
      } else {
        nextRuntimes.push(createRuntime(cfg, sr));
      }
    }

    for (const [part, rt] of existingByPart) {
      if (!keepParts.has(part)) {
        disposeRuntime(rt);
      }
    }

    runtimes = nextRuntimes;
    resizeSlotGeometry();
    dirty = true;
  };

  let w = 0;
  let h = 0;
  let dpr = 1;
  let lastGlW = 0;
  let lastGlH = 0;
  let lastGlDpr = 0;

  const maxDpr = (): number =>
    Math.min(window.innerWidth <= 640 ? 1.5 : 2, window.devicePixelRatio || 1);

  const resizeSlotGeometry = (): void => {
    if (w <= 0 || h <= 0) return;
    if (w !== lastGlW || h !== lastGlH || dpr !== lastGlDpr) {
      gl.setPixelRatio(dpr);
      gl.setSize(w, h, false);
      lastGlW = w;
      lastGlH = h;
      lastGlDpr = dpr;
    }
    sharedCamera.aspect = w / h;
    sharedCamera.updateProjectionMatrix();
    for (const rt of runtimes) {
      rt.anatomy.resize(w, h);
    }
  };

  const fit = (): void => {
    // A canvas resize erases its pixels. Defer both resize and redraw to the
    // same animation frame, and measure the screen before the TV rotation.
    dpr = maxDpr();
    w = Math.max(1, wrap.clientWidth);
    h = Math.max(1, wrap.clientHeight);
    dirty = true;
  };

  let azimuth = introTween && !motionQuery.matches ? -0.46 : 0;
  let elevation = DEFAULT_ELEVATION;
  let zoom = 1;
  let targetAzimuth = 0;
  let targetElevation = DEFAULT_ELEVATION;
  let targetZoom = 1;
  let introClock = 0;
  let introActive = introTween && !motionQuery.matches;

  const activePointers = new Map<number, { x: number; y: number }>();
  let lastPinchDist = 0;

  const cancelIntro = (): void => {
    if (!introActive) return;
    introActive = false;
    targetAzimuth = azimuth;
  };

  const onPointerDown = (e: PointerEvent): void => {
    cancelIntro();
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    if (activePointers.size === 2) {
      const pts = [...activePointers.values()];
      lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    }
  };

  const onPointerMove = (e: PointerEvent): void => {
    const prev = activePointers.get(e.pointerId);
    if (!prev) return;
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.size === 1) {
      targetAzimuth -= dx * 0.0085;
      targetElevation = clamp(targetElevation + dy * 0.0065, -0.52, 0.68);
    } else if (activePointers.size === 2) {
      const pts = [...activePointers.values()];
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (lastPinchDist > 4 && dist > 4) {
        targetZoom = clamp(targetZoom * (lastPinchDist / dist), 0.58, 2.0);
      }
      lastPinchDist = dist;
    }
  };

  const onPointerUp = (e: PointerEvent): void => {
    activePointers.delete(e.pointerId);
    if (activePointers.size < 2) lastPinchDist = 0;
  };

  const onWheel = (e: WheelEvent): void => {
    if (!shouldZoomOnWheel(e)) return;
    e.preventDefault();
    cancelIntro();
    targetZoom = clamp(targetZoom * Math.exp(e.deltaY * 0.0012), 0.58, 2.0);
  };

  const onDblClick = (): void => {
    introActive = false;
    targetAzimuth = 0;
    targetElevation = DEFAULT_ELEVATION;
    targetZoom = 1;
  };

  const onKeyDown = (e: KeyboardEvent): void => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const next = stepCameraFromKey(
      { azimuth: targetAzimuth, elevation: targetElevation, zoom: targetZoom },
      e.key,
    );
    if (!next.handled) return;
    e.preventDefault();
    cancelIntro();
    targetAzimuth = next.azimuth;
    targetElevation = next.elevation;
    targetZoom = next.zoom;
    if (motionQuery.matches) {
      azimuth = targetAzimuth;
      elevation = targetElevation;
      zoom = targetZoom;
    }
    dirty = true;
  };

  // A phone can take the GPU away from the page. Three.js redraws if the
  // browser gives it back; if not, the canvas keeps showing its last frame.
  let contextLostAt = 0;
  const onContextLost = (): void => {
    contextLostAt = performance.now();
  };
  const onContextRestored = (): void => {
    contextLostAt = 0;
    lastGlW = lastGlH = lastGlDpr = 0;
    dirty = true;
  };

  const bindCanvas = (el: HTMLCanvasElement): void => {
    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointermove", onPointerMove);
    el.addEventListener("pointerup", onPointerUp);
    el.addEventListener("pointercancel", onPointerUp);
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("dblclick", onDblClick);
    el.addEventListener("keydown", onKeyDown);
    el.addEventListener("webglcontextlost", onContextLost);
    el.addEventListener("webglcontextrestored", onContextRestored);
  };
  const unbindCanvas = (el: HTMLCanvasElement): void => {
    el.removeEventListener("pointerdown", onPointerDown);
    el.removeEventListener("pointermove", onPointerMove);
    el.removeEventListener("pointerup", onPointerUp);
    el.removeEventListener("pointercancel", onPointerUp);
    el.removeEventListener("wheel", onWheel);
    el.removeEventListener("dblclick", onDblClick);
    el.removeEventListener("keydown", onKeyDown);
    el.removeEventListener("webglcontextlost", onContextLost);
    el.removeEventListener("webglcontextrestored", onContextRestored);
  };
  bindCanvas(canvas);

  // Swap in a fresh canvas and renderer. The scene stays; the new renderer
  // uploads it again on its first frame.
  const replaceRenderer = (): void => {
    let next: THREE.WebGLRenderer;
    try {
      next = createRenderer();
    } catch {
      return; // Try again on the next check.
    }
    const old = gl;
    const hadFocus = document.activeElement === canvas;
    unbindCanvas(canvas);
    dressCanvas(next.domElement);
    canvas.replaceWith(next.domElement);
    old.dispose();
    gl = next;
    canvas = next.domElement;
    bindCanvas(canvas);
    if (hadFocus) canvas.focus({ preventScroll: true });
    contextLostAt = 0;
    activePointers.clear();
    lastPinchDist = 0;
    lastGlW = lastGlH = lastGlDpr = 0;
    fit();
  };

  const ro = new ResizeObserver(fit);
  ro.observe(wrap);

  syncSlots(initialSlots, audio.sampleRate);
  fit();

  let lastRenderAt = performance.now();
  let bobClock = 0;
  let snapshotting = false;
  const soloView = { ...DEFAULT_VIEW };
  const choirViewFlags = { ...DEFAULT_VIEW, particles: false };
  const groupTarget = new THREE.Vector3(0, 10.5, 0);
  const offsetVec = new THREE.Vector3();

  const renderScene = (dt: number, elapsed: number): void => {
    bobClock += dt;
    if (!snapshotting && maxDpr() !== dpr) fit();
    if (w !== lastGlW || h !== lastGlH || dpr !== lastGlDpr) resizeSlotGeometry();

    if (introActive) {
      introClock = Math.min(1, introClock + dt / 1.15);
      azimuth = -0.46 * (1 - easeOutCubic(introClock));
      if (introClock >= 1) {
        azimuth = 0;
        introActive = false;
      }
    } else if (motionQuery.matches) {
      azimuth = targetAzimuth;
      elevation = targetElevation;
      zoom = targetZoom;
    } else {
      const k = 1 - Math.exp(-12 * dt);
      azimuth += (targetAzimuth - azimuth) * k;
      elevation += (targetElevation - elevation) * k;
      zoom += (targetZoom - zoom) * k;
    }

    const count = runtimes.length;
    if (w <= 0 || h <= 0) return;

    if (count === 0) {
      gl.clear(true, true, true);
      dirty = false;
      return;
    }

    const isPortrait = sharedCamera.aspect < 1;
    groupTarget.set(0, isPortrait ? 9.2 : 10.5, 0);

    const halfFov = Math.tan((sharedCamera.fov * Math.PI) / 360);
    const solo = !snapshotting && count === 3 && opts?.soloPreview?.();
    const halfW = solo ? 12 : count === 3 ? 35 : count === 2 ? 24 : count === 1 ? 13 : 13 + (count - 1) * 10.5;
    // Bring the live singers shoulder to shoulder. The saved card uses the original framing.
    const spacing = !snapshotting && !solo && count === 3 ? 0.83 : 1;
    const halfH = solo ? 19.5 : !snapshotting && count === 3 ? 23.5 : isPortrait ? 24.0 : 25.5;
    const baseDist =
      Math.max(halfH / halfFov, halfW / (halfFov * Math.max(0.35, sharedCamera.aspect))) * 1.08;
    // Shoes to hats, with room for a raised glass.
    const standing = !!opts?.figures;
    if (standing) groupTarget.y = FIGURE_FRAME.middle;
    const narrow = standing && sharedCamera.aspect < 1.1;
    const dist = (standing
      ? Math.max(FIGURE_FRAME.halfHeight, (narrow ? 47 : 56) / sharedCamera.aspect) / halfFov
      : baseDist) * zoom;
    const el = clamp(elevation, -0.52, 0.68);

    offsetVec
      .set(
        Math.sin(azimuth) * Math.cos(el),
        Math.sin(el),
        Math.cos(azimuth) * Math.cos(el),
      )
      .multiplyScalar(dist);
    sharedCamera.position.copy(groupTarget).add(offsetVec);
    sharedCamera.up.set(0, 1, 0);
    sharedCamera.lookAt(groupTarget);
    sharedCamera.updateMatrixWorld(true);

    if (sharedScene.fog instanceof THREE.Fog) {
      sharedScene.fog.near = Math.max(1, dist - 14);
      sharedScene.fog.far = dist + 90;
    }

    const viewFlags = count > 1 ? choirViewFlags : soloView;
    const choreoSnap = getChoreography ? getChoreography() : DEFAULT_CHOREOGRAPHY;
    const reducedMotion = motionQuery.matches;

    for (let i = 0; i < count; i += 1) {
      const rt = runtimes[i];
      rt.slotRoot.visible = !solo || rt.config.part === "lead";
      if (!rt.slotRoot.visible) continue;
      const placement = computeTrioPlacement(i, solo ? 1 : count);
      rt.slotRoot.position.set(placement.x * (standing ? (narrow ? 1.2 : 1.55) : spacing), placement.y, placement.z);
      rt.slotRoot.rotation.set(0, solo ? -Math.PI / 2 - 0.42 : placement.baseYaw, 0);

      const rawTele = audio.telemetryFor(rt.config.part);
      const tele = rawTele && sameBody(rawTele.body, rt.model.body) ? rawTele : null;
      const artic = tele ? VoiceModel.articFromArray(tele.t.artic) : { ...NEUTRAL };

      rt.anatomy.face.update(tele, elapsed);

      const centerY = rt.anatomy.poses(rt.model).target.y;
      const scale = rt.model.tract.scale;
      const voicing = reducedMotion ? 0 : (tele?.t.voicing ?? 0);
      const choreoPose = computeHeadChoreography(
        rt.config.part,
        i,
        choreoSnap,
        bobClock,
        voicing,
        reducedMotion,
      );

      if (rt.figure) {
        // Taller voices have taller bodies, and everyone keeps their shoes on the ground.
        const beat = reducedMotion ? 0 : choreoSnap.beatPhase;
        const party = reducedMotion || choreoSnap.mode === "idle" || choreoSnap.mode === "decree" ? 0 : 1;
        const hop = party * 0.9 * Math.abs(Math.sin(beat * Math.PI));
        rt.figure.group.scale.setScalar(scale);
        rt.slotRoot.position.y = rt.figure.feet * (1 - scale) + hop;
        rt.figure.update(reducedMotion ? 1 : bobClock, beat, party * (0.6 + 0.4 * voicing));
      }
      rt.localOffset.position.set(0, -centerY, 0);
      rt.choreoPivot.position.set(0, centerY + choreoPose.bobY * scale, 0);
      rt.choreoPivot.rotation.set(
        choreoPose.rollOffset,
        choreoPose.yawOffset,
        choreoPose.pitchOffset,
        "YXZ",
      );
      rt.slotRoot.updateMatrixWorld(true);

      // Anatomy3D.headPose converts anatomy.camera.position via beamsGroup.worldToLocal(),
      // so giving it sharedCamera's world position tracks the shared camera accurately.
      rt.anatomy.camera.position.copy(sharedCamera.position);

      const frame = rt.model.frame(artic);
      rt.anatomy.update(rt.model, frame, artic, tele, viewFlags, dt);

      if (rt.beamsGroup) {
        rt.headpieceAnchor.position.copy(rt.beamsGroup.position);
        rt.headpieceAnchor.quaternion.copy(rt.beamsGroup.quaternion);
      }

      if (rt.activeBuild.pom && rt.activeBuild.pomRestY !== undefined) {
        const modeFloor =
          choreoSnap.mode === "vamp" ? 0.55 : choreoSnap.mode === "singing" ? 0.35 : 0;
        const pomEnergy = reducedMotion ? 0 : Math.max(voicing, modeFloor);
        const springBob = Math.sin(bobClock * 8.4 + i * 1.1) * 0.62 * scale * pomEnergy;
        const bounceKick = choreoPose.bobY * 0.42 * scale;
        rt.activeBuild.pom.position.y = rt.activeBuild.pomRestY + springBob + bounceKick;
      }
    }

    gl.render(sharedScene, sharedCamera);
    dirty = false;
  };

  const loopController = createRenderLoopController({
    target: wrap,
    onResume: () => {
      lastRenderAt = performance.now();
      dirty = true;
    },
    onFrame: (now) => {
      let anyVoiceActive = false;
      for (const rt of runtimes) {
        if (audio.telemetryFor(rt.config.part) !== null) {
          anyVoiceActive = true;
          break;
        }
      }

      const choreoMode = getChoreography ? getChoreography().mode : "idle";
      const isChoreoActive =
        choreoMode === "vamp" || choreoMode === "singing" || choreoMode === "decree";

      const isActive =
        introActive ||
        activePointers.size > 0 ||
        anyVoiceActive ||
        isChoreoActive ||
        Math.abs(targetAzimuth - azimuth) > 0.002 ||
        Math.abs(targetElevation - elevation) > 0.002 ||
        Math.abs(targetZoom - zoom) > 0.002;

      const minIntervalMs = isActive ? 22 : 83;
      const sinceLast = now - lastRenderAt;

      if (dirty || sinceLast >= minIntervalMs) {
        const dt = Math.min(0.05, Math.max(0.001, sinceLast / 1000));
        const elapsed = Math.min(0.5, Math.max(0.001, sinceLast / 1000));
        lastRenderAt = now;
        renderScene(dt, elapsed);
      }
    },
  });

  const onScreen = (): boolean => {
    const box = wrap.getBoundingClientRect();
    return (
      box.width > 0 &&
      box.height > 0 &&
      box.bottom > 0 &&
      box.right > 0 &&
      box.top < window.innerHeight &&
      box.left < window.innerWidth
    );
  };

  // Once a second, check that the TV is still drawing. Each check is cheap and
  // only acts when something has gone wrong.
  const watchdog = window.setInterval(() => {
    if (document.hidden) return;
    const now = performance.now();
    if (contextLostAt && now - contextLostAt > CONTEXT_RESTORE_WAIT_MS) {
      replaceRenderer();
      return;
    }
    if (wrap.clientWidth !== w || wrap.clientHeight !== h) fit();
    loopController.revive(onScreen(), now);
  }, WATCHDOG_INTERVAL_MS);

  renderScene(0.016, 0.016);
  loopController.start();

  return {
    setSlots(nextSlots: readonly ChoirSlotConfig[], sampleRate?: number) {
      syncSlots(nextSlots, sampleRate);
    },
    getCanvas() {
      renderScene(0.016, 0.016);
      return gl.domElement;
    },
    captureSnapshot(width: number, height: number): HTMLCanvasElement | null {
      const prevW = w;
      const prevH = h;
      const prevDpr = dpr;
      const targetW = Math.max(1, Math.round(width));
      const targetH = Math.max(1, Math.round(height));

      snapshotting = true;
      try {
        w = targetW;
        h = targetH;
        dpr = 1;
        resizeSlotGeometry();
        renderScene(0, 0);

        const snap = document.createElement("canvas");
        snap.width = w;
        snap.height = h;
        const ctx = snap.getContext("2d");
        if (!ctx) return null;
        ctx.drawImage(gl.domElement, 0, 0, w, h);
        return snap;
      } finally {
        w = prevW;
        h = prevH;
        dpr = prevDpr;
        resizeSlotGeometry();
        snapshotting = false;
        renderScene(0, 0);
      }
    },
    dispose() {
      window.clearInterval(watchdog);
      loopController.dispose();
      ro.disconnect();
      unbindCanvas(canvas);
      for (const rt of runtimes) disposeRuntime(rt);
      runtimes = [];
      gl.dispose();
      gl.forceContextLoss();
      canvas.remove();
    },
  };
}
