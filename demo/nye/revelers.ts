// The party the choir's heads arrive in: evening dress, drinks and sparklers for
// three singers. Each figure faces along x, as the heads do, with its left hand on
// the positive side of z. The neck joins at y = -6 and the shoes stand at FEET.
import * as THREE from "three";
import type { VoicePartId } from "../yule/carols.ts";
import { addPolyline, addSegments, type Figure } from "../yule/headView.ts";

const INK = "#060606";
const WHITE = "#ffffff";
const RED = "#bf5b50";
// Chosen for how they look after the page brightens the drawing.
const GOLD = "#c1ad7a";
/** Height of the soles. */
export const FEET = -66;

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
type Ring = readonly THREE.Vector3[];
/** A level cross-section of a body: height, half width and half depth. */
type Girth = readonly [y: number, width: number, depth: number, forward?: number];

function paint(color: string, side: THREE.Side = THREE.DoubleSide): THREE.MeshBasicMaterial {
  // Pushed back a little, so the lines drawn on a surface stay on top of it.
  return new THREE.MeshBasicMaterial({ color, side, fog: false, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2 });
}

interface Skin {
  readonly fill?: string;
  readonly line?: string;
  readonly ink?: number;
  readonly rails?: number;
  /** Which rings to draw: every nth. */
  readonly hoops?: number;
  readonly outline?: number;
}

/** A solid through a row of rings, with an ink outline, as a pen would draw it. */
function loft(parent: THREE.Object3D, rings: readonly Ring[], skin: Skin = {}): void {
  const { fill = INK, line = WHITE, ink = 0.42, rails = 6, hoops = 1, outline = 0.34 } = skin;
  const n = rings[0].length;
  const middle = (ring: Ring) => ring.reduce((sum, p) => sum.add(p), v(0, 0, 0)).divideScalar(n);
  const points = [...rings.flat(), middle(rings[0]), middle(rings[rings.length - 1])];
  const faces: number[] = [];
  for (let i = 0; i < rings.length - 1; i += 1) {
    for (let j = 0; j < n; j += 1) {
      const a = i * n + j;
      const b = i * n + ((j + 1) % n);
      faces.push(a, b, a + n, b, b + n, a + n);
    }
  }
  const last = (rings.length - 1) * n;
  for (let j = 0; j < n; j += 1) {
    faces.push(points.length - 2, (j + 1) % n, j, points.length - 1, last + j, last + ((j + 1) % n));
  }
  const solid = new THREE.BufferGeometry().setFromPoints(points);
  solid.setIndex(faces);
  parent.add(new THREE.Mesh(solid, paint(fill)));

  // The same shape a little larger, seen from inside, leaves a line around its edge.
  const centers = rings.map(middle);
  const swollen = points.map((p, i) => {
    const c = i < rings.length * n ? centers[Math.floor(i / n)] : i === points.length - 2 ? centers[0] : centers[centers.length - 1];
    const out = p.clone().sub(c);
    if (out.lengthSq() < 1e-6) {
      const along = centers[centers.length - 1].clone().sub(centers[0]).normalize();
      return p.clone().addScaledVector(along, i === points.length - 2 ? -outline : outline);
    }
    return p.clone().addScaledVector(out.normalize(), outline);
  });
  for (const flip of [false, true]) {
    const shell = new THREE.BufferGeometry().setFromPoints(swollen);
    shell.setIndex(flip ? faces.toReversed() : faces);
    const mesh = new THREE.Mesh(shell, paint(line, THREE.BackSide));
    // Rings can run either way round. Keep the winding that faces outward.
    if (flip === windsOutward(swollen, faces, centers[0])) {
      shell.dispose();
      mesh.material.dispose();
    } else parent.add(mesh);
  }

  rings.forEach((ring, i) => {
    if (i % hoops === 0 && hoops > 0) addPolyline(asGroup(parent), [...ring, ring[0]], line, ink);
  });
  for (let r = 0; r < rails; r += 1) {
    const j = Math.round((r * n) / rails) % n;
    addPolyline(asGroup(parent), rings.map((ring) => ring[j]), line, ink);
  }
}

const asGroup = (o: THREE.Object3D) => o as THREE.Group;

