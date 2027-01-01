import type { SkyPainter } from "../yule/aurora.ts";
import { dice } from "../yule/illustrations.ts";

const COLOURS = ["#ffd76a", "#ff5d5d", "#6ad7ff", "#c58bff", "#7dffb0", "#ffffff", "#ff9ad5"];
const RISE_SEC = 0.55;
const GLOW_SEC = 2.1;

/**
 * Shells over the whole sky, one on each beat and an extra one on the first beat
 * of a bar. Everything follows from the song's time, so a dropped frame or a
 * second playing shows the same sky.
 */
export const paintFireworks: SkyPainter = (ctx, { seconds, bpm, still, width, center, top, half }) => {
  // One bright moment stands in for the show when motion is reduced.
  const t = still ? 2.4 : seconds;
  const beat = 60 / bpm;
  const last = Math.floor(t / beat);
  const first = Math.max(0, Math.floor((t - RISE_SEC - GLOW_SEC) / beat));
  for (let n = first; n <= last; n++) {
    for (let k = 0; k < (n % 4 ? 1 : 2); k++) {
      const rand = dice(n * 977 + k * 31 + 5);
      for (let i = 0; i < 3; i++) rand();
      const age = t - n * beat;
      // Keep clear of the glass: burst beside the set or above it.
      const side = rand() < 0.5 ? -1 : 1;
      const reach = side < 0 ? center : width - center;
      const over = rand() < 0.35;
      const x = over ? center + side * half * rand() : center + side * (half * 0.95 + rand() * Math.max(20, reach - half));
      const y = over ? top - 60 - rand() * 90 : top - 40 + (rand() - 0.5) * 170;
      const colour = COLOURS[Math.floor(rand() * COLOURS.length)];
      if (age < RISE_SEC) {
        const u = age / RISE_SEC;
        const height = y + (1 - u) ** 2 * 260;
        ctx.globalAlpha = 0.9 * u;
        ctx.fillStyle = "#ffe9b0";
        ctx.fillRect(x - 1, height, 2, 16 * (1 - u) + 4);
        continue;
      }
      const u = (age - RISE_SEC) / GLOW_SEC;
      if (u >= 1) continue;
      const size = 62 + rand() * 62;
      const spread = size * (1 - (1 - u) ** 3);
      const fade = 1 - u ** 2.2;
      if (u < 0.16) {
        const flash = ctx.createRadialGradient(x, y, 0, x, y, size * 0.9);
        flash.addColorStop(0, "#ffffffb0");
        flash.addColorStop(1, "#ffffff00");
        ctx.globalAlpha = 1 - u / 0.16;
        ctx.fillStyle = flash;
        ctx.fillRect(x - size, y - size, size * 2, size * 2);
      }
      const rays = 26 + Math.floor(rand() * 16);
      const willow = rand() < 0.3;
      const fall = (willow ? 78 : 30) * u * u;
      ctx.lineCap = "round";
      ctx.strokeStyle = ctx.fillStyle = colour;
      for (let i = 0; i < rays; i++) {
        const a = ((i + rand() * 0.5) / rays) * Math.PI * 2;
        const own = 0.72 + rand() * 0.28;
        const tail = willow ? 0.55 : 0.78;
        const dx = Math.cos(a) * spread * own;
        const dy = Math.sin(a) * spread * own;
        ctx.globalAlpha = fade * (u > 0.55 ? 0.45 + 0.55 * Math.abs(Math.sin(i * 7 + t * 21)) : 1);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(x + dx * tail, y + dy * tail + fall * tail * tail);
        ctx.lineTo(x + dx, y + dy + fall);
        ctx.stroke();
        ctx.fillRect(x + dx - 1.2, y + dy + fall - 1.2, 2.4, 2.4);
      }
    }
  }
};
