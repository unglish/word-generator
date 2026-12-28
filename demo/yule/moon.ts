// The moon behind the TV, drawn as a sphere seen straight on. Every mark is a
// point on the unit sphere projected onto the page, so craters and seas
// foreshorten toward the edge and the lines of latitude and longitude curve
// the way a globe's do.
//
// View space: x to the right, y down the page, z toward the viewer. A point is
// visible when z > 0, and it lands at (x, y) times the radius.

type Vec = readonly [x: number, y: number, z: number];

const deg = Math.PI / 180;
// The pole leans away from the viewer and to the upper left, so the lines of
// longitude meet just past the rim instead of behind the face.
const POLE_LEAN = 14 * deg;
const POLE_ROLL = -24 * deg;
// Light from the upper left and a little in front.
const LIGHT = unit([-0.55, -0.62, 0.56]);

// Seas and craters, placed by where their centres fall on the disc (as
// fractions of the radius) and sized by their angular radius on the sphere.
// They keep to the sides, clear of the faces drawn over the middle.
const SEAS: readonly (readonly [x: number, y: number, size: number])[] = [
  [-0.62, -0.62, 0.21],
  [0.58, -0.7, 0.17],
  [-0.48, -0.3, 0.18],
  [0.6, -0.34, 0.2],
];
const CRATERS: readonly (readonly [x: number, y: number, size: number])[] = [
  [-0.5, -0.8, 0.075],
  [-0.74, -0.46, 0.055],
  [-0.43, -0.58, 0.035],
  [0.47, -0.84, 0.06],
  [0.74, -0.52, 0.065],
  [0.44, -0.55, 0.03],
  [-0.86, -0.3, 0.04],
  [0.88, -0.36, 0.035],
  [-0.36, -0.88, 0.03],
  [0.36, -0.9, 0.028],
  [-0.66, -0.14, 0.05],
  [0.78, -0.18, 0.045],
];

function unit([x, y, z]: Vec): Vec {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
}
const add = (a: Vec, b: Vec, s = 1): Vec => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const scale = (a: Vec, s: number): Vec => [a[0] * s, a[1] * s, a[2] * s];
const dotProduct = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const n = (v: number) => v.toFixed(1);

// A point at a latitude and longitude on the moon's own globe, turned by the
// pole's lean and roll into view space.
function globePoint(lat: number, lon: number): Vec {
  const x = Math.cos(lat) * Math.sin(lon);
  const y = -Math.sin(lat);
  const z = Math.cos(lat) * Math.cos(lon);
  const leanY = y * Math.cos(POLE_LEAN) - z * Math.sin(POLE_LEAN);
  const leanZ = y * Math.sin(POLE_LEAN) + z * Math.cos(POLE_LEAN);
  return [
    x * Math.cos(POLE_ROLL) - leanY * Math.sin(POLE_ROLL),
    x * Math.sin(POLE_ROLL) + leanY * Math.cos(POLE_ROLL),
    leanZ,
  ];
}

// The disc point at fractions (fx, fy) of the radius, lifted onto the sphere.
function surfacePoint(fx: number, fy: number): Vec {
  return [fx, fy, Math.sqrt(Math.max(0, 1 - fx * fx - fy * fy))];
}

// Two directions along the surface at c: u runs around the disc, v toward its
// edge. Circles drawn with them foreshorten along v near the rim.
function tangents(c: Vec): readonly [u: Vec, v: Vec] {
  const u = unit([c[1], -c[0], 0]);
  return [u, cross(c, u)];
}

// Points on the sphere around c, at angular radius reach(i): a whole circle,
// or an open arc of `span` radians starting at `from`.
function ring(c: Vec, count: number, reach: (i: number) => number, from = 0, span = 2 * Math.PI) {
  const [u, v] = tangents(c);
  const gaps = span < 2 * Math.PI ? count - 1 : count;
  return Array.from({ length: count }, (_, i) => {
    const theta = from + (span * i) / gaps;
    const a = reach(i);
    return add(scale(c, Math.cos(a)), add(scale(u, Math.cos(theta)), v, Math.sin(theta)), Math.sin(a));
  });
}

// Visible stretches of a run of sphere points, as path segments.
function visibleRuns(points: readonly Vec[], rad: number) {
  let d = "";
  let drawing = false;
  for (const [x, y, z] of points) {
    if (z <= 0.002) {
      drawing = false;
      continue;
    }
    d += `${drawing ? "L" : "M"}${n(x * rad)} ${n(y * rad)}`;
    drawing = true;
  }
  return d;
}

// A smooth closed curve through projected points: straight to each midpoint,
// bent at each point.
function closedCurve(points: readonly Vec[], rad: number) {
  const at = (i: number) => points[i % points.length];
  const mid = (i: number) => {
    const a = at(i);
    const b = at(i + 1);
    return `${n(((a[0] + b[0]) / 2) * rad)} ${n(((a[1] + b[1]) / 2) * rad)}`;
  };
  let d = "M" + mid(0);
  for (let i = 1; i <= points.length; i++) {
    const p = at(i);
    d += `Q${n(p[0] * rad)} ${n(p[1] * rad)} ${mid(i)}`;
  }
  return d + "Z";
}