function windsOutward(points: readonly THREE.Vector3[], faces: readonly number[], center: THREE.Vector3): boolean {
  const [a, b, c] = faces.slice(0, 3).map((i) => points[i]);
  const normal = b.clone().sub(a).cross(c.clone().sub(a));
  return normal.dot(a.clone().sub(center)) > 0;
}

const hoop = ([y, width, depth, forward = 0]: Girth, z = 0, n = 24): Ring =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return v(forward + Math.cos(a) * depth, y, z + Math.sin(a) * width);
  });

/** Rings around a curve: an arm, a trouser leg or a bottle neck. */
function sleeve(points: readonly THREE.Vector3[], radii: readonly number[], n = 12, steps = 12): Ring[] {
  const curve = new THREE.CatmullRomCurve3([...points]);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const at = t * (radii.length - 1);
    const k = Math.min(radii.length - 2, Math.floor(at));
    const r = radii[k] + (radii[k + 1] - radii[k]) * (at - k);
    const c = curve.getPoint(t);
    const along = curve.getTangent(t);
    const across = v(1, 0, 0).cross(along).normalize();
    const up = along.clone().cross(across).normalize();
    return Array.from({ length: n }, (_, j) => {
      const a = (j / n) * Math.PI * 2;
      return c.clone().addScaledVector(across, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r);
    });
  });
}

/** Smooth the listed girths into a body, and report where its front lies. */
function body(parent: THREE.Object3D, girths: readonly Girth[], skin: Skin) {
  const dense: Girth[] = [];
  const curve = (i: 1 | 2 | 3) => new THREE.SplineCurve(girths.map((g) => new THREE.Vector2(g[0], g[i] ?? 0)));
  const [width, depth, forward] = [curve(1), curve(2), curve(3)];
  const steps = (girths.length - 1) * 3;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    dense.push([width.getPoint(t).x, width.getPoint(t).y, depth.getPoint(t).y, forward.getPoint(t).y]);
  }
  loft(parent, dense.map((g) => hoop(g)), skin);
  return (y: number, z: number, proud = 0.25): THREE.Vector3 => {
    const i = Math.max(0, Math.min(dense.length - 2, dense.findIndex((g) => g[0] <= y) - 1));
    const [a, b] = [dense[i], dense[i + 1]];
    const t = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0])));
    const mix = (k: 1 | 2 | 3) => (a[k] ?? 0) + ((b[k] ?? 0) - (a[k] ?? 0)) * t;
    return v(mix(3) + mix(2) * Math.sqrt(Math.max(0, 1 - (z / mix(1)) ** 2)) + proud, y, z);
  };
}

type Front = ReturnType<typeof body>;

/** A flat patch that follows the front of a body, such as a shirt front. */
function patch(parent: THREE.Object3D, front: Front, top: number, bottom: number, half: (t: number) => number, color: string, proud = 0.3): void {
  const rows = 12;
  const cols = 6;
  const points: THREE.Vector3[] = [];
  const faces: number[] = [];
  for (let i = 0; i <= rows; i += 1) {
    const t = i / rows;
    for (let j = 0; j <= cols; j += 1) points.push(front(top + (bottom - top) * t, half(t) * ((j / cols) * 2 - 1), proud));
  }
  for (let i = 0; i < rows; i += 1) {
    for (let j = 0; j < cols; j += 1) {
      const a = i * (cols + 1) + j;
      faces.push(a, a + 1, a + cols + 1, a + 1, a + cols + 2, a + cols + 1);
    }
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  geometry.setIndex(faces);
  parent.add(new THREE.Mesh(geometry, paint(color)));
}

function ball(parent: THREE.Object3D, at: THREE.Vector3, r: number, color: string, stretch: readonly [number, number, number] = [1, 1, 1]): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), paint(color));
  mesh.position.copy(at);
  mesh.scale.set(...stretch);
  parent.add(mesh);
  return mesh;
}

function bowTie(parent: THREE.Group, front: Front, y: number, color: string): void {
  const c = front(y, 0, 1.1);
  for (const side of [-1, 1]) {
    loft(parent, [[0.35, 0.35], [3.4, 1.7], [3.7, 1.5]].map(([z, h]) =>
      Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return v(c.x + Math.cos(a) * 0.5, y + Math.sin(a) * h, side * z);
      })), { fill: color, line: WHITE, ink: 0, rails: 0, hoops: 0, outline: 0.26 });
  }
  ball(parent, v(c.x + 0.4, y, 0), 0.8, WHITE);
}

