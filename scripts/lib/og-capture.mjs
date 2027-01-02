import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "playwright";
import { createServer } from "vite";

export const demo = resolve(import.meta.dirname, "../../demo");

/** The size that link previews use. */
export const CARD = { width: 1200, height: 630 };

/** A folder for half-made files, which Git ignores. */
export function scratchFolder(name) {
  const folder = resolve(demo, "../tmp", name);
  mkdirSync(folder, { recursive: true });
  return folder;
}

/** Serves the demo and hands `capture` a browser that can draw WebGL without a graphics card, and the demo's address. */
export async function withDemo(capture) {
  const server = await createServer({ server: { host: "127.0.0.1" } });
  await server.listen();
  const browser = await chromium.launch({
    channel: "chrome",
    args: [
      "--autoplay-policy=no-user-gesture-required",
      "--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist",
    ],
  });
  try {
    await capture(browser, server.resolvedUrls.local[0]);
  } finally {
    // Closing can hang after WebGL was captured.
    await Promise.race([browser.close(), new Promise(done => setTimeout(done, 3_000))]);
    await server.close();
  }
}

/** Opens a page and waits for its fonts. Reports what goes wrong in it. */
export async function openPage(browser, url, options) {
  const page = await browser.newPage(options);
  page.on("pageerror", error => console.error("[pageerror]", error));
  page.on("response", response => {
    if (response.status() >= 400) console.error("[http]", response.status(), response.url());
  });
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 120_000 });
  await page.evaluate(() => document.fonts.ready);
  return page;
}
