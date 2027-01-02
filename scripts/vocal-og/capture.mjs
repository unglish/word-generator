#!/usr/bin/env node
/**
 * Makes the voice page's link previews from demo/vocal-og-capture.html: the poster demo/vocal-og-poster.png and the
 * looping video demo/vocal-og-loop.mp4. Needs ffmpeg for the video.
 *
 *   node scripts/vocal-og/capture.mjs [--poster-only]
 */
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CARD, demo, openPage, scratchFolder, withDemo } from "../lib/og-capture.mjs";

const SQUARE = { width: 1080, height: 1080 };
const RECORD_MS = 14_000;
const scratch = scratchFolder("vocal-og");

/** Opens the capture page and waits until its head is moving. The page says so itself, or what went wrong. */
async function openHead(browser, url, options) {
  const page = await openPage(browser, url, { ...options, colorScheme: "light" });
  await page.waitForFunction(() => {
    const { ogError, ogReady } = document.documentElement.dataset;
    if (ogError) throw new Error(ogError);
    return ogReady;
  }, null, { timeout: 120_000 });
  await page.waitForFunction(() => Number(document.documentElement.dataset.ogMotion) > 8, null, { timeout: 12_000 })
    .catch(() => console.warn("The head hardly moves. Capturing it anyway."));
  return page;
}

async function capturePoster(browser, url) {
  const page = await openHead(browser, `${url}?mode=poster`, { viewport: CARD });
  // Let the mouth settle into a readable pose in the middle of a phrase.
  await page.waitForTimeout(2_400);
  // page.screenshot can hang on a moving WebGL canvas.
  const devtools = await page.context().newCDPSession(page);
  const { data } = await devtools.send("Page.captureScreenshot", { format: "png" });
  return Buffer.from(data, "base64");
}

/** Records the page and returns the path of the recording. */
async function record(browser, url) {
  const page = await openHead(browser, url, { viewport: SQUARE, recordVideo: { dir: scratch, size: SQUARE } });
  await page.waitForTimeout(RECORD_MS);
  await page.context().close();
  return page.video().path();
}

/** When the head first shows, in seconds. A frame without it is plain grey, which makes a small file. */
function findStart(video) {
  const frames = scratchFolder("vocal-og/frames");
  execFileSync("ffmpeg", ["-y", "-i", video, "-t", "25", "-vf", "fps=2", join(frames, "%03d.png")], { stdio: "inherit" });
  const first = readdirSync(frames).sort().findIndex(name => statSync(join(frames, name)).size > 50_000);
  return first / 2;
}

const results = [];
await withDemo(async (browser, address) => {
  const url = `${address}vocal-og-capture.html`;
  results.push(["vocal-og-poster.png", await capturePoster(browser, url)]);
  if (process.argv.includes("--poster-only")) return;
  const video = await record(browser, url);
  const loop = join(scratch, "loop.mp4");
  const encoding = "-t 9 -an -c:v libx264 -pix_fmt yuv420p -profile:v high -level 4.0 -crf 22 -movflags +faststart".split(" ");
  execFileSync("ffmpeg", ["-y", "-ss", String(findStart(video)), "-i", video, ...encoding, loop], { stdio: "inherit" });
  results.push(["vocal-og-loop.mp4", readFileSync(loop)]);
});
// Only now: Vite reloads the page when a file in demo/ changes.
for (const [name, content] of results) {
  writeFileSync(join(demo, name), content);
  console.log("Wrote", join(demo, name));
}
