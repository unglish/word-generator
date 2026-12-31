// Six famous New Year's Eves, drawn with the pen from the Christmas scenes. Each
// has its own ground to stand on, and its own animals at the party.
import { dice, dot, group, loop, oval, path, star, wire, type City, type Easel } from "../yule/illustrations.ts";
import {
  barricade, bus, camel, capybara, coconut, corgi, corkHat, crown, gull, highlandCow, kangaroo, operaHouse,
  palm, partyHat, phoneBox, pigeon, piper, sailboat, scottie, straw, tam, taxi, torch, toucan,
} from "./locals.ts";
import { litShape, moonAge } from "./moonPhase.ts";
import { yearRungIn, type NEW_YEAR_SCENES } from "../yule/edition.ts";

const W = "#fff";
const K = "#080808";
/** The moon as it is lit now, seen from the northern or the southern half of the world. */
const tonight = (southern = false) => (r: number) => litShape(moonAge(new Date()), r, southern);

const YEAR = String(yearRungIn(new Date()));

/** A firework drawn in ink. While the song plays, nye.css makes it flash. */
function burst(x: number, y: number, r: number, seed: number, shift = 0): string {
  const rand = dice(seed);
  const n = 13 + Math.floor(rand() * 6);
  const rays = loop(n, (i) => {
    const a = (i / n) * Math.PI * 2 + rand() * 0.2 + shift * 0.05;
    const reach = r * (0.8 + rand() * 0.25);
    const at = (d: number) => `${(Math.cos(a) * d).toFixed(1)} ${(Math.sin(a) * d + d * d * 0.0016).toFixed(1)}`;
    return wire(`M${at(reach * 0.24)}L${at(reach * 0.5)}M${at(reach * 0.62)}L${at(reach * 0.88)}`, 1.5, W) +
      dot(Math.cos(a) * reach, Math.sin(a) * reach + reach * reach * 0.0016, 1.7, W);
  });
  return group(x, y, `<g class="burst b${seed % 3}">${rays}</g>`);
}

interface Block {
  readonly x: number;
  readonly width: number;
  readonly top: number;
}

/** A tower block with some of its windows lit. It runs down behind the ground. */
function building({ x, width, top }: Block, base: number, seed: number): string {
  const rand = dice(seed);
  const cols = Math.max(2, Math.floor(width / 9));
  const rows = Math.min(34, Math.floor((base - top) / 13));
  const windows = loop(rows * cols, (i) => {
    if (rand() < 0.5) return "";
    const wx = x + ((i % cols) + 0.5) * (width / cols);
    const wy = top + 9 + Math.floor(i / cols) * 13;
    return `M${(wx - 1.6).toFixed(1)} ${wy}h3.2`;
  });
  return wire(`M${x} ${base}V${top}H${x + width}V${base}`, 1.3, W, "#050505") + wire(windows, 2.4, "#ffffffb0");
}

/** Low roofs along the whole horizon, leaving room for the lettering beside the set. */
function skyline(e: Easel, seed: number, tall = 1): string {
  const rand = dice(seed);
  const base = e.height + 40;
  const ground = (e.mobile ? 455 : 446) + e.extension;
  let x = -e.width * e.bleed - 30;
  let art = "";
  while (x < e.width * (1 + e.bleed) + 20) {
    const width = 26 + rand() * 38;
    const beside = x > e.width || x + width < 0;
    const height = (18 + rand() * (beside ? 62 : 120)) * tall;
    art += building({ x, width, top: Math.round(ground - height) }, base, Math.floor(rand() * 1e6) + 1);
    x += width + rand() * 5;
  }
  return art;
}

/** What a ground covers: from edge to edge, down past the bottom of the card. */
function span(e: Easel) {
  const left = -Math.ceil(e.width * e.bleed) - 20;
  return { left, right: e.width - left, foot: 820 };
}

/** A repeatable row of marks along the whole ground. */
function along(e: Easel, step: number, draw: (x: number, i: number) => string): string {
  const { left, right } = span(e);
  const first = Math.floor(left / step);
  return loop(Math.ceil(right / step) - first, (i) => draw((first + i) * step, first + i));
}

/** Where the lyrics are, so that patterns can leave them a plain ground. */
const underLyrics = (e: Easel, x: number) => e.mobile || (x > 40 && x < 800);

