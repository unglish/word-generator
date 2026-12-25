/**
 * Thin slice of Chimera's anatomy.ts for the 3D head: view flags only.
 * Full 2D AnatomyRenderer is not vendored into the Unglish vocal demo.
 */

export interface ViewFlags {
  pressure: boolean;
  particles: boolean;
  grid: boolean;
  calipers: boolean;
}

/** Defaults for the Unglish vocal head (pressure + particles on, no calipers). */
export const DEFAULT_VIEW: ViewFlags = {
  pressure: true,
  particles: true,
  grid: false,
  calipers: false,
};
