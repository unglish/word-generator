// How the moon is lit at a given moment, from its angle to the sun
// (Meeus, Astronomical Algorithms, chapter 48; good to about half a degree).
const rad = Math.PI / 180;

/** Degrees round from new moon: 90 is first quarter, 180 full, 270 last quarter. */
export function moonAge(now: Date): number {
  const t = (now.getTime() / 86_400_000 + 2_440_587.5 - 2_451_545) / 36_525;
  const elongation = 297.8501921 + 445_267.1114034 * t;
  const [d, sun, moon] = [elongation, 357.5291092 + 35_999.0502909 * t, 134.9633964 + 477_198.8675055 * t].map((a) => a * rad);
  const age = elongation +
    6.289 * Math.sin(moon) - 2.1 * Math.sin(sun) + 1.274 * Math.sin(2 * d - moon) +
    0.658 * Math.sin(2 * d) + 0.214 * Math.sin(2 * moon) + 0.11 * Math.sin(d);
  return ((age % 360) + 360) % 360;
}

/**
 * The lit part of a disc of radius r around (0, 0), as a path. A waxing moon is lit on
 * the right as seen from the northern half of the world, and on the left from the southern.
 */
export function litShape(age: number, r: number, southern = false): string {
  const waxing = age < 180;
  const right = waxing !== southern;
  // The edge of the shadow is half an ellipse, bulging into the lit side before the half moon.
  const width = Math.cos(age * rad) * r;
  const limb = right ? 1 : 0;
  const shadow = width > 0 === right ? 0 : 1;
  return `M0 ${-r}A${r} ${r} 0 0 ${limb} 0 ${r}A${Math.abs(width).toFixed(1)} ${r} 0 0 ${shadow} 0 ${-r}Z`;
}