interface Placed {
  readonly art: string;
  readonly x: number;
  readonly y: number;
  readonly scale?: number;
  readonly flip?: boolean;
}

/** The crowd beside the singers. A phone has room for the first on each side. */
function crowd(e: Easel, left: readonly Placed[], right: readonly Placed[]): string {
  const place = ({ art, x, y, scale = 1, flip }: Placed) =>
    `<g transform="translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})">${art}</g>`;
  if (!e.mobile) return [...left, ...right].map(place).join("");
  const near = (one: Placed | undefined, x: number) => (one ? place({ ...one, x, y: 456, scale: 0.52 * (one.scale ?? 1) }) : "");
  return near(left[0], 26) + near(right[0], 362);
}

/** The disc's face, small and high enough to look over the singers' heads. */
const peek = (e: Easel, hat = "") =>
  (e.mobile ? group(191 * 0.3, 22, e.face(0) + hat, 0.7) : group(487 * 0.22, 9, e.face(0) + hat, 0.78));

// The crystal ball takes the moon's place behind the singers, on its pole.
const timesSquare: City = {
  sky(e) {
    const { x, y, r } = e.disc;
    const at = (lat: number, lon: number) => [Math.sin(lon) * Math.cos(lat) * r, Math.sin(lat) * r] as const;
    const rows = e.mobile ? 13 : 18;
    const cols = e.mobile ? 14 : 20;
    const twinkle = dice(77 + Math.round(e.shift * 10));
    const facets = loop(rows * (cols + 1), (n) => {
      const i = Math.floor(n / (cols + 1));
      const j = n % (cols + 1);
      const lat = (k: number) => ((k / rows) - 0.5) * Math.PI;
      const lon = (k: number, row: number) => Math.max(-1, Math.min(1, ((k + (row % 2) / 2) / cols) * 2 - 1)) * Math.PI / 2;
      const [ax, ay] = at(lat(i), lon(j, i));
      const [bx, by] = at(lat(i), lon(j + 1, i));
      const [cx, cy] = at(lat(i + 1), lon(i % 2 ? j + 1 : j, i + 1));
      const d = `M${ax.toFixed(1)} ${ay.toFixed(1)}L${bx.toFixed(1)} ${by.toFixed(1)}L${cx.toFixed(1)} ${cy.toFixed(1)}Z`;
      const lit = twinkle();
      return path(d, lit > 0.93 ? "#ffffffd0" : lit > 0.7 ? "#ffffff30" : "#0a0a0a", "#ffffff80", 0.8);
    });
    const rays = loop(56, (i) => {
      const a = (i / 56) * Math.PI * 2;
      const from = r * 1.04;
      const to = r * (1.09 + (i % 2) * 0.06);
      return wire(`M${Math.cos(a) * from} ${Math.sin(a) * from}L${Math.cos(a) * to} ${Math.sin(a) * to}`, 1, "#ffffff90");
    });
    const ball = `<g class="ballrig">${group(x, y,
      `<circle class="umbra" r="${r}" fill="#030303" stroke="#fff" stroke-width="2"/>` + facets + rays)}</g>`;
    const pole = wire(`M${x - 4} ${y}V-320M${x + 4} ${y}V-320`, 1.4, W);
    const base = e.height + 40;
    const m = e.mobile;
    const tower = (tx: number, width: number, top: number, seed: number) => building({ x: tx, width, top }, base, seed);
    const sign = (sx: number, sy: number, width: number, height: number, text: string, size: number) =>
      wire(`M${sx} ${sy}h${width}v${height}h${-width}z`, 2, W, K) +
      `<text x="${sx + width / 2}" y="${sy + height / 2}" fill="#fff" text-anchor="middle" dominant-baseline="central" font-family="Loose End Text, serif" font-size="${size}">${text}</text>`;
    const down = (sx: number, sy: number, width: number, text: string, size: number) =>
      wire(`M${sx} ${sy}h${width}v${text.length * size * 0.95 + 10}h${-width}z`, 2, W, K) +
      [...text].map((c, i) =>
        `<text x="${sx + width / 2}" y="${sy + 5 + size * 0.95 * (i + 0.5)}" fill="#fff" text-anchor="middle" dominant-baseline="central" font-family="Loose End Text, serif" font-size="${size}">${c}</text>`).join("");
    const street = m
      ? tower(-14, 48, 66, 3) + tower(356, 60, 44, 8) + down(4, 84, 24, "UNGLISH", 15) + down(362, 64, 24, YEAR, 24)
      : tower(-96, 74, 214, 5) + tower(-30, 96, 96, 3) + tower(58, 74, 178, 9) +
        tower(764, 58, 148, 8) + tower(806, 82, 60, 4) +
        down(-6, 122, 46, "UNGLISH", 30) + sign(66, 206, 58, 40, "WOW", 24) +
        down(874, 86, 52, YEAR, 48);
    return pole + ball + skyline(e, 41) + street;
  },
  players: (e) => `<g class="ballrig">${peek(e)}</g>`,
  night: true,
  ground(e) {
    // Broadway, closed to traffic: a curb, wet asphalt and a crossing.
    const { left, right, foot } = span(e);
    const curb = 458;
    const asphalt = path(`M${left} ${curb}H${right}V${foot}H${left}Z`, "#0b0b0b") +
      wire(`M${left} ${curb}H${right}M${left} ${curb + 7}H${right}`, 1.8, W) +
      along(e, 46, (x) => wire(`M${x} ${curb}l-4 7`, 1.2, W));
    const crossing = e.mobile ? "" : loop(9, (i) => {
      const x = 800 + i * 44;
      return path(`M${x} 494h24l22 54h-32z`, "#f4f4f4");
    });
    const glints = along(e, 37, (x, i) => (underLyrics(e, x) ? "" : wire(`M${x} ${480 + ((i * 29) % 90)}h${8 + (i % 3) * 7}`, 1.2, "#ffffff55")));
    return asphalt + glints + crossing + crowd(e,
      [{ art: pigeon(e, partyHat), x: 34, y: 446, scale: 0.86 }, { art: pigeon(e), x: 100, y: 456, scale: 0.6 }],
      [{ art: taxi(e), x: 890, y: 452, scale: 1.12, flip: true }, { art: barricade(e), x: 756, y: 446, scale: 0.86 },
        { art: pigeon(e, partyHat), x: 760, y: 420, scale: 0.62, flip: true }, { art: pigeon(e, partyHat), x: 990, y: 474, scale: 0.8, flip: true }]);
  },
};

