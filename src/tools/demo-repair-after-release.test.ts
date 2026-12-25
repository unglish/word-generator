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
const window = {};
const SCRIPT_THREW: Failure = ["error", window];

/** Runs the script in a page whose browser holds the OLD entry script. `released` is the page the server has. */
function openPage(server: Server, { release = "release 1", released = "release 1", state = null as unknown } = {}) {
  const page = { held: OLD, requests: [] as string[], reloadedWith: [] as string[], fire };
  const bubbling = new EventTarget();
  const capturing = new EventTarget();

  async function fetch(url: string, { cache }: { cache: string }) {
    page.requests.push(`${cache} ${url}`);
    if (url === "/index.html") return response(`<html><script>("${released}")</script>`);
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
    (element ? capturing : bubbling).dispatchEvent(event);
    return new Promise(resolve => setImmediate(resolve));
  }

  const history = { state, replaceState: (state: unknown) => { history.state = state; } };
  runInNewContext(`(${repairAfterRelease})("${release}")`, {
    window,
    addEventListener: (type: string, listener: () => void, options?: boolean | object) =>
      (options === true ? capturing : bubbling).addEventListener(type, listener, options),
    document: { querySelector: (selector: string) => selector === "script[type=module]" && { src: "main.js" } },
    fetch,
    history,
    location: { pathname: "/index.html", reload: () => page.reloadedWith.push(page.held) },
  });
  return page;
}

describe("a page with a script that did not load", () => {
  it.each([
    ["a file the entry script needs", ENTRY_FAILED],
    ["a file it imports later", LATE_FILE_FAILED],
    ["something that an old script uses", SCRIPT_THREW],
  ])("loads the new version when a release deleted %s", async (_, failure) => {
    const page = openPage(async () => response(NEW));
    await page.fire(...failure);
    expect(page.reloadedWith).toEqual([NEW]);
  });

  it("loads the new version when an old page meets a new script", async () => {
    const page = openPage(async () => response(OLD), { released: "release 2" });
    await page.fire(...SCRIPT_THREW);
    expect(page.reloadedWith).toEqual([OLD]);
  });

  it("can do so again after the next release", async () => {
    const old = { release: "release 2", released: "release 3" };
    for (const [state, reloads] of [["release 1", 1], ["release 2", 0]] as const) {
      const page = openPage(async () => response(NEW), { ...old, state });
      await page.fire(...ENTRY_FAILED);
      expect(page.reloadedWith).toHaveLength(reloads);
    }
  });

  it.each<[string, Server]>([
    ["nothing was released", async () => response(OLD)],
    ["the server cannot be reached", () => Promise.reject(new TypeError("Failed to fetch"))],
    ["the server has a fault", async () => response("Not found", 404)],
  ])("stays as it is, with the browser's copy intact, when %s", async (_, server) => {
    const unhandled = vi.fn();
    process.on("unhandledRejection", unhandled);
    for (const failure of [ENTRY_FAILED, LATE_FILE_FAILED, SCRIPT_THREW]) {
      const page = openPage(server);
      await page.fire(...failure);
      expect(page).toMatchObject({ held: OLD, reloadedWith: [] });
      expect(page.requests.slice(0, 2)).toEqual(["force-cache main.js", "no-store main.js"]);
      expect(page.requests.slice(2).join()).toMatch(/^(no-store \/index\.html)?$/);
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

  it.each([["late files fail together", LATE_FILE_FAILED], ["scripts throw", SCRIPT_THREW]])("checks once when several %s", async (_, failure) => {
    const page = openPage(async () => response(OLD));
    await Promise.all([page.fire(...failure), page.fire(...failure)]);
    await page.fire(...failure);
    expect(page.requests).toHaveLength(3);
  });

  // While the next page is on its way, some browsers have not sent beforeunload yet.
  it.each<[string, Failure]>([["is leaving", ["beforeunload"]], ["has just pressed a link", ["click", { closest: () => ({}) }]]])(
    "lets a visitor go who %s, with the new version ready for the next visit", async (_, leave) => {
      const page = openPage(async () => response(NEW));
      await page.fire(...leave);
      await page.fire(...ENTRY_FAILED);
      expect(page).toMatchObject({ held: NEW, reloadedWith: [] });
    });

  it("repairs itself after a press on something that is not a link", async () => {
    const page = openPage(async () => response(NEW));
    await page.fire("click", { closest: () => null });
    await page.fire(...ENTRY_FAILED);
    expect(page.reloadedWith).toHaveLength(1);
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
    expect(first, fileName).toBe("<script>(function repairAfterRelease(release) {");
    expect(others.join(), fileName).toContain("type=\"module\"");
    expect(source, fileName).toMatch(/\}\)\('release 20\d\d-[\d-]+T[\d:.]+Z'\)<\/script>/);
  }
});