function trousers(parent: THREE.Group, stance: number, width: number, top: number): void {
  for (const side of [-1, 1]) {
    loft(parent, sleeve([v(0, top, side * stance * 0.75), v(0.6, top - 14, side * stance * 0.95), v(0, FEET + 3, side * stance)], [width, width * 0.86, width * 0.8]), { rails: 4, hoops: 0, ink: 0.55 });
    // Patent shoes, toes turned out.
    const toe = side * 0.28;
    loft(parent, [-3, -1.6, 1, 4, 6.4, 7.6].map((x, i) => {
      const r = [1.6, 2.4, 2.5, 2.5, 2.1, 0.9][i];
      return Array.from({ length: 12 }, (_, j) => {
        const a = (j / 12) * Math.PI * 2;
        return v(x, FEET + 1.2 + Math.max(-1.2, Math.sin(a) * r * 0.85), side * stance + x * toe + Math.cos(a) * r);
      });
    }), { rails: 0, hoops: 0 });
  }
}

interface Arm {
  readonly pivot: THREE.Group;
  readonly hand: THREE.Group;
}

/** A sleeve from the shoulder through the elbow to a gloved hand, which turns at the shoulder. */
function arm(parent: THREE.Group, shoulder: THREE.Vector3, elbow: THREE.Vector3, wrist: THREE.Vector3, width: number, skin: Skin = {}, cuff = WHITE): Arm {
  const pivot = new THREE.Group();
  pivot.position.copy(shoulder);
  parent.add(pivot);
  const bend = (a: THREE.Vector3, b: THREE.Vector3, t: number) => a.clone().lerp(b, t);
  const start = v(0, 0, 0);
  loft(pivot, sleeve([start, bend(start, elbow, 0.7), elbow, bend(elbow, wrist, 0.35), wrist], [width, width * 0.95, width * 0.82, width * 0.7, width * 0.66], 12, 16), { rails: 4, hoops: 4, ink: 0.4, ...skin });
  const hand = new THREE.Group();
  const reach = wrist.clone().sub(elbow).normalize();
  hand.position.copy(wrist).addScaledVector(reach, 1.6);
  pivot.add(hand);
  ball(pivot, wrist, width * 0.78, cuff);
  ball(hand, v(0, 0, 0), 2.1, WHITE, [1, 1.05, 0.92]);
  // Fingers around whatever it holds.
  for (const y of [-1, 0, 1]) addPolyline(hand, [v(2.1, y, -1.4), v(2.5, y, 0), v(2.1, y, 1.4)], INK, 1);
  return { pivot, hand };
}

/** A drink with rising bubbles. Returns what moves them. */
function drink(hand: THREE.Group, bowl: readonly Girth[], level: number): (time: number) => void {
  const foot = bowl[0][0];
  addSegments(hand, [v(0.3, -4.5, 0), v(0.3, foot, 0), v(0.3, -4.5, -1.6), v(0.3, -4.5, 1.6)], WHITE, 1);
  const wine = bowl.filter(([y]) => y <= level);
  loft(hand, wine.map((g) => hoop(g, 0, 16)), { fill: "#bb9a56", line: GOLD, ink: 0.7, rails: 0, hoops: wine.length - 1, outline: 0 });
  for (const [i, g] of bowl.entries()) {
    if (i === bowl.length - 1 || i === 0) addPolyline(hand, [...hoop(g, 0, 16), hoop(g, 0, 16)[0]], WHITE, 1);
  }
  for (const a of [0, 4, 8, 12]) addPolyline(hand, bowl.map((g) => hoop([g[0], g[1] + 0.12, g[2] + 0.12], 0, 16)[a]), WHITE, 1);
  const rim = bowl[bowl.length - 1];
  const fizz = Array.from({ length: 9 }, (_, i) => ball(hand, v(0, 0, 0), i % 3 ? 0.3 : 0.45, WHITE));
  return (time) => fizz.forEach((bubble, i) => {
    const age = (i * 0.618 + time * (0.32 + (i % 4) * 0.07)) % 1;
    const swirl = i * 2.4 + time;
    bubble.position.set(Math.cos(swirl) * rim[2] * 0.6, foot + 1 + age * (rim[0] - foot + 3.5), Math.sin(swirl) * rim[1] * 0.6);
    bubble.scale.setScalar(Math.sin(Math.PI * Math.min(1, age * 1.05)) + 0.01);
  });
}