const dubai: City = {
  moonlight: tonight(),
  sky(e) {
    const m = e.mobile;
    const base = e.height + 40;
    // The Burj Khalifa: a needle that steps in as it climbs, with fire from every step.
    const burj = (x: number, top: number, foot: number, scale: number) => {
      const steps = 11;
      const outline = (side: number) => loop(steps, (i) => {
        const t = i / steps;
        const half = (4 + 30 * t ** 1.25) * scale;
        const y0 = top + (foot - top) * (0.16 + 0.84 * t);
        const y1 = top + (foot - top) * (0.16 + 0.84 * (i + 1) / steps);
        return `L${x + side * half} ${y0}L${x + side * half} ${y1}`;
      });
      const right = outline(1);
      const left = outline(-1).slice(1).split("L").reverse().join("L");
      const jets = loop(8, (i) => {
        const t = 0.12 + i * 0.1;
        const y = top + (foot - top) * (0.16 + 0.84 * t);
        const half = (4 + 30 * t ** 1.25) * scale;
        const reach = (52 - i * 3) * scale;
        return [-1, 1].map((side) =>
          `<g class="burst b${i % 3}">` + loop(4, (j) => {
            const lift = 4 + j * 9;
            return wire(`M${x + side * (half + 3)} ${y}Q${x + side * (half + reach * 0.6)} ${y - lift * scale} ${x + side * (half + reach)} ${y - (lift - 12) * scale + e.shift}`, 1.2, W);
          }) + "</g>").join("");
      });
      return jets + wire(`M${x} ${top}${right}L${left}Z`, 1.6, W, "#050505") +
        wire(loop(26, (i) => {
          const t = i / 26;
          const half = (2 + 28 * t ** 1.25) * scale;
          return `M${x - half} ${top + (foot - top) * (0.2 + 0.8 * t)}h${half * 2}`;
        }) + `M${x} ${top - 30 * scale}V${foot}`, 0.8, "#ffffff9a");
    };
    const sail = (x: number, y: number, s: number) => group(x, y,
      wire("M-34 170V-6Q-32-70-30-96Q44-40 40 170Z", 1.8, W, "#050505") +
      wire(loop(13, (i) => `M-32 ${-52 + i * 17}Q0 ${-60 + i * 17} ${10 + i * 2.6} ${-46 + i * 17}`), 0.9, "#ffffffb0") +
      wire("M-30-96V-124M-34-6L-46 170M-42-34h30", 1.6, W), s);
    const sky = m
      ? burst(66, 34, 40, 11, e.shift) + burj(326, -34, 210, 0.86)
      : burst(-70, 90, 62, 11, e.shift) + burst(196, 70, 54, 13, e.shift) + burst(812, 66, 60, 15, e.shift);
    const landmarks = m ? "" : burj(70, -18, base, 1.18) + sail(918, 352 + e.extension, 0.72);
    return e.moon + skyline(e, 97, 0.75) + sky + landmarks;
  },
  players: (e) => peek(e),
  ground(e) {
    // Dunes, combed by the wind.
    const { left, right, foot } = span(e);
    const m = e.mobile;
    const far = m ? "Q60 430 130 456T270 460T410 440" : "Q70 408 190 452T470 470T720 448T890 410T1010 440";
    const start = m ? 446 : 424;
    const end = m ? 440 : 440;
    const sand = path(`M${left} ${start}L0 ${start}${far}L${right} ${end}V${foot}H${left}Z`, W, K, 1.5);
    const ripples = along(e, 58, (x, i) => (underLyrics(e, x) ? "" : loop(4, (k) =>
      wire(`M${x + (k % 2) * 26} ${486 + k * 20 + (i % 3) * 4}q14-8 28 0t28 0`, 1.6, K))));
    const crest = m ? "" : wire("M890 410Q850 446 770 474M1010 440Q940 452 900 486", 1.6, K);
    return sand + crest + ripples + crowd(e,
      [{ art: camel(e, partyHat), x: 48, y: 424, scale: 0.96 }],
      [{ art: palm(e), x: 1016, y: 424, scale: 1.12 }, { art: camel(e, partyHat), x: 858, y: 402, scale: 0.9, flip: true },
        { art: camel(e), x: 770, y: 436, scale: 0.58, flip: true }]);
  },
};

