import { letters } from "./dedicationLetters.ts";

const poses = [
  {
    legs: "M0 -1 L-18 -6 L-29 -15 M0 -1 L-1 -14 L10 -22",
    blades: "M-34 -10 L-25 -20 M5 -27 L15 -17",
    tilt: 0,
  },
  {
    legs: "M0 -1 L-17 -1 L-31 -8 M0 -1 L-7 -12 L-2 -26",
    blades: "M-35 -2 L-28 -14 M-9 -28 L4 -24",
    tilt: -1,
  },
  {
    legs: "M0 -1 L-14 -9 L-21 -21 M0 -1 L5 -12 L16 -17",
    blades: "M-27 -17 L-15 -25 M12 -24 L20 -11",
    tilt: 1,
  },
] as const;

function measure(text: string): number {
  return Array.from(text).reduce((sum, ch) => sum + letters[ch][0], 0);
}

// Use the original typeset banner whenever the drawing would lose characters
// or require shrinking the name to fit more than two lines.
function layout(target: string) {
  if (!/^[A-Za-z '-]+$/.test(target)) return null;
  const rows: string[] = [];
  let row = "";
  for (const word of target.trim().split(/ +/)) {
    const next = row ? row + " " + word : word;
    if (row && measure(next) > 342) {
      rows.push(row);
      row = word;
    } else {
      row = next;
    }
  }
  rows.push(row);
  const width = Math.max(216, ...rows.map(measure));
  if (rows.length > 2 || width > 410) return null;
  const leading = /[fgjpqyzQ]/.test(rows[0]) ? 87 : 75;
  const last = 38 + (rows.length - 1) * leading;
  const height = last + 126;
  return {
    rows,
    leading,
    last,
    height,
    width: Math.max(width + 147, height * 1.97),
  };
}

function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attrs))
    el.setAttribute(key, String(value));
  return el;
}

function group(x: number, y: number, transform = "") {
  return svg("g", { transform: `translate(${x} ${y}) ${transform}` });
}

function drawFrame(box: NonNullable<ReturnType<typeof layout>>, index: number) {
  const { rows, leading, last } = box;
  const pose = poses[index];
  // Each drawing has its own repeatable pen wobble. Never consume the carol RNG.
  let seed = 42122 + index * 3077;
  function jitter() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296 - 0.5;
  }
  function stroke(
    d: string,
    thickness: number,
    color = "var(--fg)",
    roughness = 2,
  ) {
    return svg("path", {
      d: d.replace(/-?\d+(?:\.\d+)?/g, (n) =>
        (Number(n) + jitter() * roughness).toFixed(2),
      ),
      stroke: color,
      "stroke-width": thickness,
    });
  }

  const frame = group(box.width / 2, 0);
  const red = "var(--scarf)";
  const green = "var(--script)";
  const center = rows.length === 1 ? -12 : 0;
  const prefix = group(center, 16, "rotate(-3) scale(.91)");
  prefix.append(
    stroke(
      "M-23 13 L-19 -12 M-28 -9 Q-15 -14 -5 -14 M-25 1 L-12 -2 M-7 -2 C-17 12 -1 19 1 4 Q3 -6 -7 -2 M9 -3 L9 10 Q12 -5 20 -3",
      2.8,
      red,
      1.6,
    ),
  );
  frame.append(prefix);
  for (const side of [-1, 1]) {
    const rays = group(center + side * 39, 16, `scale(${side} 1)`);
    rays.append(stroke("M0 0 L10 -4 M1 5 L9 7", 1.65, green));
    frame.append(rays);
  }
  rows.forEach((row, k) => {
    const line = group(25, 38 + k * leading, "rotate(-2) skewX(-5)");
    let x = -measure(row) / 2;
    for (const ch of row) {
      const [advance, d] = letters[ch];
      if (d) {
        const letter = group(x, jitter() * 1.4);
        letter.append(
          stroke(d, ch === ch.toUpperCase() ? 5.6 : 4.6, green, 2.35),
          stroke(d, 1.05, green, 3.65),
        );
        if (ch === "M")
          letter.append(
            stroke("M4 2 Q-20 -7 -18 16 Q-18 22 -13 22 Q-9 22 -8 15", 3, green),
          );
        line.append(letter);
      }
      x += advance;
    }
    frame.append(line);
  });

  // The loop follows the last line, leaving room for descenders above it.
  const half = Math.max(88, measure(rows[rows.length - 1]) / 2);
  const x = -half - 6;
  const end = half + 38;
  const sweep = `M${x + 5} 2 C${
    x + 44
  } -3 80 54 97 24 C113 -6 -36 50 -45 24 C-52 0 ${end - 27} 20 ${end} -4`;
  const ice = group(0, last + 83);
  const fringe = group(end, -3);
  fringe.append(stroke("M-1 -2 L4 -7 M1 0 L8 -3 M2 2 L9 1", 1.7, red));
  ice.append(
    stroke(sweep, 5.4, red),
    stroke(sweep, 1.2, "var(--scarf-edge)", 3.1),
    fringe,
  );
  const skater = group(x - 7, 0, `rotate(${pose.tilt * 6})`);
  const face = group(23, 6, `rotate(${60 + pose.tilt * 7})`);
  const head = stroke(
    "M-14 -3 C-13 -19 11 -20 14 -4 Q17 14 0 14 Q-15 14 -14 -3 Z",
    2.2,
  );
  head.setAttribute("fill", "var(--paper)");
  face.append(
    head,
    svg("ellipse", { cx: -8, cy: -1, rx: 1.6, ry: 2.2, fill: "currentColor" }),
    svg("ellipse", { cx: -1, cy: -2, rx: 1.4, ry: 2.1, fill: "currentColor" }),
    svg("ellipse", {
      cx: -4,
      cy: 6,
      rx: 2.3,
      ry: 3 - pose.tilt,
      fill: "currentColor",
    }),
    stroke("M-12 -6 L-7 -8 M-2 -9 L3 -8", 1.45),
  );
  skater.append(
    stroke(
      pose.legs + " M0 -1 L12 5 M5 1 L-6 12 L-20 13 M5 1 L10 -11 L23 -13",
      2.5,
    ),
    stroke(pose.blades, 3.2),
    face,
    stroke("M8 10 L12 0 M9 8 Q3 15 -3 17", 5, red),
  );
  const spray = group(x - 39, -22);
  spray.append(
    stroke("M-4 0 L-12 -6 M-7 6 L-15 6 M-6 10 L-12 15", 1.8, "var(--ice)"),
  );
  ice.append(skater, spray);
  frame.append(ice);
  return frame;
}

export function drawDedication(target: string): SVGSVGElement | null {
  const box = layout(target);
  if (!box) return null;
  const art = svg("svg", {
    "aria-hidden": "true",
    class: "dedication-art",
    viewBox: `0 0 ${box.width} ${box.height}`,
    fill: "none",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  });
  art.append(...poses.map((_, i) => drawFrame(box, i)));
  return art;
}
