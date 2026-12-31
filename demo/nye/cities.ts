// Six famous New Year's Eves, drawn with the pen from the Christmas scenes. The
// carolling penguins have gone travelling, one party in each city.
import { dice, dot, group, loop, oval, path, star, wire, type City, type Easel, type Pen } from "../yule/illustrations.ts";
import { yearRungIn, type NEW_YEAR_SCENES } from "../yule/edition.ts";

const W = "#fff";
const K = "#080808";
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

const PARTY_HAT = (p: Pen) =>
  p("M-13-25L-6-58L11-28Q-2-22-13-25Z", 2.4, W, K) + p("M-11-35L4-38M-8-46L-1-47", 2, "none", K) + oval(-6, -60, 4, 4, K, 1.6, W);

/** The penguin from the snowbank, dressed for the city. Hats sit at its crown, near (0, -28). */
function penguin(e: Easel, hat: (p: Pen) => string, prop: (p: Pen) => string): string {
  return e.cartoon((p) =>
    p("M-18 11Q-22-16-4-25Q14-31 20-7Q28 23 3 26Q-9 27-18 11Z", 2.5, K, K) +
    p("M-10 8Q-3-5 9 5Q22 23 2 23Q-7 24-10 8Z", 1, W, K) +
    dot(8, -13, 3, W) +
    p("M16-15L29-21L20-8Z M-10 25L-14 30H-4M7 25L6 30H15", 2, K, K) +
    p("M-13 1L-28 15L-12 7", 3, K, K) +
    hat(p) + prop(p));
}

/** Places drawings along both sides of the ground, or fewer of them on a phone. */
function gather(e: Easel, left: readonly string[], right: readonly string[]): string {
  const m = e.mobile;
  const place = (art: string, x: number, y: number, scale: number, flip = false) =>
    `<g transform="translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})">${art}</g>`;
  if (m) {
    return place(left[0], 24, 458, 0.56) + place(right[0], 364, 458, 0.56, true);
  }
  // The singers have the middle, so the rest of the crowd joins the right-hand side.
  const crowd = [...right, ...left.slice(1)];
  return place(left[0], 42, 442, 0.96) +
    crowd.map((art, i) => place(art, 962 - i * 66, 450 + (i % 2) * 14, 0.94 - i * 0.09, true)).join("");
}

const HORN = (p: Pen) => p("M26-14L52-26L55-10Z", 2.2, W, K) + p("M60-28L68-34M63-19H73M60-10L69-5", 2, "none", K);
const GLASS = (p: Pen) => p("M22 2L30-14M26-26L27-15Q32-9 37-15L39-26Z", 2.2, W, K) + p("M16 6L28-4", 3, K, K) + p("M30-33V-37M36-35L38-40", 1.6, "none", K);
const SPARKLER = (p: Pen) => p("M14 4L36-22", 2.4, "none", K) + p("M36-34V-28M44-31L40-26M47-22H41M28-31L32-26M43-14L39-18", 2, "none", K);
const NOTHING = () => "";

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
        tower(838, 58, 148, 8) + tower(880, 82, 60, 4) +
        down(-6, 122, 46, "UNGLISH", 30) + sign(66, 206, 58, 40, "WOW", 24) +
        down(950, 86, 52, YEAR, 48);
    return pole + ball + skyline(e, 41) + street;
  },
  players: (e) => `<g class="ballrig">${peek(e)}</g>`,
  ground: (e) => gather(e,
    [penguin(e, PARTY_HAT, HORN), penguin(e, PARTY_HAT, SPARKLER), penguin(e, PARTY_HAT, NOTHING)],
    [penguin(e, PARTY_HAT, GLASS), penguin(e, PARTY_HAT, HORN)]),
};

const dubai: City = {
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
    const camel = e.cartoon((p) =>
      p("M-34 28L-30-2Q-26-20-14-6Q-8-34 6-10Q20-20 24 0Q34-4 34-26Q32-40 44-40Q58-38 58-30L46-27Q48-2 28 14L30 28M-22 28L-20 12M18 28L16 12", 3, W, K) +
      p("M-34 0L-42 12", 2.6, "none", K) + dot(46, -34, 2, K) +
      p("M36-40L40-60L50-42Z", 2.2, K, K) + oval(40, -62, 3, 3, K, 1.6, W));
    const palm = e.cartoon((p) =>
      p("M-4 30Q2-10-2-50L4-50Q8-10 6 30Z", 2.4, W, K) +
      p("M0-50Q-20-72-40-52M0-50Q-30-56-38-34M0-50Q22-72 42-52M0-50Q30-54 38-32M0-50Q2-74 14-84", 3.4, "none", K) +
      oval(-3, -46, 4, 4, K, 2, W) + oval(7, -45, 4, 4, K, 2, W));
    const shades = (p: Pen) => PARTY_HAT(p) + p("M0-17H18L15-9H5Z", 2, K, K);
    return gather(e, [group(e.mobile ? 34 : 24, 0, camel), penguin(e, shades, GLASS), palm], [palm, penguin(e, shades, SPARKLER)]);
  },
};