const sydney: City = {
  moonlight: tonight(true),
  sky(e) {
    const m = e.mobile;
    const { x } = e.disc;
    const half = m ? 214 : 470;
    const crown = m ? 14 : 4;
    const drop = m ? 210 : 330 + e.extension * 0.4;
    const depth = m ? 17 : 30;
    const outer = (t: number) => crown + drop * t * t;
    const inner = (t: number) => crown + depth + (drop + depth * 0.6) * t * t;
    const n = 28;
    const line = (f: (t: number) => number) => loop(n + 1, (i) => {
      const t = (i / n) * 2 - 1;
      return (i ? "L" : "M") + (x + t * half).toFixed(1) + " " + (f(t) + e.shift * 0.4).toFixed(1);
    });
    const truss = loop(n, (i) => {
      const t = (i / n) * 2 - 1;
      const u = ((i + 1) / n) * 2 - 1;
      return `M${x + t * half} ${outer(t)}V${inner(t)}L${x + u * half} ${outer(u)}`;
    });
    const deckY = m ? 176 : 296 + e.extension * 0.4;
    // Stop the road at the far pylon, short of the name beside the set.
    const far = m ? e.width * (1 + e.bleed) : 940;
    const hangers = loop(n - 1, (i) => {
      const t = ((i + 1) / n) * 2 - 1;
      const top = inner(t);
      return top < deckY ? `M${x + t * half} ${top}V${deckY}` : "";
    });
    const bridge = wire(line(outer) + line(inner), m ? 2 : 3, W) + wire(truss, m ? 1 : 1.5, W) + wire(hangers, 0.8, "#ffffff80") +
      wire(`M${-e.width * e.bleed} ${deckY}H${far}M${-e.width * e.bleed} ${deckY + 8}H${far}`, 1.6, W, K);
    const pylon = (px: number) => wire(
      `M${px - 24} ${e.height}V${deckY - 44}h6v-10h36v10h6V${e.height}M${px - 24} ${deckY - 30}h48M${px - 6} ${deckY - 20}v34M${px + 6} ${deckY - 20}v34`, 1.6, W, "#050505");
    const spray = (m ? [-0.72, -0.4, 0.4, 0.72] : [-0.86, -0.62, -0.38, 0.38, 0.62, 0.86]).map((t, i) => {
      const px = x + t * half;
      const py = outer(t);
      return burst(px + t * 34, py - (m ? 30 : 52) - (i % 2) * 20, m ? 24 : 46, 20 + i, e.shift) + wire(`M${px} ${py}L${px + t * 26} ${py - (m ? 14 : 24)}`, 1.4, W);
    }).join("");
    return e.moon + skyline(e, 63, 0.7) + spray + bridge + (m ? "" : pylon(66) + pylon(912));
  },
  players: (e) => group(0, e.mobile ? 14 : 12, peek(e)),
  night: true,
  ground(e) {
    // A jetty on the harbour, with the lights of the bridge on the water.
    const { left, right, foot } = span(e);
    const m = e.mobile;
    const water = path(`M${left} 436H${right}V${foot}H${left}Z`, "#050505") + wire(`M${left} 436H${right}`, 1.4, W) +
      along(e, 52, (x, i) => loop(m ? 3 : 7, (k) => {
        const wx = x + ((i * 17 + k * 31) % 40);
        const wy = 446 + k * 17;
        return !m && underLyrics(e, wx) && wy > 484 || m && wy > 484 ? "" : wire(`M${wx} ${wy}q7-6 14 0t14 0`, 1.5, "#ffffffb0");
      }));
    const [from, to] = m ? [12, 378] : [128, 806];
    const deck = path(`M${from} 456H${to}L${to + 14} 484H${from - 14}Z`, W, K, 1.6) +
      loop(Math.round((to - from) / 24), (i) => {
        const x = from + 12 + i * 24;
        const lean = ((x - (from + to) / 2) / (to - from)) * 28;
        return wire(`M${x} 456L${x + lean} 484`, 1.3, K);
      }) + wire(`M${from - 14} 484H${to + 14}V491H${from - 14}Z`, 1.4, W, K) +
      [from + 4, to - 4].map((x) => wire(`M${x - 5} 440h10v52h-10z`, 1.6, K, W)).join("");
    return water + (m ? "" : group(1010, 436, operaHouse(e), 1.15) + group(876, 424, sailboat(e), 0.62) + group(58, 432, sailboat(e), 0.8)) + deck + crowd(e,
      [{ art: gull(e), x: 144, y: 420, scale: 0.6 }],
      [{ art: kangaroo(e, corkHat), x: 772, y: 428, scale: 1.02, flip: true }]);
  },
};

