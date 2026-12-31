// Original pen artwork from the five Moonstruck studies. Artwork uses its
// own repeatable random stream and never advances the generator.
import { lunarSurface } from "./moon.ts";
export type Pen = (d: string, w?: number, fill?: string, color?: string) => string;
const W = "#fff",
  K = "#080808",
  pi = Math.PI;
export function dice(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
export const loop = (n: number, f: (index: number) => string) =>
  Array.from({ length: n }, (_, i) => f(i)).join("");
const svg = (w: number, h: number, content: string, cls = "") =>
  `<svg aria-hidden="true" class="${cls}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${content}</svg>`;
export const path = (d: string, fill = "none", stroke = "none", sw = 1) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
export const group = (x: number, y: number, art: string, scale = 1, r = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${r}) scale(${scale})">${art}</g>`;
export const dot = (x: number, y: number, r: number, c: string) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
export const star = (x: number, y: number, r: number, color = "#ffe5a0") =>
  group(x, y, path("M0-11Q1-1 7 0Q1 1 0 11Q-1 1-7 0Q-1-1 0-11", color), r / 10);
export const wire = (d: string, w = 2, c = K, fill = "none") => path(d, fill, c, w);
export const oval = (x: number, y: number, rx: number, ry: number, stroke = K, l = 2, fill = "none") =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" stroke="${stroke}" stroke-width="${l}" fill="${fill}"/>`;
// Shared drawing coordinates for the cabinet, glass, dials and aurora.
export function television(mobile: boolean, extension = 0) {
  return mobile
    ? { x: 13, y: 185, width: 364, inset: 21, glassWidth: 322, glassHeight: 170,
      play: [55, 414], channel: [335, 414], dial: 60 }
    : { x: 140, y: 169, width: 720, inset: 24, glassWidth: 550, glassHeight: 248 + extension,
      play: [789, 230 + extension * 0.17], channel: [789, 331 + extension * 0.4], dial: 98 };
}

/**
 * The same places on a stage without a cabinet: the singers fill the "glass" from the
 * sky to the ground, and the lyrics and Play button are at their feet.
 */
export function openAir(mobile: boolean, extension = 0): ReturnType<typeof television> {
  return mobile
    ? { x: 0, y: 58, width: 390, inset: 0, glassWidth: 390, glassHeight: 482,
      play: [36, 503], channel: [0, 0], dial: 58 }
    : { x: 140, y: 56, width: 700, inset: 0, glassWidth: 700, glassHeight: 484 + extension,
      play: [98, 500 + extension], channel: [0, 0], dial: 84 };
}
/** How far a city's ground rises, to leave room for the lyrics below the singers. */
const RISE = 24;

/** What a painted city can draw with, and the space it has. */
export interface Easel {
  readonly mobile: boolean;
  readonly width: number;
  readonly height: number;
  /** Height added between the aerial and the ground, below which everything moves down. */
  readonly extension: number;
  /** Widths of extra landscape on each side. */
  readonly bleed: number;
  /** The disc behind the set: its centre and radius. */
  readonly disc: { readonly x: number; readonly y: number; readonly r: number };
  /** Moves a drawing a little in each of the three exposures. */
  readonly shift: number;
  readonly moon: string;
  readonly cartoon: (draw: (p: Pen, k: number, r: () => number) => string) => string;
  readonly face: (style: number) => string;
  /** Contour mountains, with peaks given as [position, width, height]. */
  readonly mountains: (peaks: readonly (readonly [number, number, number])[]) => string;
}

/** A place that replaces the television and the moonlit snow around it. */
export interface City {
  /** Behind the singers. */
  readonly sky: (easel: Easel) => string;
  /** In front of the sky, behind the singers. */
  readonly players: (easel: Easel) => string;
  /** From the ground line down, with whoever is standing on it. The singers stand near y = 480. */
  readonly ground: (easel: Easel) => string;
  /** The lit part of a moon of radius r, as a path. Without it the moon is eclipsed. */
  readonly moonlight?: (r: number) => string;
  /** The ground is dark, so the lyrics on it are light. */
  readonly night?: boolean;
}

export function illustratedFrame(m: boolean, index: number, frame: number, bleed = 0, extension = 0, city?: City) {
  // Extend the cabinet between the aerial and the snow. The characters, dials
  // and wires keep their original scale in both desktop compositions.
  const height = 540 + extension;
  const rand = dice(333 + frame * 185);
  const shift = [0, -0.85, 0.72][frame];
  const stroke: Pen = (d, w = 3, fill = "none", color = W) =>
    wire(
      d.replace(/-?\d+\.?\d*/g, (n) => " " + (Number(n) + (rand() - 0.5) * 2.1).toFixed(1)),
      w,
      color,
      fill,
    );
  const cartoon = (draw: (p: Pen, k: number, r: () => number) => string) => draw(stroke, frame, dice(57));
  const layer = (small: boolean, art: string, c: string) => svg(small ? 390 : 1000, height, art, c);
  function corona(m: boolean, peaks?: readonly (readonly [number, number, number])[], lit?: (r: number) => string) {
    const w = m ? 390 : 1000,
      h = height,
      r = dice(270),
      rad = m ? 150 : 275;
    const dust = loop(260, (i) => {
      const x = r() * w,
        y = r() * h * 0.8;
      return i % 20
        ? dot(x, y, 0.3 + r() * 1.15 + shift * 0.15, "#fff9")
        : star(x, y, 4 + r() * 6, "#fff");
    });
    const outer = dice(421);
    const extraStars = loop(Math.ceil(260 * bleed), (i) => {
      const y = outer() * (410 + extension);
      const radius = 0.3 + outer() * 1.1 + shift * 0.15;
      const x = w * ((i + outer()) / 260);
      return dot(-x, y, radius, "#fff9") + dot(w + x, outer() * (410 + extension), radius, "#fff9");
    });
    // A taller viewport can expose sky above the set, as well as beside it.
    const high = dice(218);
    const highStars = extension ? loop(110, () =>
      dot((high() * 1.75 - 0.15) * w, -high() * 300, 0.3 + high() + shift * 0.15, "#fff8"),
    ) : "";
    const rim = loop(112, (i) => {
      const a = (2 * pi * i) / 112,
        d = rad * (1 + 0.14 * r() ** 2);
      return wire(
        "M" +
          Math.cos(a) * rad +
          " " +
          Math.sin(a) * rad +
          " L" +
          Math.cos(a) * d +
          " " +
          Math.sin(a) * d,
        0.7,
        "#ffffff52",
      );
    });
    const sun = group(
      w * 0.49,
      rad + (m ? 53 : 42) + shift,
      rim +
        (lit
          ? `<circle r="${rad}" fill="#030303" stroke="#fff" stroke-opacity=".5" stroke-width="1.2"/>` +
            `<g class="umbra">${path(lit(rad), "#5c5c5c", "#fff", 2)}</g>`
          : `<circle class="umbra" r="${rad}" fill="#030303" stroke="#fff" stroke-width="2"/>`) +
        lunarSurface(rad) +
        group(0, 0, star(0, 0, 32, "white") + oval(0, 0, 7, 7, "white", 2), 1, 18).replace(
          "translate(0 0)",
          "translate(" + -rad * 0.8 + " " + -rad * 0.6 + ")",
        ),
    );
    const horizon = loop(26, (i) => {
      const z = i / 25;
      const margin = Math.round(bleed * 100);
      const line = loop(101 + margin * 2, (j) => {
        const t = (j - margin) / 100,
          x = w * t;
        const peak = (q: number, width: number) => Math.exp(-(((t - q) / width) ** 2));
        const signal = peaks ? peaks.reduce((sum, [q, width, height]) => sum + peak(q, width) * height, 0) :
          peak(0.062 + 0.03 * z, 0.048) * 110 +
          peak(0.96 - 0.04 * z, 0.05) * 130 +
          peak(0.84 + 0.02 * z, 0.04) * 52 +
          peak(-0.17 - 0.02 * z, 0.09) * 85 +
          peak(1.19 + 0.03 * z, 0.08) * 98 +
          peak(-0.36 + 0.05 * z, 0.075) * 128 +
          peak(1.44 - 0.02 * z, 0.11) * 70;
        const y =
          (m ? 420 : 430) +
          z * 138 +
          shift * 0.7 -
          (1 - z ** 1.9) *
            signal *
            (1 + 0.11 * Math.cos(t * 170 - z * 7) + 0.026 * Math.sin(t * 320 + z * 3));
        return (j ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
      });
      return wire(
        line + " V590H" + -w * bleed + "Z",
        0.9,
        "rgba(255,255,255," + (0.8 - 0.76 * z) + ")",
        "#020202",
      );
    });
    const mountains = `<g class="waves" transform="translate(0 ${extension})">${horizon}</g>`;
    return { stars: dust + extraStars + highStars, sun, mountains };
  }
  function frost(m: boolean) {
    const w = television(m).width;
    const snow = cartoon((p) => {
      const edge = p(
        "M0 1Q10-16 30-12Q50-23 74-13Q110-18 131 0L73 3Q70 32 65 3L30 5Q27 19 21 6L3 6Z",
        2,
        W,
        K,
      );
      return (
        group(1, 0, edge, m ? 0.73 : 1.35) +
        "<g transform=\"translate(" +
        (w - 1) +
        " 0) scale(-1 1)\">" +
        group(0, 0, edge, m ? 0.65 : 1.09) +
        "</g>"
      );
    });
    return snow;
  }
  function moonFace(m: boolean, style: number) {
    const face = cartoon((p, i) => {
      const eye = (x: number) =>
        group(
          x,
          0,
          p("M-17 0C-18-33 16-36 18-2Q18 24 0 23Q-17 22-17 0", 2, W) +
            "<g class=\"pupils\">" +
            dot(-5, 9, 5.4, K) +
            "</g>",
        );
      const cheeks = p("M-62 6l-4 10M-53 7l-4 10M-44 8l-4 10M51 9l-5 10M60 8l-5 10M69 7l-5 10", 1.8);
      const peep = "<g class=\"blink\">" + eye(-20) + eye(20) + "</g>";
      if (style === 0)
        return (
          peep +
          cheeks +
          p("M-42-35L-15-28M13-28L39-38", 3.6) +
          "<g class=\"singing\">" +
          oval(0, 35, 6, 5 + i, W, 2.8, K) +
          "</g>" +
          group(
            0,
            58,
            p("M0 0L-28-11Q-35 5-26 15L0 4L24 14Q32 3 28-11Z", 2.4, W) + oval(0, 1, 6, 6, K, 2, W),
          )
        );
      if (style === 1)
        return (
          "<g class=\"sleepy\">" +
          p("M-38-1Q-22 18-6-1M7-1Q22 19 39-2M-29 6L-33 12M-21 8L-22 14M30 6L35 11M22 9L23 15", 3.3) +
          p("M-39-17Q-24-25-11-16M12-18Q28-23 38-18", 2.2) +
          oval(0, 24, 6, 5 + i, W, 2.5) +
          "</g><g class=\"awake\">" +
          peep +
          p("M-46-31L-20-40M18-40L40-34", 3) +
          oval(1, 34, 8, 8, W, 2.6) +
          "</g>" +
          cheeks
        );
      return (
        "<g class=\"worried\">" +
        peep +
        p("M-40-29Q-27-26-12-39M14-38Q22-28 40-30", 3.2) +
        "</g>" +
        "<g class=\"shocked\">" +
        p("M-33-14L-10 12M-34 11L-9-14M8-12L31 13M9 11L33-13", 4) +
        "</g>" +
        p("M-13 33Q-9 21 2 30L12 26Q19 33 8 38L-9 38Z", 2.4, W) +
        cheeks
      );
    });
    return group(
      m ? 190 : 487,
      m ? 107 : style === 1 ? 101 : 91,
      face,
      m ? 0.8 : 1.03,
      [-5, 9, -8][style],
    );
  }
  function powder(m: boolean, which: number, art: string) {
    const w = m ? 390 : 1000;
    const hills = cartoon((p, i, r) => {
      const skyline = [
        "Q-90 430 -10 411Q83 389 206 466Q402 452 608 479Q808 479 894 418Q960 399 1010 420",
        "Q-94 361 -10 366Q121 374 222 472Q361 455 525 481Q706 449 790 467Q909 376 1010 356",
        "Q-76 458 -10 422Q100 362 226 457Q420 437 658 469Q850 426 1010 409",
      ][which];
      const front = [
        "Q-95 491 -10 476Q109 455 266 514Q420 541 693 498Q840 447 1010 494",
        "Q-94 507 -10 483Q137 441 315 503Q402 539 653 501Q868 434 1010 461",
        "Q-90 465 -10 458Q150 444 342 493Q583 544 809 495Q935 457 1010 478",
      ][which];
      const marks = loop(extension ? 25 : 17, (j) =>
        p(
          "M" + (j < 17 ? 14 + r() * (w - 50) : w + r() * 520) + " " +
            ((m ? 484 : 505) + r() * 31) + "l" + (4 + r() * 18) + " -2",
          1.4,
          "none",
          K,
        ),
      );
      // Continue the snowbanks beyond the central viewBox. The outer curves
      // share the endpoints of the original pen strokes.
      const extent = Math.ceil(w * bleed) + 20;
      const bank = m ? "Q-55 459 -6 453Q55 445 118 467Q230 471 298 465Q350 449 398 450" : skyline;
      const drift = m ? "Q-64 503 -6 485Q91 455 193 490T402 475" : front;
      const extend = (d: string, y: number, controlY: number) =>
        `M-${extent} ${y} ${d} Q${w + 80} ${controlY} ${w + extent} ${y}`;
      return (
        p(extend(bank, m ? 436 : 409, m ? 451 : [449, 342, 402][which]) + `V820H-${extent}Z`, 2, W) +
        p(extend(drift, m ? 480 : 474, m ? 455 : [513, 474, 498][which]), 1.7, "none", K) +
        marks
      );
    });
    return layer(m, group(0, extension, hills) + group(shift, extension, art), "bankfront");
  }
  function maestro(m: boolean) {
    const arms = cartoon((p) => {
      const baton =
        p("M-10 6L-61-103L-54-103L-4 4Z", 2.2, W) +
        p("M-78-92L-94-103M-66-112L-69-132M-48-112L-36-130", 2);
      const glove =
        p("M-12 15C-46-1-18-31-13-18Q1-36 4-20Q20-26 16-9Q38-21 28-3L13 16Z", 3, K) +
        p("M-12-16L-7-8M4-20L6-9M15-9L8 0M-16 13H17L16 24H-15Z", 2.4, W);
      const left =
        p(
          "M-14 22C-38 4-43-40-31-34Q-25-32-18-21C-43-69-19-71-9-33Q-17-79-2-69Q4-66 5-32C9-62 25-65 19-22Q48-49 39-21L17 18Z",
          3,
          K,
        ) + p("M-17 19L20 14L19 27L-14 31Z", 2.4, W);
      const lines = p(
        m
          ? "M64 188Q-3 164 51 115M326 187Q395 148 346 107"
          : "M143 208Q-12 179 134 149M857 219Q991 213 895 153",
        3.8,
      );
      return (
        lines +
        group(m ? 46 : 128, m ? 104 : 127, "<g class=\"cue\">" + left + "</g>", m ? 0.63 : 1.08, -21) +
        group(
          m ? 346 : 894,
          m ? 95 : 137,
          "<g class=\"beat\">" + baton + glove + "</g>",
          m ? 0.58 : 0.86,
          6,
        )
      );
    });
    const audience = cartoon((p) => {
      const bird =
        p("M-18 11Q-22-16-4-25Q14-31 20-7Q28 23 3 26Q-9 27-18 11Z", 2.5, K, K) +
        p("M-10 8Q-3-5 9 5Q22 23 2 23Q-7 24-10 8Z", 1, W, K) +
        dot(8, -13, 3, W) +
        p("M16-15L29-21L20-8Z M-10 25L-14 30H-4M7 25L6 30H15", 2, K, K) +
        p("M-13 1L-28 15L-12 7", 3, K, K);
      const book =
        p("M14 0L32 7L50 0L47 20L32 26L16 18ZM32 7V26", 2.6, W, K) +
        p("M21 9L28 12M36 12L44 9", 1.5, "none", K);
      return bird + book;
    });
    const row = (x: number, y: number, s: number) =>
      group(
        x,
        y,
        group(0, 0, audience, 1, -5) + group(78, 0, audience, 0.82, 5) + group(147, 3, audience, 0.7, -9),
        s,
      );
    const crowd = m
      ? row(45, 480, 0.73)
      : row(45, 450, 1.02) +
        "<g transform=\"translate(1000 0) scale(-1 1)\">" +
        row(62, 466, 0.98) +
        "</g>";
    return layer(m, moonFace(m, 0) + group(0, 0, arms), "players") + powder(m, 0, crowd);
  }
  function sleeper(m: boolean) {
    const cap = cartoon(
      (p) =>
        p("M-83 8Q-117-2-158 29Q-138-74-32-44Q2-38 59-1Z", 3, K) +
        p("M-85-10Q-18-32 62-9Q70-1 61 11Q-15-8-80 11Q-89 5-85-10Z", 2.5, W) +
        loop(10, (j) =>
          p("M" + (-75 + j * 14) + " " + (-6 - Math.sin(j * 0.32) * 9) + "l-2 12", 1.2, "none", K),
        ) +
        oval(-159, 31, 12, 12, W, 2.6, W) +
        star(-72, -32, 8, W) +
        star(-111, -21, 6, W),
    );
    const zzz = cartoon((p) => p("M-9-4H5L-7 9H6M17-21L34-23L20-5L38-8M47-48L69-51L52-28L74-29", 3.2));
    const sheep = cartoon((p) => {
      const legs = p(
        "M-22 21L-25 40L-17 43M-9 27L-8 45L0 46M18 22L32 37L41 35M25 13L42 25L49 21",
        4,
        "none",
        K,
      );
      const wool = p(
        "M-39-6Q-47-28-22-27Q-14-44 6-32Q30-38 31-18Q54-11 38 9Q43 28 21 26Q5 44-10 29Q-30 38-33 18Q-59 12-39-6Z",
        3,
        W,
        K,
      );
      const head =
        p("M-25-18Q-40-38-65-22Q-81-11-63 8Q-51 21-33 4Z", 2, K, K) +
        p("M-35-18Q-3-28-16-11L-39-9M-68-14Q-86-14-84-23Q-74-28-58-21", 2, K, K) +
        dot(-58, -12, 3, W) +
        dot(-46, -11, 3, W) +
        p("M-61 2Q-55 5-52 1", 1.7);
      return legs + wool + head;
    });
    const cabin =
      group(m ? 186 : 486, m ? 66 : 65, cap, m ? 0.69 : 0.84, 6) +
      moonFace(m, 1) +
      group(m ? 270 : 640, m ? 81 : 98, "<g class=\"doze\">" + zzz + "</g>", m ? 0.74 : 1);
    const wool = (x: number, y: number, s: number, a: number) =>
      group(x, y, "<g class=\"hop\">" + sheep + "</g>", s, a);
    const flock = m
      ? wool(298, 482, 0.56, 7) + wool(214, 493, 0.46, -9)
      : wool(926, 433, 1.04, 8) + wool(786, 491, 0.71, -5) + wool(108, 457, 0.96, -10);
    return layer(m, cabin, "players") + powder(m, 1, flock);
  }

  function cap(p: Pen) {
    return (
      p("M-22-10Q-24-42 4-39L46-23Q15-29 17-11Z", 2.8, K) +
      p("M-23-15Q-3-21 19-14L20-7Q-5-12-23-6Z", 2, W) +
      oval(46, -23, 6, 6, W, 1.5, W)
    );
  }
  function circuit(m: boolean) {
    const lights = cartoon((p) => {
      const cord = p(
        "M-411 229Q-457-9-241-63Q-176-78-128-46Q-100-31-62-56Q4-91 78-44Q124-11 183-49Q280-103 358 4Q424 87 423 274",
        3.4,
      );
      const bulbs = [
        [-414, 109, 27],
        [-393, 40, 38],
        [-340, -16, 19],
        [-270, -55, -4],
        [-208, -68, 12],
        [-150, -58, -13],
        [-98, -39, 22],
        [-46, -62, -15],
        [12, -66, 12],
        [76, -45, -26],
        [131, -31, 7],
        [187, -51, -8],
        [249, -67, 17],
        [312, -42, -16],
        [362, 9, 4],
        [400, 83, -16],
        [420, 163, -14],
      ];
      return (
        cord +
        bulbs
          .map(([x, y, a], j) =>
            group(
              x,
              y,
              p("M-5 0H5V10H-5Z", 2, W) +
                "<g class=\"bulb b" +
                (j % 3) +
                "\">" +
                p("M-4 9Q-17 25 1 38Q17 25 4 9Z", 2.5, j % 3 === 1 ? W : K) +
                p("M-4 17L-4 22", 1.8) +
                "</g>",
              j === 7 || j === 8 ? 0.65 : 1,
              a,
            ),
          )
          .join("")
      );
    });
    const cable = cartoon((p) =>
      p(
        m
          ? "M18 198Q-3 352 27 462M377 218Q398 425 361 459"
          : `M71 333Q48 ${424 + extension} 66 ${421 + extension}M913 373Q940 ${411 + extension} 922 ${425 + extension}`,
        3.3,
      ),
    );
    const plug = cartoon(
      (p) =>
        p("M-30-8L-61-8 M-31 7L-61 7", 5, "none", K) +
        p("M9 0Q5-21-34-18L-34 17Q2 21 9 0Z", 3, K, K) +
        p("M-17-12V12M-10-9V9", 2.2),
    );
    const fixer = cartoon(
      (p) =>
        p(
          "M-2 10L-6 53L-27 79H-38M-6 53L12 76H23M-5 29L-28 41L-57 36M0 30L-34 18L-59 21",
          3.6,
          "none",
          K,
        ) +
        p("M-23 0C-22-26 20-29 21 0Q20 15-2 15Q-23 15-23 0Z", 3, W, K) +
        dot(-14, -2, 2.5, K) +
        dot(-6, -2, 2.5, K) +
        oval(-9, 7, 3, 2, K, 1.5) +
        cap(p).replaceAll("stroke=\"#fff\"", "stroke=\"#080808\"") +
        p("M-11 16Q16 17 33 6T70 6", 5, "none", K),
    );
    const socket = cartoon(
      (p) => p("M-8-1Q-4-18 17-18L42-18L42 17H16Q-4 17-8-1Z", 3, K, K) + p("M27-12V12M18-9V9", 2.2),
    );
    const hardware =
      wire(
        m
          ? "M26 449Q24 495 85 490M362 451Q351 497 285 490"
          : "M58 398Q26 471 115 464M923 418Q938 479 884 481",
        3.4,
        K,
      ) +
      group(m ? 84 : 115, m ? 490 : 464, socket, m ? 0.52 : 0.92, 4) +
      group(m ? 285 : 884, m ? 490 : 481, plug, m ? 0.54 : 1, 4) +
      group(m ? 325 : 921, m ? 469 : 448, fixer, m ? 0.57 : 1.04, -4);
    return (
      layer(
        m,
        moonFace(m, 2) +
          group(m ? 195 : 486, m ? 100 : 103, lights, m ? 0.43 : 1.01) +
          group(0, 0, cable),
        "players",
      ) + powder(m, 2, hardware)
    );
  }

  function scenery(index: number, m: boolean) {
    return [maestro, sleeper, circuit, snowFight, post][index](m);
  }

  function snowFight(m: boolean) {
    const rabbit = cartoon((p) => {
      const line = (d: string, w = 3, fill = W) => p(d, w, fill, K);
      const ears =
        line("M-20-34Q-61-94-37-100Q-19-101-5-44Q-6-116 14-109Q32-97 8-38Z") +
        line("M-29-83L-17-53M10-91L4-60", 2, "none");
      return (
        ears +
        line("M-19-9C-59 26-46 59-18 56L19 57Q41 55 11 43C31 17 23-10 15-12Z") +
        oval(-44, 37, 12, 12, K, 3, W) +
        line("M-29-18C-37-62 20-62 30-33Q49-8 13-2Q-22 3-29-18Z") +
        dot(6, -27, 3, K) +
        dot(18, -26, 3, K) +
        dot(33, -18, 4, K) +
        line("M14-14L23-12M-19-3L-54 0L-75-16M-12 0L22-2", 5, "none") +
        line("M-8 20L26 12L42 21M-7 13L30 2L38 7", 3, "none") +
        oval(50, 9, 16, 16, K, 2.5, W)
      );
    });
    const impact = cartoon(
      (p) =>
        p(
          "M-33-14Q-40-43-14-29Q-5-58 9-29Q35-46 28-16Q60-4 25 8Q41 28 17 20Q6 46-9 21Q-36 37-26 11Q-61 3-33-14Z",
          2,
          W,
        ) +
        p("M-56-18L-79-31M-35-42L-41-59M40 22L50 39M42-22L67-36", 3) +
        dot(51, 2, 5, W) +
        dot(-54, 16, 6, W),
    );
    const face = group(
      m ? 192 : 482,
      m ? 99 : 91,
      cartoon(
        (p) =>
          p("M-48-7Q-45-54 5-49Q42-51 48-5", 3) +
          oval(-49, -1, 11, 22, W, 3, K) +
          oval(49, -1, 11, 22, W, 3, K) +
          oval(-18, 0, 16, 23, W, 2, W) +
          oval(18, 0, 16, 23, W, 2, W) +
          dot(-24, 8, 5, K) +
          dot(12, 8, 5, K) +
          p("M-35-26L-12-33M12-33L37-25", 3) +
          oval(0, 36, 7, 7, W, 2.8),
      ),
      m ? 0.78 : 0.97,
      -8,
    );
    const splash = group(
      m ? 175 : 464,
      m ? 99 : 91,
      "<g class=\"splat\">" + impact + "</g>",
      m ? 0.57 : 0.79,
    );
    const game =
      group(m ? 104 : 91, m ? 489 : 442, rabbit, m ? 0.49 : 0.86, -8) +
      "<g transform=\"translate(" +
      (m ? 287 : 906) +
      " " +
      (m ? 487 : 435) +
      ") scale(-1 1)\">" +
      group(0, 0, rabbit, m ? 0.43 : 0.77, 12) +
      "</g>";
    const trail = group(
      m ? 175 : 464,
      m ? 99 : 91 - extension,
      "<g class=\"lob\">" + oval(0, 0, m ? 9 : 15, m ? 9 : 15, K, 2, W) + "</g>",
    );
    return layer(m, face + splash, "players") + powder(m, 1, game + trail);
  }

  function post(m: boolean) {
    const envelope = (s = 1, a = 0) =>
      group(
        shift,
        0,
        wire("M-22-14H22V14H-22Z", 2.2, K, W) + wire("M-21-13L0 3L21-13M-21 13L-6-2M21 13L6-2", 2.2, K),
        s,
        a,
      );
    const moon = cartoon(
      (p, i) =>
        p("M-44-21L-71-41Q-4-74 57-42L44-22Z", 2.5, K) +
        p("M-43-22H46Q97-8 29-12L-42-15Z", 2, W) +
        group(0, -39, envelope(0.46)) +
        oval(-19, 6, 17, 21, W, 2, W) +
        oval(19, 6, 17, 21, W, 2, W) +
        dot(-11, 13, 5, K) +
        dot(26, 11, 5, K) +
        group(6, 42, envelope(0.98, i * 4 - 5)),
    );
    const mail = cartoon((p) => {
      const line = (d: string, w = 3, fill = W) => p(d, w, fill, K);
      const bag =
        line("M-9-21H4L6 56H-11Z M-45 60Q-28 44 11 53L34 59", 3) +
        p("M-49-19V-67Q-49-90-25-90H21Q51-89 51-61V-19Z", 2.7, K, W) +
        line("M20-20V-62Q20-100 46-74Q54-68 51-19Z", 2, W) +
        line("M-14-44V-112H17V-97H-8V-44Z", 3, W) +
        dot(-11, -41, 5, W);
      return (
        bag +
        group(43, -51, envelope(0.9, -17)) +
        group(60, -29, envelope(0.83, 17)) +
        group(40, -12, envelope(0.93, -14))
      );
    });
    const chimney = cartoon((p) => {
      const line = (d: string, w = 3, fill = W) => p(d, w, fill, K);
      const legs = p(
        "M-19-19L-36-83L-62-88Q-75-113-50-117L-21-112L-4-66L9-104L48-119Q72-112 60-93L31-85L21-28Z",
        3.4,
        K,
        W,
      );
      return (
        "<g class=\"boots\">" +
        legs +
        p("M-34-83L-16-90M9-81L27-73", 6) +
        "</g>" +
        line("M-40-17V58H42V-17M-48-37H49V-13H-48Z") +
        line("M-38 7H40M-40 32H41M-14-12V6M17 7V32M-16 32V56", 2, "none") +
        line("M-47-36Q-34-54-9-43Q21-56 50-37Q55-30 36-30H-40Z") +
        line("M-65 61Q-28 42 15 54Q38 46 73 62", 2)
      );
    });
    const stream = loop(5, (i) =>
      group(
        m ? 32 + i * 27 : 76 + i * 48,
        (m ? 59 : 95) + Math.cos(i * 1.6) * 25,
        "<g class=\"airmail\" style=\"--lag:-" +
          i * 0.32 +
          "s\">" +
          envelope(m ? 0.47 : 0.76, i * 38 - 32) +
          "</g>",
      ),
    );
    const delivery =
      group(m ? 110 : 88, m ? 494 : 436, mail, m ? 0.49 : 0.89, -4) +
      group(m ? 265 : 909, m ? 495 : 428, chimney, m ? 0.53 : 1, 5);
    return (
      layer(m, group(m ? 191 : 487, m ? 104 : 91, moon, m ? 0.77 : 0.97, 5) + stream, "players") +
      powder(m, 1, delivery)
    );
  }

  function cabinet() {
    const { x, y, width: w, glassWidth, glassHeight, inset } = television(m, extension);
    const h = m ? 286 : 330 + extension;
    const aerial = group(
      w * 0.5,
      0,
      [-1, 1]
        .map((side) =>
          group(
            side * 6,
            -9,
            stroke("M-3 0L-2-65L-1-65L-1-164H1V-65L3-64L3 0Z", 1.4, K) +
              oval(shift, -164, 6, 6, W, 1.5, K) +
              stroke("M-5-164H6M0-170V-158", 1.1),
            1,
            side * 55,
          ),
        )
        .join("") + loop(7, (i) => oval(0, -i * 2.6, 48 - i * 5, 8, W, 1, K)),
      m ? 0.87 : 1,
    );
    // Both families of grid lines share the same two converging side edges.
    const taper = (m ? 22 : 40) + shift;
    const depth = (m ? 14 : 18) + shift * 0.4;
    const top =
      wire(`M0 0L${taper} ${-depth}H${w - taper}L${w} 0Z`, 1, W, K) +
      loop(37, (i) => {
        const u = (i + 1) / 38;
        return wire(`M${u * w} 0L${taper + u * (w - 2 * taper)} ${-depth}`, 0.65, "#bbb");
      }) +
      loop(5, (i) => {
        const t = (i + 1) / 6;
        return wire(`M${t * taper} ${-t * depth}H${w - t * taper}`, 0.7, "#bbb");
      });
    const box = (x: number, y: number, b: number, t: number, r: number, fill = "none") =>
      `<rect x="${x}" y="${y}" width="${b}" height="${t}" rx="${
        r + shift * 0.46
      }" fill="${fill}" stroke="white" stroke-width="1.1"/>`;
    const body =
      box(0, 0, w, h, 7, K) +
      box(4, 4, w - 8, h - 8, 6) +
      loop(m ? 4 : 6, (i) => {
        const pad = (inset - 7) * (1 - i / (m ? 4 : 6));
        return box(inset - pad, inset - pad, glassWidth + pad * 2, glassHeight + pad * 2, 15 + i * 2.4);
      });
    const vents = group(
      m ? 83 : 604,
      m ? 212 : 219 + extension * 0.52,
      loop(m ? 6 : 9 + Math.round(extension * 0.06), (i) =>
        wire("M0 " + (8 * i + shift * 0.4) + "l6-3h" + (m ? 192 : 84) + "l-6 3z", 1, "#ddd"),
      ),
    );
    return layer(
      m,
      group(
        x + shift * 0.45,
        y - shift * 0.35,
        top + body + vents + aerial + frost(m),
      ),
      "cabinet",
    );
  }
  const { stars, sun, mountains } = corona(m, undefined, city?.moonlight);
  const width = m ? 390 : 1000;
  if (city) {
    const r = m ? 150 : 275;
    const easel: Easel = {
      mobile: m, width, height, extension, bleed, shift, cartoon, moon: sun,
      disc: { x: width * 0.49, y: r + (m ? 53 : 42) + shift, r },
      face: (style) => moonFace(m, style),
      mountains: (peaks) => corona(m, peaks).mountains,
    };
    return svg(width, height, stars + city.sky(easel), "field") +
      layer(m, city.players(easel), "players") + layer(m, group(shift, extension - RISE, city.ground(easel)), "bankfront");
  }
  const sky = svg(width, height, stars + sun + mountains, "field");
  return sky + cabinet() + scenery(index, m);
}

export function dialArt(frame: number) {
  const n = [0, 1, -1][frame];
  const ticks = loop(30, (i) => group(48, 48, wire("M0-37V-42M0 27V32", 1.4, W), 1, 12 * i + n));
  const body = loop(5, (i) => oval(48 + i * 1.5, 48 - i * 0.7, 33, 33 + n * 0.36, W, 0.95));
  return svg(
    96,
    96,
    body +
      ticks +
      oval(48, 48, 25, 25, W, 1.5, K) +
      group(48, 48, wire("M-3 22V-22H3V22ZM-1-23V-36", 2, W) + dot(0, -23, 4, W), 1, n * 2),
    "dial-art",
  );
}
