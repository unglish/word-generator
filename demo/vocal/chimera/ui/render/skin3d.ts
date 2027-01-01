/**
 * An opaque skin for the see-through head: one flat colour with a line around its edge, so the
 * head stands out from whatever is behind it. The jaw and the cheeks carry it as they do the wires.
 */
import * as THREE from "three";

export interface WireStyle {
  readonly color: string;
  readonly width: number;
  readonly alpha: number;
}

export interface Paint {
  readonly lips: string;
  readonly eyes: string;
  readonly throat: string;
}

export interface SkinColors {
  readonly fill: string;
  readonly edge: string;
  /** The wires over the skin. It hides the ones on its far side. */
  readonly wire: WireStyle;
  /** Parts drawn in a colour of their own. The rest keep the palette's greys. */
  readonly paint?: Paint;
}

/** Closed rings of equal length from the bottom of the neck up, in the rest pose. */
export interface SkinShape {
  readonly points: Float32Array;
  /** Points in a ring. */
  readonly around: number;
  /** How far the edge stands out from the skin. */
  readonly margin: number;
}

/** Writes a point in the current pose, given its index and rest position. */
export type Pose = (i: number, x: number, y: number, z: number, out: Float32Array) => void;

export class Skin {
  readonly group = new THREE.Group();
  private readonly fill: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly edge: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private rest: readonly [Float32Array, Float32Array] | null = null;

  constructor(colors: SkinColors) {
    const mesh = (color: string, side: THREE.Side) => {
      const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({
        color, side, fog: false, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2,
      }));
      m.frustumCulled = false;
      this.group.add(m);
      return m;
    };
    this.fill = mesh(colors.fill, THREE.FrontSide);
    // Seen from inside, a slightly larger shell shows only around the outline.
    this.edge = mesh(colors.edge, THREE.BackSide);
  }

  shape({ points, around, margin }: SkinShape): void {
    const rows = points.length / 3 / around;
    const faces: number[] = [];
    for (let r = 0; r < rows - 1; r++) {
      for (let j = 0; j < around; j++) {
        const a = r * around + j, b = r * around + ((j + 1) % around);
        faces.push(a, b, a + around, b, b + around, a + around);
      }
    }
    // The crown and the bottom of the neck are nearly flat: close each with a fan.
    const top = (rows - 1) * around;
    for (let j = 1; j < around - 1; j++) faces.push(0, j + 1, j, top, top + j, top + j + 1);
    for (const m of [this.fill, this.edge]) {
      m.geometry.setIndex(faces);
      m.geometry.setAttribute("position", new THREE.BufferAttribute(points.slice(), 3).setUsage(THREE.DynamicDrawUsage));
    }
    this.fill.geometry.computeVertexNormals();
    const normals = this.fill.geometry.getAttribute("normal").array;
    this.fill.geometry.deleteAttribute("normal");
    this.rest = [points, points.map((p, i) => p + normals[i] * margin)];
  }

  /** Moves the given points. The rest stay as they were. */
  pose(moving: readonly number[], place: Pose): void {
    if (!this.rest) return;
    [this.fill, this.edge].forEach((m, which) => {
      const from = this.rest![which];
      const at = m.geometry.getAttribute("position") as THREE.BufferAttribute;
      for (const i of moving) place(i, from[3 * i], from[3 * i + 1], from[3 * i + 2], at.array as Float32Array);
      at.needsUpdate = true;
    });
  }

  dispose(): void {
    for (const m of [this.fill, this.edge]) {
      m.geometry.dispose();
      m.material.dispose();
    }
  }
}