const london: City = {
  sky(e) {
    const m = e.mobile;
    const { x, y, r } = e.disc;
    const wheel = `<g class="wheel" style="transform-origin:${x}px ${y}px">` + group(x, y,
      loop(48, (i) => {
        const a = (i / 48) * Math.PI * 2;
        return wire(`M0 0L${Math.cos(a) * r} ${Math.sin(a) * r}`, 0.7, "#ffffff70");
      }) +
      `<circle r="${r}" fill="none" stroke="#fff" stroke-width="2.4"/><circle r="${r * 0.94}" fill="none" stroke="#fff" stroke-width="1.2"/>` +
      wire(loop(64, (i) => {
        const a = (i / 64) * Math.PI * 2;
        const b = ((i + 1) / 64) * Math.PI * 2;
        return `M${Math.cos(a) * r} ${Math.sin(a) * r}L${Math.cos(b) * r * 0.94} ${Math.sin(b) * r * 0.94}`;
      }), 0.9, "#ffffffa0") +
      loop(32, (i) => {
        const deg = (i / 32) * 360;
        return `<g transform="rotate(${deg}) translate(${r + (m ? 7 : 11)} 0)">${oval(0, 0, m ? 4 : 7, m ? 6 : 10, W, 1.6, K)}</g>`;
      })) + "</g>";
    const spray = loop(m ? 9 : 15, (i) => {
      const count = m ? 9 : 15;
      const a = Math.PI * (1.08 + (0.84 * i) / (count - 1));
      const from = r + (m ? 16 : 24);
      const to = from + (m ? 22 : 40) + (i % 2) * (m ? 10 : 20);
      const end = `${x + Math.cos(a) * to} ${y + Math.sin(a) * to}`;
      return `<g class="burst b${i % 3}">` + wire(`M${x + Math.cos(a) * from} ${y + Math.sin(a) * from}L${end}`, 1.4, W) +
        star(x + Math.cos(a) * (to + 6), y + Math.sin(a) * (to + 6), m ? 5 : 9, W) + "</g>";
    });
    // Big Ben, one minute into the new year, with a face on its face.
    const tower = e.cartoon((p) =>
      p("M-42 520V96H42V520", 2.6, K) +
      p("M-28 128V520M-14 128V520M0 128V520M14 128V520M28 128V520M-42 128H42M-42 210H42M-42 292H42", 1.2) +
      p("M-50 96V4H50V96Z", 3, K) +
      p("M-50 4L-34-22H34L50 4Z", 2.6, K) +
      p("M-26-22V-44H26V-22M-16-22V-40M-5-22V-40M5-22V-40M16-22V-40", 2, K) +
      p("M-32-44L0-118L32-44Z", 2.6, K) + p("M0-118V-142M-5-134H5M-18-60H18M-11-78H11", 2) +
      p("M-50 4V-10M50 4V-10", 3) +
      oval(0, 50, 41, 41, W, 3, W) +
      loop(12, (i) => group(0, 50, wire("M0-38V-32", 2.2, K), 1, i * 30)) +
      wire("M0 50L2 15M0 50L1 26", 3.4, K) +
      `<g class="blink">${oval(-14, 42, 7, 10, K, 2, W)}${oval(14, 42, 7, 10, K, 2, W)}<g class="pupils">${dot(-11, 45, 3.6, K)}${dot(17, 45, 3.6, K)}</g></g>` +
      `<g class="singing">${oval(0, 71, 6, 6, K, 2.6, K)}</g>`);
    return wheel + spray + skyline(e, 29, 0.7) + (m ? group(66, 62, tower, 0.66) : group(66, 116, tower, 1));
  },
  players: () => "",
  ground(e) {
    // Flagstones on the Embankment.
    const { left, right, foot } = span(e);
    const m = e.mobile;
    const paving = path(`M${left} 452H${right}V${foot}H${left}Z`, W, K, 1.5) + wire(`M${left} 462H${right}`, 2.6, K) +
      along(e, 62, (x) => {
        const cx = e.width / 2;
        const at = (y: number, px = x) => cx + (px - cx) * (1 + (y - 462) * 0.006);
        const joint = (y0: number, y1: number, px: number, ink = K) => wire(`M${at(y0, px)} ${y0}L${at(y1, px)} ${y1}`, 1.4, ink);
        const row = (y: number, ink = K) => wire(`M${at(y)} ${y}H${at(y, x + 62)}`, 1.4, ink);
        // Faint enough to read the lyrics over.
        const faint = "#00000026";
        return joint(462, 482, x) + row(482) + (m ? "" : joint(482, 508, x + 31, faint) + row(508, faint) + joint(508, 542, x, faint) + row(542, faint));
      });
    return paving + crowd(e,
      [{ art: corgi(e, crown), x: 126, y: 440, scale: 0.82 }],
      [{ art: phoneBox(e), x: 756, y: 428, scale: 1.1 }, { art: bus(e), x: 912, y: 432, scale: 1.24, flip: true },
        { art: corgi(e, partyHat), x: 818, y: 458, scale: 0.74, flip: true }, { art: corgi(e, crown), x: 1006, y: 474, scale: 0.8, flip: true }]);
  },
};