// Lines of longitude every 20 degrees and of latitude every 20, sampled every
// 4 degrees.
function graticule(rad: number) {
  const line = (count: number, at: (i: number) => Vec) =>
    visibleRuns(Array.from({ length: count }, (_, i) => at(i)), rad);
  let d = "";
  for (let lon = 0; lon < 360; lon += 20) d += line(46, (i) => globePoint((i * 4 - 90) * deg, lon * deg));
  for (let lat = -80; lat <= 80; lat += 20) d += line(91, (i) => globePoint(lat * deg, i * 4 * deg));
  return `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width=".8"/>`;
}

function seas(rad: number, rand: () => number) {
  return SEAS.map(([fx, fy, size]) => {
    const c = surfacePoint(fx, fy);
    // Wider around the disc than toward its edge, with a wobbly shore.
    const points = ring(c, 13, (i) => {
      const theta = (2 * Math.PI * i) / 13;
      return 0.9 * size * (0.78 + rand() * 0.42) * Math.hypot(1.2 * Math.cos(theta), Math.sin(theta));
    });
    const [u, v] = tangents(c);
    let stipple = "";
    for (let i = 0; i < 18; i++) {
      const p = unit(add(add(c, u, (rand() - 0.5) * size * 1.6), v, (rand() - 0.5) * size * 1.2));
      stipple += `<circle cx="${n(p[0] * rad)}" cy="${n(p[1] * rad)}" r="${(0.5 + rand() * 0.5).toFixed(2)}" fill="#fff" fill-opacity="${(0.25 + 0.3 * p[2]).toFixed(2)}"/>`;
    }
    return `<path d="${closedCurve(points, rad)}" fill="#fff" fill-opacity=".11" stroke="#fff" stroke-opacity=".3" stroke-width=".9"/>${stipple}`;
  }).join("");
}

function craters(rad: number) {
  return CRATERS.map(([fx, fy, size]) => {
    const c = surfacePoint(fx, fy);
    const rim = ring(c, 20, () => size);
    // The inner wall facing the light is on the far side of the bowl: an arc
    // centred on the direction away from the light.
    const [u, v] = tangents(c);
    const away = Math.atan2(-dotProduct(v, LIGHT), -dotProduct(u, LIGHT));
    const lit = ring(c, 9, () => size * 0.78, away - 1.2, 2.4);
    const peak = size > 0.05 ? `<circle cx="${n(c[0] * rad)}" cy="${n(c[1] * rad)}" r=".9" fill="#fff" fill-opacity=".55"/>` : "";
    return (
      `<path d="${closedCurve(rim, rad)}" fill="#fff" fill-opacity=".05" stroke="#fff" stroke-opacity=".65" stroke-width="1.1"/>` +
      `<path d="${visibleRuns(lit, rad)}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.3" stroke-linecap="round"/>` +
      peak
    );
  }).join("");
}

let moons = 0;

/** The moon's surface, centred on (0, 0), to draw over a black disc of radius `rad`. */
export function lunarSurface(rad: number) {
  // The page can hold several copies of the moon at once; each needs its own ids.
  const id = `moon-${++moons}`;
  const box = `x="${-rad}" y="${-rad}" width="${2 * rad}" height="${2 * rad}"`;
  const defs =
    `<clipPath id="${id}-clip"><circle r="${rad - 1}"/></clipPath>` +
    // A soft light on the upper left gives the disc its roundness.
    `<radialGradient id="${id}-light" gradientUnits="userSpaceOnUse" cx="${n(-0.36 * rad)}" cy="${n(-0.42 * rad)}" r="${n(1.4 * rad)}">` +
    "<stop offset=\"0\" stop-color=\"#fff\" stop-opacity=\".13\"/><stop offset=\".5\" stop-color=\"#fff\" stop-opacity=\".04\"/><stop offset=\"1\" stop-color=\"#fff\" stop-opacity=\"0\"/></radialGradient>" +
    // The globe lines show near the rim, where their curve reads, and fade
    // out behind the face.
    `<radialGradient id="${id}-fade" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${rad}">` +
    "<stop offset=\".35\" stop-color=\"#000\"/><stop offset=\".9\" stop-color=\"#fff\"/></radialGradient>" +
    `<mask id="${id}-mask" maskUnits="userSpaceOnUse" ${box}><rect ${box} fill="url(#${id}-fade)"/></mask>`;
  const rand = dice(1969);
  return (
    defs +
    `<g class="lunar" clip-path="url(#${id}-clip)">` +
    `<circle r="${rad}" fill="url(#${id}-light)"/>` +
    `<g mask="url(#${id}-mask)">${graticule(rad)}</g>` +
    seas(rad, rand) +
    craters(rad) +
    "</g>"
  );
}

function dice(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
