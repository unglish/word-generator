// Usage: node race.mjs <dist-demo dir> <seconds> [label]
// Serves the built demo, starts the Common Words Race in headless Chromium and
// reports the status line after `seconds`.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(process.cwd() + "/package.json");
const { chromium } = require("playwright");

const [root, secondsArg, label = root] = process.argv.slice(2);
const seconds = Number(secondsArg ?? 20);
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };
const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(new URL(req.url, "http://x").pathname));
  const target = fs.existsSync(file) && fs.statSync(file).isDirectory() ? path.join(file, "index.html") : file;
  if (!fs.existsSync(target)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": types[path.extname(target)] ?? "application/octet-stream" });
  fs.createReadStream(target).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const { port } = server.address();
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage(); await page.addInitScript(() => Object.defineProperty(navigator, "hardwareConcurrency", { get: () => 2 }));
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await page.goto(`http://127.0.0.1:${port}/index.html`);
await page.evaluate(() => {
  const tab = [...document.querySelectorAll("button, a, [role=tab]")].find((el) => /explore|play|games?/i.test(el.textContent ?? ""));
  tab?.click();
});
await page.locator("#cw-start").evaluate((el) => el.click());
const start = Date.now();
const samples = [];
while (Date.now() - start < seconds * 1000) {
  await page.waitForTimeout(5000);
  samples.push(`${((Date.now() - start) / 1000).toFixed(0)}s: ${await page.locator("#cw-status").textContent()}`);
}
const found = await page.locator(".cw-pill.found").count();
console.log(`[${label}] cores=${await page.evaluate(() => navigator.hardwareConcurrency)} found=${found}`);
for (const s of samples) console.log("  " + s);
if (errors.length) console.log("ERRORS", errors.slice(0, 5));
await browser.close();
server.close();