const rio: City = {
  moonlight: tonight(true),
  sky(e) {
    const m = e.mobile;
    const peaks = m
      ? [[0.04, 0.07, 120], [0.97, 0.06, 150]] as const
      : [[0.055, 0.045, 205], [0.9, 0.045, 190], [1, 0.05, 120], [-0.12, 0.06, 80], [1.24, 0.12, 60], [-0.4, 0.1, 100], [1.5, 0.08, 80]] as const;
    const cable = m ? "" : wire(`M60 ${262 + e.extension}Q160 ${330 + e.extension} 300 ${380 + e.extension}`, 1.2, W) +
      group(106, 292 + e.extension, wire("M-9 6H9V18H-9ZM0 6V0", 1.6, W, K));
    const fires = m
      ? burst(48, 40, 34, 31, e.shift) + burst(346, 30, 38, 32, e.shift)
      : burst(120, 60, 66, 31, e.shift) + burst(238, 140, 34, 33, e.shift) + burst(792, 52, 64, 32, e.shift) + burst(904, 142, 46, 34, e.shift);
    return e.moon + e.mountains(peaks) + cable + fires;
  },
  players(e) {
    // Christ the Redeemer, arms open on his mountain, or on the moon where there is no room for one.
    const statue = e.cartoon((p) =>
      p("M-13 104L-11 30L-16 24L-104 21V2L-18-4L-9-10H9L18-4L104 2V21L16 24L11 30L13 104Z", 2.8, K, W) +
      p("M-104 2L-119 5Q-126 11-118 17L-104 20ZM104 2L119 5Q126 11 118 17L104 20Z", 2.2, K, W) +
      p("M-84 21L-78 40L-60 23M84 21L78 40L60 23M-40 23L-30 44L-15 25M40 23L30 44L15 25", 2.2, K, W) +
      p("M-5 34L-6 98M4 30L6 98M-9 0L0 24L9 0", 1.8) +
      p("M-11-10Q-15-42 0-43Q15-42 11-10Q0-2-11-10Z", 2.6, K, W) +
      `<g class="blink">${dot(-5, -26, 2.4, W)}${dot(5, -26, 2.4, W)}</g>` + p("M-5-17Q0-12 5-17", 1.8));
    return e.mobile ? group(e.disc.x, 12, statue, 0.42) : peek(e) + group(900, 192 + e.extension, statue, 0.52);
  },
  ground(e) {
    // Copacabana: the wave mosaic of the promenade, then the beach.
    const { left, right, foot } = span(e);
    const m = e.mobile;
    const step = m ? 64 : 88;
    const sand = path(`M${left} 446H${right}V${foot}H${left}Z`, W, K, 1.5);
    const wave = (y: number, thick: number) => {
      const count = Math.ceil((right - left) / step) + 1;
      const forth = loop(count, () => `q${step / 4}-13 ${step / 2} 0t${step / 2} 0`);
      const back = loop(count, () => `q${-step / 4} 13 ${-step / 2} 0t${-step / 2} 0`);
      return path(`M${left} ${y}${forth}v${thick}${back}Z`, K);
    };
    const mosaic = wave(456, 8) + wave(474, 8);
    const grains = along(e, 23, (x, i) => (underLyrics(e, x) ? "" : dot(x, 500 + ((i * 37) % 62), 1.3, K)));
    return sand + mosaic + grains + crowd(e,
      [{ art: toucan(e, partyHat), x: 44, y: 430, scale: 0.98 }],
      [{ art: capybara(e, straw), x: 890, y: 442, scale: 1.05, flip: true }, { art: palm(e), x: 1010, y: 440, scale: 1.1 },
        { art: capybara(e), x: 782, y: 446, scale: 0.66, flip: true }, { art: coconut(e), x: 940, y: 462, scale: 0.9 }]);
  },
};