const sydney: City = {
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
  ground(e) {
    const opera = e.cartoon((p) =>
      p("M-78 24L-70 8H72L80 24Z", 2.6, W, K) +
      p("M-66 8Q-62-24-34-36Q-36-10-24 8ZM-40 8Q-32-42 4-56Q-4-18 10 8ZM-4 8Q8-34 38-44Q30-14 44 8ZM36 8Q46-14 64-20Q60-4 68 8Z", 2.8, W, K) +
      p("M-46-6Q-38-20-34-36M-16-10Q-8-34 4-56M18-8Q26-28 38-44", 1.5, "none", K));
    const corks = (p: Pen) =>
      p("M-26-24Q-2-36 26-24Q0-18-26-24ZM-14-27Q-10-44 0-43Q12-44 14-28", 2.4, W, K) +
      p("M-24-23V-14M24-23V-14M-14-21V-13", 1.4, "none", K) + dot(-24, -12, 2.4, K) + dot(24, -12, 2.4, K) + dot(-14, -11, 2.4, K);
    // The harbour, clear of the lyrics.
    const waves = e.mobile ? "" : loop(7, (i) => wire(`M${900 + i * 74} ${500 + (i % 3) * 9}q9-7 18 0t18 0`, 1.8, K));
    return gather(e, [penguin(e, corks, SPARKLER), penguin(e, corks, GLASS)], [e.mobile ? group(0, -6, opera, 0.8) : opera, "", penguin(e, corks, HORN)]) + waves;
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
    const bearskin = (p: Pen) => p("M-15-16Q-24-62 0-64Q22-62 16-18Q2-28-15-16Z", 2.6, K, K) + p("M-11-20Q0-6 14-19", 1.8, "none", W);
    const brolly = (p: Pen) => p("M30 24V-44M30 24Q30 32 23 28", 2.6, "none", K) + p("M0-42Q30-78 60-42Q52-48 45-42Q38-48 30-42Q22-48 15-42Q8-48 0-42Z", 2.6, W, K);
    const bus = e.cartoon((p) =>
      p("M-52 24V-46Q-52-54-44-54H44Q52-54 52-46V24Z", 3, W, K) +
      p("M-44-44H44V-28H-44ZM-44-12H26V4H-44Z", 2.2, K, K) + p("M34 22V-14H46V22", 2.2, "none", K) +
      p("M-22-44V-28M0-44V-28M22-44V-28M-22-12V4M2-12V4", 2.6, "none", W) +
      p("M-46-20H46", 1.8, "none", K) + oval(-28, 25, 9, 9, K, 3, W) + oval(26, 25, 9, 9, K, 3, W));
    return gather(e, [penguin(e, bearskin, NOTHING), penguin(e, bearskin, NOTHING), penguin(e, bearskin, NOTHING)],
      [e.mobile ? group(6, -4, bus, 0.8) : group(0, -10, bus, 1.1), "", penguin(e, PARTY_HAT, brolly)]);
  },
};

const rio: City = {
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
    // Copacabana's pavement of black and white waves.
    const m = e.mobile;
    const step = m ? 62 : 84;
    const from = -Math.ceil((e.width * e.bleed) / step) - 1;
    const count = Math.ceil((e.width * (1 + 2 * e.bleed)) / step) + 4;
    const y = m ? 466 : 474;
    const waves = loop(1, (row) => {
      const top = y + row * 19;
      const wave = (yy: number, back = false) => loop(count, () =>
        back ? `q${-step / 4} 15 ${-step / 2} 0t${-step / 2} 0` : `q${step / 4}-15 ${step / 2} 0t${step / 2} 0`) + (back ? "Z" : `v${yy}`);
      return path(`M${from * step} ${top}${wave(9)}${wave(0, true)}`, K);
    });
    const straw = (p: Pen) => p("M-28-22Q0-34 30-22Q0-15-28-22ZM-13-26Q-10-42 1-41Q12-42 14-27", 2.4, W, K) + p("M-12-29H13", 3, "none", K);
    const coconut = (p: Pen) => oval(32, 0, 12, 12, K, 2.6, W) + p("M22-6Q32-12 42-6M32-9L38-28L46-30", 2.2, "none", K) + p("M14 4L22 2", 3, K, K);
    const drum = (p: Pen) => p("M18-4H44V20H18Z", 2.6, W, K) + p("M18-4L31 20L44-4M12-2L26-14M40-12L52-22", 2.2, "none", K) + dot(26, -14, 3, K);
    const palm = e.cartoon((p) =>
      p("M-4 30Q-14-20 4-62L10-60Q-2-16 6 30Z", 2.4, W, K) +
      p("M6-62Q-16-84-36-62M6-62Q-24-66-32-42M6-62Q28-84 48-62M6-62Q36-64 44-40M6-62Q8-86 20-96", 3.4, "none", K));
    return waves + gather(e, [penguin(e, straw, drum), penguin(e, straw, coconut), palm], [palm, penguin(e, straw, drum), penguin(e, straw, GLASS)]);
  },
};

const edinburgh: City = {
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
  ground(e) {
    const tam = (p: Pen) => p("M-20-24Q-24-36 2-38Q24-36 19-24Q0-30-20-24Z", 2.4, W, K) + p("M-14-31L-10-26M0-36V-28M12-34L10-27", 1.6, "none", K) + oval(1, -40, 4, 4, K, 2, W);
    const torch = (p: Pen) => p("M20 14L34-22", 4, "none", K) + `<g class="flame">${p("M34-22Q22-36 33-52Q35-42 42-46Q50-32 34-22Z", 2.4, W, K)}</g>`;
    const pipes = (p: Pen) => p("M12-2Q20-16 38-8Q48 6 34 16Q18 20 12-2Z", 2.6, W, K) +
      p("M18-6L26-7M34-10L30-46M28-8L18-42M40-6L42-44", 2.8, "none", K) + p("M18 2L36 10M22 12L36-2", 1.6, "none", K) + p("M58-40Q64-46 66-38M54-24Q62-30 64-20", 1.8, "none", K);
    return gather(e, [penguin(e, tam, torch), penguin(e, tam, torch), penguin(e, tam, torch)],
      [penguin(e, tam, pipes), penguin(e, tam, torch), penguin(e, tam, torch)]);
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
