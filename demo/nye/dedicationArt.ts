// The name in neon tubes, underlined by the paper streamer of a tiny reveler's
// party blower. Three drawings take turns, like the rest of the ink.
import { dice } from "../yule/illustrations.ts";

const FACE = "Monoton";
const SIZE = 64;
const LEADING = 70;
const WIDEST = 452;

let pen: CanvasRenderingContext2D | null = null;
function measure(text: string): number {
  pen ??= document.createElement("canvas").getContext("2d");
  if (!pen) return text.length * SIZE * 0.8;
  pen.font = `${SIZE}px ${FACE}`;
  // The typeface has a thin space. The stylesheet widens it by the same amount.
  pen.wordSpacing = "14px";
  return pen.measureText(text).width;
}

/** Letters the typeface has. Any other name keeps the handwritten banner. */
const DRAWABLE = /^[A-Za-z0-9À-ÖØ-öø-ÿ '’&.,!-]+$/;

export function wrap(name: string, width: (text: string) => number): string[] {
  const rows: string[] = [];
  for (const word of name.trim().split(/ +/)) {
    const joined = rows.length ? `${rows[rows.length - 1]} ${word}` : word;
    if (rows.length && width(joined) <= WIDEST) rows[rows.length - 1] = joined;
    else rows.push(word);
  }
  return rows;
}

function el(tag: string, attrs: Record<string, string | number>, ...children: (Node | string)[]): SVGElement {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  node.append(...children);
  return node;
}

function drawFrame(rows: readonly string[], width: number, index: number): SVGElement {
  const rand = dice(91 + index * 407);
  const ink = (d: string, w: number, color: string, fill = "none", wobble = 1.5) => el("path", {
    d: d.replace(/-?\d+(?:\.\d+)?/g, (n) => (Number(n) + (rand() - 0.5) * wobble).toFixed(1)), stroke: color, "stroke-width": w, fill,
  });
  const frame = el("g", { transform: `translate(${width / 2} 0)` });

  const label = el("text", { class: "for", x: 0, y: 25, transform: `rotate(${-3 + (index - 1) * 0.6})` }, "For");
  const rays = [-1, 1].map((side) => el("g", { transform: `translate(${side * 34} 15) scale(${side} 1)` },
    ink("M0-6L13-12M2 0H17M0 6L13 11", 2, "var(--neon-red)")));
  frame.append(label, ...rays);
  rows.forEach((row, i) => frame.append(el("text", { class: "name", x: 0, y: 92 + i * LEADING }, row)));

  // The streamer unrolls to the full width, and its curl never stays the same.
  const y = 92 + (rows.length - 1) * LEADING + 34;
  const from = -width / 2 + 66;
  const to = width / 2 - 40;
  const third = (to - from) / 3;
  const curl = [9, 12, 7][index];
  const ribbon = `M${from} ${y + 6}C${from + third} ${y - 12} ${from + 2 * third} ${y + 22} ${to} ${y + 2}q${curl + 9}-7 ${curl + 7}-${curl + 6}q-3-9-11-6q-7 4-2 9`;
  const paper = ink(ribbon, 7, "var(--neon-red)", "none", 1);
  const stripes = paper.cloneNode() as SVGElement;
  for (const [key, value] of [["stroke", "var(--neon-gold)"], ["stroke-dasharray", "7 11"], ["stroke-linecap", "butt"]]) stripes.setAttribute(key, value);
  frame.append(paper, stripes);

  // Leaning back to blow, with a fizzing glass in the other hand.
  const lean = [0, -3, 3][index];
  const reveler = el("g", { transform: `translate(${from - 27} ${y + 3}) rotate(${lean} 0 44)` },
    ink("M-2 14Q-6 26-3 34L-12 46H-18M-3 34L7 45H13", 2.6, "var(--script)"),
    ink("M-4 20L10 14L17 6M-4 21L-17 16L-22 4", 2.4, "var(--script)"),
    ink("M-27-7L-25 2Q-22 6-19 2L-17-7Z", 1.8, "var(--script)", "var(--neon-gold)", 0.8),
    ink("M-13 0Q-13-14 0-14Q13-13 13 0Q12 13 0 13Q-13 13-13 0Z", 2.4, "var(--script)", "var(--paper)"),
    ink("M-12-9L-10-34L8-13Q-2-6-12-9Z", 2, "var(--script)", "var(--neon-red)", 1),
    el("circle", { cx: 1, cy: -3, r: 1.9, fill: "var(--script)" }), el("circle", { cx: 8, cy: -3, r: 1.7, fill: "var(--script)" }),
    ink("M11 4L26 4", 4.2, "var(--neon-gold)", "none", 0.6),
    ink("M-31-13L-34-18M-22-13V-19M-14-12L-10-17", 1.6, "var(--neon-gold)"));
  frame.append(reveler);
  for (let i = 0; i < 9; i += 1) {
    const x = from + 30 + rand() * (to - from);
    frame.append(ink(`M${x} ${y + 24 + rand() * 18}l${3 + rand() * 5} ${rand() * 6 - 3}`, 2.6, i % 2 ? "var(--neon-gold)" : "var(--neon-red)"));
  }
  return frame;
}

export function drawNeonDedication(name: string): SVGSVGElement | null {
  if (!DRAWABLE.test(name)) return null;
  const rows = wrap(name, measure);
  if (rows.length > 3) return null;
  const width = Math.max(330, ...rows.map(measure)) + 44;
  const height = 92 + (rows.length - 1) * LEADING + 88;
  const art = el("svg", { "aria-hidden": "true", class: "dedication-art neon", viewBox: `0 0 ${width.toFixed(0)} ${height}`, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }) as SVGSVGElement;
  art.append(...[0, 1, 2].map((i) => drawFrame(rows, width, i)));
  return art;
}

/** Resolves when the letters can be measured and drawn. */
export const neonReady = (): Promise<unknown> => document.fonts.load(`${SIZE}px ${FACE}`);