const FLUTE: readonly Girth[] = [[3, 0.3, 0.3], [4.4, 1.2, 1.2], [8, 1.75, 1.75], [10.4, 1.8, 1.8], [12.4, 1.65, 1.65]];
const COUPE: readonly Girth[] = [[4, 0.3, 0.3], [4.9, 2.2, 2.2], [6, 3.5, 3.5], [7.1, 4.1, 4.1]];

/** Repeatable scatter, so every visit draws the same sparks and sequins. */
function scatter(seed: number): () => number {
  let s = seed;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32;
}

/** Lines thrown from a point, redrawn a dozen times a second. */
function sparks(hand: THREE.Group, at: THREE.Vector3, count: number, reach: number, spread: (u: number) => number, color: string): (time: number) => void {
  const lines = addSegments(hand, Array.from({ length: count * 2 }, () => at.clone()), color, 1);
  let shown = -1;
  return (time) => {
    const frame = Math.floor(time * 12);
    if (frame === shown) return;
    shown = frame;
    const rand = scatter(frame * 7919 + 13);
    const points: THREE.Vector3[] = [];
    for (let i = 0; i < count; i += 1) {
      const a = spread(rand());
      const far = reach * (0.35 + rand() * 0.65);
      const near = far * rand() * 0.6;
      const out = v((rand() - 0.5) * 0.5, Math.cos(a), Math.sin(a));
      points.push(at.clone().addScaledVector(out, near), at.clone().addScaledVector(out, far));
    }
    lines.geometry.setFromPoints(points);
  };
}

type Move = (time: number, lift: number) => void;

/** Turns an arm at the shoulder. A positive amount lifts the hand. */
const lifts = ({ pivot }: Arm, side: 1 | -1, amount: number): Move => (_, lift) => {
  pivot.rotation.x = -side * amount * lift;
};

function evening(group: THREE.Group): Move[] {
  // A sequinned dress, with a coupe of champagne held high.
  body(group, [[-4.6, 3.6, 3.6], [-6.6, 7, 4.2], [-8.6, 9.4, 4.8], [-12, 8.8, 5.4]], { rails: 0, hoops: 0 });
  const front = body(group, [[-10.4, 8.4, 5.6], [-15, 8, 6.2], [-23, 5.6, 4.6], [-29, 8.4, 7], [-40, 11, 9.4], [-54, 15.5, 12]], { rails: 12, hoops: 6, ink: 0.3 });
  const rand = scatter(2027);
  const glints: THREE.Vector3[] = [];
  for (let i = 0; i < 190; i += 1) {
    const y = -11.5 - rand() * 41;
    const p = front(y, (rand() - 0.5) * (y < -26 ? 18 + (-26 - y) * 0.34 : 10), 0.35);
    const size = 0.28 + rand() * 0.5;
    glints.push(p.clone().add(v(0, size, 0)), p.clone().add(v(0, -size, 0)), p.clone().add(v(0, 0, size)), p.clone().add(v(0, 0, -size)));
  }
  addSegments(group, glints, GOLD, 1);
  patch(group, front, -21.8, -24.6, () => 5, RED, 0.35);
  const pearls = Array.from({ length: 11 }, (_, i) => {
    const a = (i / 10 - 0.5) * 2.4;
    return v(Math.cos(a) * 4.7 + 0.6, -7.4 - Math.cos(a) * 1.5, Math.sin(a) * 5);
  });
  for (const p of pearls) ball(group, p, 0.62, WHITE);
  for (const side of [-1, 1]) {
    loft(group, sleeve([v(0, -50, side * 4), v(0, FEET + 3, side * 4.4)], [2.1, 1.3], 10, 4), { rails: 2, hoops: 0 });
    loft(group, [[-2.4, 1], [0, 1.7], [3.6, 1.7], [6, 0.5]].map(([x, r]) =>
      Array.from({ length: 10 }, (_, j) => {
        const a = (j / 10) * Math.PI * 2;
        return v(x, FEET + 1.6 - x * 0.16 + Math.sin(a) * r * 0.7, side * (4.4 + x * 0.24) + Math.cos(a) * r);
      })), { fill: RED, rails: 0, hoops: 0 });
    addSegments(group, [v(-2, FEET + 2, side * 4), v(-2.2, FEET, side * 4)], WHITE, 1);
  }
  const glove: Skin = { fill: "#e9e9e9", line: "#ffffff", ink: 0, rails: 0, hoops: 0 };
  const toast = arm(group, v(0, -8.8, 8.6), v(2, -3.5, 10.6), v(5, 8.4, 11.6), 2.2, glove);
  const hip = arm(group, v(0, -8.8, -8.6), v(-2, -9.6, -8.4), v(3.4, -17, -1.2), 2.2, glove);
  const bubbles = drink(toast.hand, COUPE, 6);
  return [(time) => bubbles(time), lifts(toast, 1, 0.2), lifts(hip, -1, 0.06)];
}