const edinburgh: City = {
  moonlight: tonight(),
  sky(e) {
    const m = e.mobile;
    const castle = e.cartoon((p) =>
      p("M-150 190Q-138 96-112 74L-96 60H104Q132 84 142 120L170 190Z", 2.6, K) +
      p("M-112 92L-124 130M-70 84L-86 140M-20 78L-30 128M34 82L30 134M84 80L100 138M-50 120L-56 166M58 112L70 160", 1.4) +
      p("M-92 62V22H-86V14H-78V22H-70V14H-62V22H-54V14H-46V62", 2.4, K) +
      p("M-46 62V-8H-38V-18H-28V-8H-18V-18H-8V-8H0V62", 2.6, K) +
      p("M0 62V26H56V62M56 62V8H62V0H70V8H78V0H86V8H94V62", 2.4, K) +
      p("M0 26L28 4L56 26Z", 2.4, K) + p("M-23-18V-52L4-44L-23-36", 2.2, W) +
      p("M-23 10V22M-70 34V44M75 24V36M16 38V48M40 38V48M-14 34V44M-34 34V44", 3.2));
    // The spires of the Royal Mile, below the castle.
    const spire = (x: number, y: number, s: number) => group(x, y,
      wire("M-16 200V40H16V200M-20 40L0-60L20 40ZM-16 40V22M16 40V22M0-60V-76M-8 60V78M8 60V78", 1.6, W, "#050505"), s);
    const fires = m
      ? burst(42, 44, 34, 51, e.shift) + burst(350, 40, 36, 52, e.shift)
      : burst(-60, 110, 48, 53, e.shift) + burst(90, 84, 68, 51, e.shift) + burst(884, 66, 66, 52, e.shift) + burst(206, 40, 36, 54, e.shift);
    return e.moon + skyline(e, 71, 0.55) + fires + (m
      ? ""
      : group(58, 318 + e.extension, castle, 0.72) + spire(912, 300 + e.extension, 1) + spire(972, 336 + e.extension, 0.8) + spire(1040, 380 + e.extension, 0.6));
  },
  players(e) {
    const tammy = e.cartoon((p) =>
      p("M-84-4Q-108-40-36-54Q44-66 84-30Q96-8 58-2Q-14-22-84-4Z", 3, K) +
      p("M-62-1Q-6-18 54 0L52 12Q-6-6-58 11Z", 2.4, W) +
      p("M-70-22Q-6-46 80-20M-44-50L-30-14M6-58L8-18M50-48L44-10", 1.6) + oval(-4, -62, 12, 10, W, 2.4, W));
    const m = e.mobile;
    return peek(e, group(m ? 190 : 487, m ? 62 : 50, tammy, m ? 0.62 : 0.78, -4));
  },
  night: true,
  ground(e) {
    // The cobbles of the Royal Mile, lit by torches.
    const { left, right, foot } = span(e);
    const m = e.mobile;
    const street = path(`M${left} 450H${right}V${foot}H${left}Z`, "#080808") + wire(`M${left} 450H${right}`, 1.8, W) +
      loop(6, (row) => {
        const y = 456 + row * 17 + row * row;
        const width = 26 + row * 4;
        return along(e, width, (x, i) => {
          const cx = x + (row % 2) * (width / 2);
          const clear = m ? row > 1 : row > 1 && cx > 40 && cx < 700;
          return clear ? "" : `<rect x="${cx + 1.5}" y="${y + ((i * 7) % 3) - 1}" width="${width - 3.5}" height="${12 + row}" rx="6" fill="#101010" stroke="#ffffffa8" stroke-width="1.2"/>`;
        });
      });
    return street + crowd(e,
      [{ art: scottie(e, tam), x: 48, y: 438, scale: 0.9 }, { art: torch(e), x: 116, y: 436, scale: 0.9 }],
      [{ art: highlandCow(e, partyHat), x: 896, y: 440, scale: 1.12, flip: true }, { art: piper(e), x: 768, y: 440, scale: 0.98 },
        { art: scottie(e, tam), x: 990, y: 478, scale: 0.84, flip: true }, { art: torch(e), x: 826, y: 432, scale: 0.84 }, { art: torch(e), x: 966, y: 430, scale: 0.84 }]);
  },
};

