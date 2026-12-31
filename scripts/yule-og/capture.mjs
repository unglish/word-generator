#!/usr/bin/env node
/**
 * Capture the 1200×630 link-preview image of a greeting card from the card page itself,
 * with its button and footer links hidden, so the preview always shows the current artwork.
 *
 *   node scripts/yule-og/capture.mjs --serve
 *   node scripts/yule-og/capture.mjs --serve --card=nye
 */
import { spawn } from "node:child_process";
import { createWriteStream } from "node:fs";
import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "../..");
const outDir = path.join(root, "demo");
const tmpDir = path.join(root, "tmp/yule-og");
const POSTER_W = 1200;
const POSTER_H = 630;
const CARD = process.argv.includes("--card=nye") ? "nye" : "yule";
const BASE = process.env.YULE_OG_URL || `http://127.0.0.1:5173/${CARD}.html`;
const OUT_NAME = `${CARD}-og-card.png`;
// Controls that would read as clickable in a still preview, and the carol name, since
// the card can sing any carol.
const HIDE_CSS =
  "#spread-joy-btn, #channel:not(.knob), .panel-colophon > *, .transport-status { visibility: hidden !important; }" +
  // A still picture cannot count down.
  ".counting .show-name { display: block !important; } .countdown { display: none !important; }";

async function waitHttp(url, timeoutMs = 90_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url, { method: "GET" });
      if (res.ok || res.status === 404) return;
    } catch {
      // retry until Vite is ready
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

function startVite() {
  const child = spawn("npx", ["vite", "--host", "127.0.0.1", "--port", "5173", "--strictPort"], {
    cwd: root,
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env },
  });
  const log = createWriteStream(path.join(tmpDir, "vite.log"));
  child.stdout.pipe(log);
  child.stderr.pipe(log);
  return child;
}

function chromeArgs() {
  const args = [
    "--enable-webgl",
    "--ignore-gpu-blocklist",
    "--disable-extensions",
  ];
  if (process.platform === "linux" || process.env.YULE_OG_SWIFTSHADER === "1") {
    args.push("--use-gl=angle", "--use-angle=swiftshader");
  }
  return args;
}

function logPageProblems(page) {
  page.on("pageerror", (err) => console.error("[pageerror]", err));
  page.on("response", (res) => {
    if (res.status() >= 400) console.error("[http]", res.status(), res.url());
  });
}

async function capturePoster(browser) {
  const context = await browser.newContext({
    viewport: { width: POSTER_W, height: POSTER_H },
    deviceScaleFactor: 1,
    colorScheme: "dark",
    reducedMotion: "no-preference",
  });
  const page = await context.newPage();
  logPageProblems(page);
  await page.goto(BASE, { waitUntil: "networkidle", timeout: 120_000 });
  await page.addStyleTag({ content: HIDE_CSS });
  await page.evaluate(async () => {
    if (document.fonts?.ready) await document.fonts.ready;
  });
  // Let the moon, the head on the TV and the snow finish drawing.
  await page.waitForTimeout(4_000);

  const poster = path.join(tmpDir, OUT_NAME);
  await page.screenshot({ path: poster });

  await page.close();
  await context.close();
  return poster;
}

async function main() {
  await mkdir(tmpDir, { recursive: true });
  await mkdir(outDir, { recursive: true });

  const serve = process.argv.includes("--serve");
  let vite = null;
  if (serve) {
    vite = startVite();
    await waitHttp("http://127.0.0.1:5173/");
  } else {
    await waitHttp(BASE);
  }

  const browser = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: chromeArgs(),
  });

  try {
    const posterPath = await capturePoster(browser);

    if (vite) {
      vite.kill("SIGTERM");
      await new Promise((r) => setTimeout(r, 500));
      vite = null;
    }

    const outPath = path.join(outDir, OUT_NAME);
    await copyFile(posterPath, outPath);
    console.log("Wrote", outPath);
  } finally {
    if (vite) {
      vite.kill("SIGTERM");
      vite = null;
    }
    await Promise.race([
      browser.close().catch(() => {}),
      new Promise((r) => setTimeout(r, 3_000)),
    ]);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