function jacket(group: THREE.Group, girths: readonly Girth[]): Front {
  const front = body(group, girths, { rails: 8, hoops: 0, ink: 0.34 });
  return front;
}

function party(group: THREE.Group): Move[] {
  // A dinner jacket, a bottle just opened and a sparkler.
  trousers(group, 6, 4.5, -33);
  const front = jacket(group, [[-4.6, 4, 4], [-6.6, 8.6, 5], [-9, 11.4, 5.8], [-15, 11, 7], [-24, 9, 6.2], [-31, 10, 6.8], [-38, 11, 7.2]]);
  patch(group, front, -6.6, -23, (t) => 4.8 * (1 - t) ** 0.8, WHITE);
  for (const side of [-1, 1]) {
    addPolyline(group, [front(-6.2, side * 5, 0.5), front(-11, side * 6.6, 0.5), front(-12.6, side * 5.2, 0.5), front(-13.6, side * 6.4, 0.5), front(-23.4, side * 0.4, 0.5)], WHITE, 1);
    addPolyline(group, [front(-29, side * 4.4, 0.5), front(-29.6, side * 8.2, 0.5)], WHITE, 1);
  }
  addPolyline(group, [-23.5, -27, -31, -35, -38].map((y, i) => front(y, -i * 0.35, 0.5)), WHITE, 1);
  for (const y of [-12.5, -16]) ball(group, front(y, 0, 0.5), 0.5, INK);
  for (const y of [-26, -30]) ball(group, front(y, 1.6, 0.5), 0.6, GOLD);
  patch(group, (y, z) => front(y, z + 7.4, 0.5), -12.2, -15, (t) => 1.6 * (1 - t), RED);
  bowTie(group, front, -8.2, RED);
  const spark = arm(group, v(0, -9.6, 10.2), v(5, -9, 4.2), v(9, 2.4, 4.4), 3.2);
  const pour = arm(group, v(0, -9.6, -10.2), v(3, -11, -3.6), v(10, -13.4, -0.4), 3.2);
  addSegments(spark.hand, [v(0.4, -3, 0), v(0.4, 10, 0.6)], WHITE, 1);
  const tip = v(0.4, 10, 0.6);
  const burn = sparks(spark.hand, tip, 34, 6.4, (u) => u * Math.PI * 2, GOLD);
  const core = sparks(spark.hand, tip, 16, 3, (u) => u * Math.PI * 2, WHITE);
  loft(pour.hand, sleeve([v(0.4, -7, 0), v(0.4, 2, 0), v(0.4, 6, 0), v(0.4, 11, 0)], [2.5, 2.6, 2.5, 1, 0.9], 14, 12), { rails: 4, hoops: 0, ink: 0.4, fill: "#10321d" });
  loft(pour.hand, sleeve([v(0.4, 7.6, 0), v(0.4, 11.2, 0)], [1.3, 1.1], 12, 3), { fill: GOLD, rails: 0, hoops: 0 });
  const foam = sparks(pour.hand, v(0.4, 11.4, 0), 20, 6.6, (u) => (u - 0.5) * 1.5, WHITE);
  return [burn, core, foam, lifts(spark, 1, 0.13), lifts(pour, -1, 0.1)];
}

