import { runInNewContext } from "node:vm";
import { build, type Rollup } from "vite";
import { describe, expect, it, vi } from "vitest";

import { repairAfterRelease } from "../../demo/repairAfterRelease.js";

const OLD = "import './assets/engine-old.js'";
const NEW = "import './assets/engine-new.js'";
const response = (text: string, status = 200) => ({ ok: status === 200, status, text: async () => text });
type Server = () => Promise<ReturnType<typeof response>>;

type Failure = [event: string, element?: object];
const ENTRY_FAILED: Failure = ["error", { type: "module" }];
const LATE_FILE_FAILED: Failure = ["vite:preloadError"];

/** Runs the script in a page whose browser holds the OLD entry script. */
function openPage(server: Server) {
  const page = { held: OLD, requests: [] as string[], reloadedWith: [] as string[], fire };
  const window = new EventTarget();
  const capturing = new EventTarget();

  async function fetch(url: string, { cache }: { cache: string }) {
    page.requests.push(`${cache} ${url}`);
    if (cache === "force-cache") return response(page.held);
    if (cache === "reload") page.held = ""; // Chromium drops its copy before it asks the server.
    const answer = await server();
    if (cache === "reload") page.held = await answer.text();
    return answer;
  }

  /** An element's error reaches only listeners that capture. Resolves when the script has nothing left to do. */
  function fire(type: string, element?: object) {
    const event = new Event(type);
    if (element) Object.defineProperty(event, "target", { value: element });
    (element ? capturing : window).dispatchEvent(event);
    return new Promise(resolve => setImmediate(resolve));
  }

  const history = { state: null as unknown, replaceState: (state: unknown) => { history.state = state; } };
  runInNewContext(`(${repairAfterRelease})()`, {
    addEventListener: (type: string, listener: () => void, options?: boolean | object) =>
      (options === true ? capturing : window).addEventListener(type, listener, options),
    document: { querySelector: (selector: string) => selector === "script[type=module]" && { src: "main.js" } },
    fetch,
    history,
    location: { reload: () => page.reloadedWith.push(page.held) },
  });
  return page;
}

describe("a page with a script that did not load", () => {
  it.each([
    ["a file the entry script needs", ENTRY_FAILED],
    ["a file it imports later", LATE_FILE_FAILED],
  ])("loads the new version when a release deleted %s", async (_, failure) => {
    const page = openPage(async () => response(NEW));
    await page.fire(...failure);
    expect(page.reloadedWith).toEqual([NEW]);
  });

  it.each<[string, Server]>([
    ["nothing was released", async () => response(OLD)],
    ["the server cannot be reached", () => Promise.reject(new TypeError("Failed to fetch"))],
    ["the server has a fault", async () => response("Not found", 404)],
  ])("stays as it is, with the browser's copy intact, when %s", async (_, server) => {
    const unhandled = vi.fn();
    process.on("unhandledRejection", unhandled);
    for (const failure of [ENTRY_FAILED, LATE_FILE_FAILED]) {
      const page = openPage(server);
      await page.fire(...failure);
      expect(page).toMatchObject({ held: OLD, requests: ["force-cache main.js", "no-store main.js"], reloadedWith: [] });
    }
    process.off("unhandledRejection", unhandled);
    expect(unhandled).not.toHaveBeenCalled();
  });

  it("reloads once per visit, even if the server sends a different copy every time", async () => {
    let copies = 0;
    const page = openPage(async () => response(`copy ${copies++}`));
    await page.fire(...ENTRY_FAILED);
    await page.fire(...ENTRY_FAILED);
    expect(page.reloadedWith).toHaveLength(1);
  });

  it("checks once when several late files fail together", async () => {
    const page = openPage(async () => response(OLD));
    await Promise.all([page.fire(...LATE_FILE_FAILED), page.fire(...LATE_FILE_FAILED)]);
    expect(page.requests).toHaveLength(2);
  });

  it("lets a visitor leave who has followed a link, with the new version ready for the next visit", async () => {
    const page = openPage(async () => response(NEW));
    await Promise.all([page.fire(...ENTRY_FAILED), page.fire("beforeunload")]);
    expect(page).toMatchObject({ held: NEW, reloadedWith: [] });
  });
});

it("ignores an image or an ordinary script that did not load", async () => {
  const page = openPage(async () => response(NEW));
  await page.fire("error", { tagName: "IMG" });
  await page.fire("error", { tagName: "SCRIPT", type: "" });
  expect(page.requests).toEqual([]);
});

it("is in every built page, ahead of the page's own scripts", async () => {
  const { output } = await build({
    configFile: "vite.config.js",
    logLevel: "error",
    build: { write: false },
    // Only the pages matter here, so their scripts need not do anything.
    plugins: [{ name: "empty-scripts", enforce: "pre", load: id => /\.[jt]s\b/.test(id) ? "console.log()" : null }],
  }) as Rollup.RollupOutput;
  const pages = output.flatMap(file => file.type === "asset" && file.fileName.endsWith(".html") ? [file] : []);
  expect(pages.map(page => page.fileName).sort()).toEqual(["index.html", "review.html", "vocal.html"]);
  for (const { fileName, source } of pages) {
    const [first, ...others] = String(source).match(/<script.*/g) ?? [];
    expect(first, fileName).toBe("<script>(function repairAfterRelease() {");
    expect(others.join(), fileName).toContain("type=\"module\"");
  }
});
