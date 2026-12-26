import { runInNewContext } from "node:vm";
import { build, type Rollup } from "vite";
import { describe, expect, it, vi } from "vitest";

import { repairAfterRelease } from "../../demo/repairAfterRelease.js";

type Server = () => Promise<{ ok: boolean; text: () => Promise<string> }>;
const page = (release: string) => `<html><script>("${release}")</script>`;
const sends = (text: string, ok = true): Server => async () => ({ ok, text: async () => text });

type Failure = [event: string, element?: object];
const SCRIPT_FAILED: Failure = ["error", { type: "module" }];
const LATE_FILE_FAILED: Failure = ["vite:preloadError"];

/** Runs the script in a page of "release 1". The server answers a request for the page. */
function openPage(server: Server, { state = null as unknown } = {}) {
  const opened = { requests: [] as string[], reloads: 0, fire };
  const bubbling = new EventTarget();
  const capturing = new EventTarget();

  /** An element's error reaches only listeners that capture. Resolves when the script has nothing left to do. */
  function fire(type: string, element?: object) {
    const event = new Event(type);
    if (element) Object.defineProperty(event, "target", { value: element });
    (element ? capturing : bubbling).dispatchEvent(event);
    return new Promise(resolve => setImmediate(resolve));
  }

  const history = { state, replaceState: (state: unknown) => { history.state = state; } };
  runInNewContext(`(${repairAfterRelease})("release 1")`, {
    addEventListener: (type: string, listener: () => void, options?: boolean | object) =>
      (options === true ? capturing : bubbling).addEventListener(type, listener, options),
    fetch: (url: string, { cache }: { cache: string }) => {
      opened.requests.push(`${cache} ${url}`);
      return server();
    },
    history,
    location: { pathname: "/index.html", reload: () => { opened.reloads++; } },
  });
  return opened;
}

describe("a page with a script that did not load", () => {
  it.each([
    ["a script of the page", SCRIPT_FAILED],
    ["a file it imports later", LATE_FILE_FAILED],
  ])("loads the new version when a release deleted %s", async (_, failure) => {
    const opened = openPage(sends(page("release 2")));
    await opened.fire(...failure);
    expect(opened).toMatchObject({ requests: ["no-store /index.html"], reloads: 1 });
  });

  it("can do so again after the next release", async () => {
    for (const [state, reloads] of [["release 0", 1], ["release 1", 0]] as const) {
      const opened = openPage(sends(page("release 2")), { state });
      await opened.fire(...SCRIPT_FAILED);
      expect(opened.reloads).toBe(reloads);
    }
  });

  it.each<[string, Server]>([
    ["nothing was released", sends(page("release 1"))],
    ["the server cannot be reached", () => Promise.reject(new TypeError("Failed to fetch"))],
    ["the server has a fault", sends("Not found", false)],
  ])("stays as it is when %s", async (_, server) => {
    const unhandled = vi.fn();
    process.on("unhandledRejection", unhandled);
    for (const failure of [SCRIPT_FAILED, LATE_FILE_FAILED]) {
      const opened = openPage(server);
      await opened.fire(...failure);
      expect(opened).toMatchObject({ requests: ["no-store /index.html"], reloads: 0 });
    }
    process.off("unhandledRejection", unhandled);
    expect(unhandled).not.toHaveBeenCalled();
  });

  it("reloads once per visit", async () => {
    const opened = openPage(sends(page("release 2")));
    await opened.fire(...SCRIPT_FAILED);
    await opened.fire(...SCRIPT_FAILED);
    expect(opened.reloads).toBe(1);
  });

  it("asks once when several late files fail together", async () => {
    const opened = openPage(sends(page("release 1")));
    await Promise.all([opened.fire(...LATE_FILE_FAILED), opened.fire(...LATE_FILE_FAILED)]);
    expect(opened.requests).toHaveLength(1);
  });

  // While the next page is on its way, some browsers have not sent beforeunload yet.
  it.each<[string, Failure]>([["is leaving", ["beforeunload"]], ["has just pressed a link", ["click", { closest: () => ({}) }]]])(
    "lets a visitor go who %s", async (_, leave) => {
      const opened = openPage(sends(page("release 2")));
      await opened.fire(...leave);
      await opened.fire(...SCRIPT_FAILED);
      expect(opened.reloads).toBe(0);
    });

  it("repairs itself after a press on something that is not a link", async () => {
    const opened = openPage(sends(page("release 2")));
    await opened.fire("click", { closest: () => null });
    await opened.fire(...SCRIPT_FAILED);
    expect(opened.reloads).toBe(1);
  });
});

it("keeps what the visitor has typed when a script throws", async () => {
  const opened = openPage(sends(page("release 2")));
  await opened.fire("error", {});
  expect(opened.requests).toEqual([]);
});

it("ignores an image or an ordinary script that did not load", async () => {
  const opened = openPage(sends(page("release 2")));
  await opened.fire("error", { tagName: "IMG" });
  await opened.fire("error", { tagName: "SCRIPT", type: "" });
  expect(opened.requests).toEqual([]);
});

it("is in every built page, ahead of the scripts that the page names by their content", async () => {
  const { output } = await build({
    configFile: "vite.config.js",
    logLevel: "error",
    build: { write: false },
    // Only the pages matter here, so their scripts need not do anything.
    plugins: [{ name: "empty-scripts", enforce: "pre", load: id => /\.[jt]s\b/.test(id) ? "console.log()" : null }],
  }) as Rollup.RollupOutput;
  const pages = output.flatMap(file => file.type === "asset" && file.fileName.endsWith(".html") ? [file] : []);
  const scripts = output.flatMap(file => file.type === "chunk" && file.isEntry && file.name !== "worker" ? [file.fileName] : []);
  expect(pages.map(page => page.fileName).sort()).toEqual(["index.html", "review.html", "vocal.html"]);
  for (const { fileName, source } of pages) {
    const [first, ...others] = String(source).match(/<script.*/g) ?? [];
    expect(first, fileName).toBe("<script>(function repairAfterRelease(release) {");
    const script = scripts.find(name => String(source).includes(`src="./${name}"`));
    expect(script, fileName).toMatch(/^assets\/\w+-[\w-]{8}\.js$/);
    expect(others.join(), fileName).toContain("type=\"module\"");
    const oldName = fileName === "index.html" ? "main.js" : fileName.replace("html", "js");
    expect(output.find(file => file.fileName === oldName), oldName).toMatchObject({ source: `import './${script}';` });
    expect(source, fileName).toMatch(/\}\)\('release 20\d\d-[\d-]+T[\d:.]+Z'\)<\/script>/);
  }
});