function grand(group: THREE.Group): Move[] {
  // White tie over a well-dined front, a flute of champagne and a party horn.
  trousers(group, 6.6, 4.8, -35);
  // The tails of the coat, behind the legs.
  for (const side of [-1, 1]) {
    loft(group, sleeve([v(-5, -30, side * 5), v(-6, -42, side * 6.4), v(-6, -53, side * 6.8)], [4.4, 3.8, 1.2], 12, 8), { rails: 4, hoops: 0 });
  }
  const front = jacket(group, [[-4.6, 4.2, 4.2], [-6.6, 9, 5.2], [-9, 12, 6.2], [-16, 12.4, 8.4, 0.6], [-25, 12.6, 9.6, 1.4], [-32, 11.4, 8.6, 0.8], [-37, 10.4, 7.4]]);
  patch(group, front, -6.6, -32.6, (t) => 5 - 2.6 * Math.sin(t * Math.PI) * (t < 0.5 ? 0.25 : 0) + (t > 0.55 ? (t - 0.55) * 3 : 0), WHITE);
  addPolyline(group, Array.from({ length: 9 }, (_, i) => front(-17 - i * 1.9, 0, 0.6)), INK, 1);
  for (const side of [-1, 1]) {
    addPolyline(group, [front(-7, side * 3, 0.6), front(-17, side * 0.3, 0.6)], INK, 1);
    addPolyline(group, [front(-6.2, side * 5.4, 0.6), front(-12, side * 8, 0.6), front(-13.6, side * 6.6, 0.6), front(-15, side * 7.6, 0.6), front(-28, side * 5.4, 0.6), front(-33, side * 6.6, 0.6)], WHITE, 1);
  }
  for (const y of [-19, -23, -27]) for (const side of [-1, 1]) ball(group, front(y, side * 1.7, 0.6), 0.55, INK);
  addPolyline(group, Array.from({ length: 9 }, (_, i) => front(-25 - Math.sin((i / 8) * Math.PI) * 2.6, 1.8 + i * 0.75, 0.8)), GOLD, 1);
  bowTie(group, front, -8.2, "#e9e9e9");
  const toast = arm(group, v(0, -9.8, -10.8), v(2.4, -4.4, -11), v(6, 8, -11.6), 3.4);
  const horn = arm(group, v(0, -9.8, 10.8), v(4, -11.6, 3), v(10.8, -12, -2.4), 3.4);
  const bubbles = drink(toast.hand, FLUTE, 10.4);
  // A cardboard horn with a paper fringe, waiting for midnight.
  loft(horn.hand, sleeve([v(0, -3.4, 1), v(0.8, 3, -1), v(2, 11, -3.4)], [0.7, 1.5, 3.4], 14, 8), { fill: RED, rails: 0, hoops: 2, ink: 1 });
  const fringe = sparks(horn.hand, v(2, 11, -3.4), 14, 4.4, (u) => -0.3 + (u - 0.5) * 1.7, GOLD);
  return [bubbles, (time) => fringe(Math.floor(time * 3) / 3), lifts(toast, -1, 0.2), lifts(horn, 1, 0.16)];
}

const DRESS: Readonly<Record<VoicePartId, (group: THREE.Group) => Move[]>> = { treble: evening, lead: party, bass: grand };

/** Dress a singer. The glasses go up on the beat, and higher when they sing. */
export function reveler(part: VoicePartId): Figure {
  const group = new THREE.Group();
  const moves = DRESS[part](group);
  const offset = { treble: 0, lead: 1, bass: 2 }[part];

  // A dark shape inside the see-through head, so the city stays behind it.
  const backing = new THREE.Group();
  for (const [at, r, stretch] of [
    [v(-0.6, 13, 0), 9, [0.98, 1.24, 0.84]],
    [v(2.4, 4, 0), 5.4, [0.95, 0.9, 0.8]],
    [v(-1.6, -4, 0), 4, [0.95, 1.6, 0.95]],
  ] as const) {
    const mesh = ball(backing, at, r, INK, stretch);
    mesh.renderOrder = -1;
    (mesh.material as THREE.MeshBasicMaterial).depthWrite = false;
  }
  const update = (time: number, beat: number, energy: number) => {
    const pulse = Math.abs(Math.sin(beat * Math.PI));
    const lift = energy * (0.25 + 0.75 * pulse) + 0.12 * Math.sin(time * 0.9 + offset * 2);
    for (const move of moves) move(time + offset * 3.7, lift);
  };
  update(1, 0, 0);
  return { group, backing, feet: FEET, update };
}
