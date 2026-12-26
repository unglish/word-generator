#!/usr/bin/env node
/**
 * Capture the deterministic 1200×630 Open Graph poster for the Yuletide hymnal demo.
 *
 *   node scripts/yule-og/capture.mjs --serve
 */
import { spawn } from "node:child_process";
import { createWriteStream } from "node:fs";
import { copyFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "../..");
const outDir = path.join(root, "demo");
const tmpDir = path.join(root, "tmp/yule-og");
const POSTER_W = 1200;
const POSTER_H = 630;
const BASE = process.env.YULE_OG_URL || "http://127.0.0.1:5173/yule-og-capture.html";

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
    "--autoplay-policy=no-user-gesture-required",
    "--enable-webgl",
    "--ignore-gpu-blocklist",
    "--disable-extensions",
  ];
  if (process.platform === "linux" || process.env.YULE_OG_SWIFTSHADER === "1") {
    args.push("--use-gl=angle", "--use-angle=swiftshader");
  }
  return args;
}

async function waitCaptureReady(page) {
  page.on("console", (msg) => console.log("[page]", msg.type(), msg.text()));
  page.on("pageerror", (err) => console.error("[pageerror]", err));
  page.on("response", (res) => {
    if (res.status() >= 400) console.error("[http]", res.status(), res.url());
  });

  await page.waitForFunction(
    () =>
      document.documentElement.dataset.ogReady === "1" ||
      Boolean(document.documentElement.dataset.ogError),
    null,
    { timeout: 120_000 },
  );
  const err = await page.evaluate(() => document.documentElement.dataset.ogError || "");
  if (err) throw new Error(`Capture page failed: ${err}`);

  await page
    .waitForFunction(() => Number(document.documentElement.dataset.ogMotion || "0") > 6, null, {
      timeout: 12_000,
    })
    .catch(() => console.warn("motion soft-timeout; capturing anyway"));
}

async function capturePoster(browser) {
  const context = await browser.newContext({
    viewport: { width: POSTER_W, height: POSTER_H },
    deviceScaleFactor: 1,
    colorScheme: "light",
    reducedMotion: "no-preference",
  });
  const page = await context.newPage();
  await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 120_000 });
  await waitCaptureReady(page);
  await page.evaluate(async () => {
    if (document.fonts?.ready) await document.fonts.ready;
  });

  await page.waitForTimeout(1_800);

  const stats = await page.evaluate(() => ({ ...document.documentElement.dataset }));
  console.log("poster stats", stats);

  const poster = path.join(tmpDir, "yule-og-poster.png");
  const client = await context.newCDPSession(page);
  const { data } = await client.send("Page.captureScreenshot", {
    format: "png",
    fromSurface: true,
  });
  await writeFile(poster, Buffer.from(data, "base64"));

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
    await waitHttp(BASE.replace(/yule-og-capture\.html.*/, ""));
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

    const outPath = path.join(outDir, "yule-og-poster.png");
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