export const CITIES: Readonly<Record<(typeof NEW_YEAR_SCENES)[number], City>> = {
  "Times Square": timesSquare,
  Dubai: dubai,
  Sydney: sydney,
  London: london,
  Rio: rio,
  Edinburgh: edinburgh,
};

/**
 * Small drawings for the scene menu, on a 50 by 48 page. The menu nudges every
 * number to make the ink wobble, so draw round shapes with curves, not arcs.
 */
export const CITY_ICONS: Readonly<Record<(typeof NEW_YEAR_SCENES)[number], string>> = {
  "Times Square": "<path d=\"M25 2V12M9 29C9 8 41 8 41 29C41 50 9 50 9 29M12 20L38 38M38 20L12 38M10 29H40M25 13V45\"/>",
  Dubai: "<path d=\"M25 1V12L21 20V28L17 32V45H33V32L29 28V20L25 12M25 20V45M14 14L7 9M13 22L4 21M36 14L43 9M37 22L46 21\"/>",
  Sydney: "<path d=\"M2 38Q25-14 48 38M7 38Q25 0 43 38M1 38H49M14 20V38M25 14V38M36 20V38M4 44Q10 40 16 44T28 44T40 44\"/>",
  London: "<path d=\"M18 45V22H32V45M16 22V8H34V22ZM18 8L25 1L32 8M20 15C20 8 30 8 30 15C30 22 20 22 20 15M25 15V11M25 28V45\"/>",
  Rio: "<path d=\"M22 34V18L3 17V12L21 11Q20 3 25 3Q30 3 29 11L47 12V17L28 18V34M8 46Q14 33 22 34H28Q36 34 42 46\"/>",
  Edinburgh: "<path d=\"M3 45L9 28H41L47 45ZM10 28V16H14V19H18V16H22V28M22 28V9H26V12H30V9H34V28M34 28V18H40V28M28 9V2L36 5L28 7\"/>",
};
