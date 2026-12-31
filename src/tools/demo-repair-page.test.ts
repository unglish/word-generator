import { runInNewContext } from "node:vm";
import { build, type Rollup } from "vite";
import { afterEach, describe, expect, it, vi } from "vitest";

import { repairPage } from "../../demo/repairPage.js";
import { untilConnected } from "../../demo/untilConnected.js";

const response = (text: string, status = 200) => ({ ok: status === 200, status, text: async () => text });
type Server = (url: string) => Promise<ReturnType<typeof response>>;
const works: Server = async () => response("a file");
const unreachable: Server = () => Promise.reject(new TypeError("Failed to fetch"));

const ADDRESS = "/index.html?from=mail";

type Failure = [event: string, element?: object];
const SCRIPT_FAILED: Failure = ["error", { type: "module" }];
const LATE_FILE_FAILED: Failure = ["vite:preloadError"];

const wait = (seconds: number) => vi.advanceTimersByTimeAsync(seconds * 1000);
afterEach(() => { vi.useRealTimers(); });

const SCRIPT = `(${repairPage})(${untilConnected}, "release 1")`;

/** Runs the script in a page of "release 1". `released` is the release of the page on the server. */
function openPage(server: Server, { tab = { name: "" }, script = SCRIPT, released = "release 1", state = null as unknown, pathname = "/index.html", search = "?from=mail" } = {}) {
  vi.useFakeTimers({ toFake: ["setTimeout", "Date"] });
  const page = { requests: [] as string[], reloads: 0, openedAgain: [] as string[], fire };
  const bubbling = new EventTarget();
  const capturing = new EventTarget();

  async function fetch(url: string, { cache = "default" }) {
    page.requests.push(`${cache} ${url}`);
    const answer = await server(url);
    return answer.ok && url === pathname ? response(`<html><script>("${released}")</script>`) : answer;
  }

  /** An element's error reaches only listeners that capture. Resolves when the script has nothing left to do. */
  function fire(type: string, element?: object) {
    const event = new Event(type);
    if (element) Object.defineProperty(event, "target", { value: element });
    (element ? capturing : bubbling).dispatchEvent(event);
    return new Promise(resolve => setImmediate(resolve));
  }

  const history = { state, replaceState: (state: unknown) => { history.state = state; } };
  runInNewContext(script, {
    window: tab,
    addEventListener: (type: string, listener: (event: Event) => void, options?: boolean | object) =>
      (options === true ? capturing : bubbling).addEventListener(type, event => { listener(event); }, options),
    document: {
      querySelectorAll: (selector: string) => selector === "script[src], link[rel=modulepreload]" && [{ src: "main.js" }, { href: "engine.js" }],
    },
    fetch,
    history,
    location: {
      pathname, search,
      reload: () => { page.reloads++; },
      replace: (address: string) => page.openedAgain.push(address),
    },
    setTimeout,
    Date,
  });
  return page;
}

/** Opens a page that loses the connection for a second. */
async function openAndLoseConnection(server: Server, options?: object) {
  let lost = true;
  const page = openPage(url => (lost ? unreachable : server)(url), options);
  await page.fire(...SCRIPT_FAILED);
  lost = false;
  await wait(1);
  return page;
}

describe("a page with a script that did not load", () => {
  it.each([
    ["a script of the page", SCRIPT_FAILED],
    ["a file it imports later", LATE_FILE_FAILED],
  ])("loads the new version when a release deleted %s", async (_, failure) => {
    const page = openPage(works, { released: "release 2" });
    await page.fire(...failure);
    expect(page).toMatchObject({ requests: ["no-store /index.html"], reloads: 1 });
  });

  it("can do so again after the next release", async () => {
    for (const [state, reloads] of [["release 0", 1], ["release 1", 0]] as const) {
      const page = openPage(works, { released: "release 2", state });
      await page.fire(...SCRIPT_FAILED);
      expect(page.reloads).toBe(reloads);
    }
  });

  it.each<[string, Server]>([
    ["the server cannot be reached", unreachable],
    ["the server has a fault", async () => response("Not found", 404)],
  ])("stays as it is when %s", async (_, server) => {
    const unhandled = vi.fn();
    process.on("unhandledRejection", unhandled);
    for (const failure of [SCRIPT_FAILED, LATE_FILE_FAILED]) {
      const page = openPage(server);
      await page.fire(...failure);
      expect(page).toMatchObject({ requests: ["no-store /index.html"], reloads: 0 });
    }
    process.off("unhandledRejection", unhandled);
    expect(unhandled).not.toHaveBeenCalled();
  });

  it("reloads once per visit", async () => {
    const page = openPage(works, { released: "release 2" });
    await page.fire(...SCRIPT_FAILED);
    await page.fire(...SCRIPT_FAILED);
    expect(page.reloads).toBe(1);
  });

  it("asks once when several late files fail together, and stays as it is if nothing was released", async () => {
    const page = openPage(works);
    await Promise.all([page.fire(...LATE_FILE_FAILED), page.fire(...LATE_FILE_FAILED)]);
    expect(page).toMatchObject({ requests: ["no-store /index.html"], reloads: 0, openedAgain: [] });
  });

  // While the next page is on its way, some browsers have not sent beforeunload yet.
  it.each<[string, Failure]>([["is leaving", ["beforeunload"]], ["has just pressed a link", ["click", { closest: () => ({}) }]]])(
    "lets a visitor go who %s", async (_, leave) => {
      const page = openPage(works, { released: "release 2" });
      await page.fire(...leave);
      await page.fire(...SCRIPT_FAILED);
      expect(page.reloads).toBe(0);
    });

  it("repairs itself after a press on something that is not a link", async () => {
    const page = openPage(works, { released: "release 2" });
    await page.fire("click", { closest: () => null });
    await page.fire(...SCRIPT_FAILED);
    expect(page.reloads).toBe(1);
  });
});

describe("a page that lost the connection while it was loading", () => {
  it("opens itself again when it has fetched all its files", async () => {
    let reachable: string[] = [];
    const page = openPage(url => reachable.includes(url) ? works(url) : unreachable(url));
    await page.fire(...SCRIPT_FAILED);
    for (reachable of [[], ["/index.html", "main.js"], ["/index.html", "engine.js"]]) {
      await wait(20);
      expect(page.openedAgain).toEqual([]);
    }
    reachable = ["/index.html", "main.js", "engine.js"];
    await wait(100);
    expect(page.openedAgain).toEqual([ADDRESS]);
    expect(page.requests.slice(-2)).toEqual(["default main.js", "default engine.js"]);
  });

  it("asks for them less and less often, and at once when the browser is back online", async () => {
    const page = openPage(unreachable);
    await page.fire(...SCRIPT_FAILED);
    await wait(120);
    const tries = 7; // After 0, 1, 3, 7, 15, 31 and 63 seconds.
    expect(page.requests).toHaveLength(tries);
    await page.fire("online");
    expect(page.requests).toHaveLength(tries + 1);
  });

  it("stops when the server has a fault in one of its files", async () => {
    const page = await openAndLoseConnection(async url => response("a file", url === "engine.js" ? 500 : 200));
    const asked = [...page.requests];
    await wait(3600);
    expect(page).toMatchObject({ requests: asked, openedAgain: [] });
  });

  it("opens itself again only once, unless the connection is lost once more", async () => {
    const tab = { name: "" };
    for (const times of [1, 0, 0]) {
      const page = openPage(works, { tab });
      await page.fire(...SCRIPT_FAILED);
      expect(page.openedAgain).toHaveLength(times);
    }
    expect((await openAndLoseConnection(works, { tab })).openedAgain).toHaveLength(1);
  });

  it("can repair a later visit in the same tab after a clean load, without looping on a post-load fault", async () => {
    const tab = { name: "" };
    const first = openPage(works, { tab });
    await first.fire(...SCRIPT_FAILED);
    expect(first.openedAgain).toEqual([ADDRESS]);

    // A post-load fault on the reopened page must not loop.
    const postLoadFault = openPage(works, { tab });
    await postLoadFault.fire("load");
    await postLoadFault.fire(...SCRIPT_FAILED);
    await postLoadFault.fire("pagehide");
    expect(postLoadFault.openedAgain).toEqual([]);

    // Once the page finishes loading cleanly and the visitor moves on or reloads, the guard clears.
    const healthy = openPage(works, { tab });
    await healthy.fire("load");
    await healthy.fire("pagehide");
    expect(tab.name).toBe("");

    const later = openPage(works, { tab });
    await later.fire(...SCRIPT_FAILED);
    expect(later.openedAgain).toEqual([ADDRESS]);

    // Visiting another page also clears an older repair mark without touching unrelated window names.
    const other = openPage(works, { tab, pathname: "/vocal.html", search: "" });
    await other.fire("load");
    expect(tab.name).toBe("");
    tab.name = "custom-tab";
    await other.fire("load");
    expect(tab.name).toBe("custom-tab");
  });

  it("lets a visitor leave who has followed a link", async () => {
    const page = openPage(works);
    await Promise.all([page.fire(...SCRIPT_FAILED), page.fire("beforeunload")]);
    expect(page.openedAgain).toEqual([]);
  });

  it("still repairs itself when the link had no connection either", async () => {
    let reachable = false;
    const page = openPage(url => (reachable ? works : unreachable)(url));
    await page.fire(...SCRIPT_FAILED);
    await page.fire("click", { closest: () => ({}) });
    reachable = true;
    await wait(8);
    expect(page.openedAgain).toEqual([]);
    await wait(20);
    expect(page.openedAgain).toEqual([ADDRESS]);
  });
});

it("keeps what the visitor has typed when a script throws", async () => {
  const page = openPage(works, { released: "release 2" });
  await page.fire("error", {});
  expect(page.requests).toEqual([]);
});

it("ignores an image or an ordinary script that did not load", async () => {
  const page = openPage(works, { released: "release 2" });
  await page.fire("error", { tagName: "IMG" });
  await page.fire("error", { tagName: "SCRIPT", type: "" });
  expect(page.requests).toEqual([]);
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
  expect(pages.map(page => page.fileName).sort()).toEqual(["index.html", "nye.html", "review.html", "vocal.html", "yule.html"]);
  for (const { fileName, source } of pages) {
    const [first = "", ...others] = String(source).match(/<script.*/g) ?? [];
    const own = scripts.find(name => String(source).includes(`src="./${name}"`));
    expect(own, fileName).toMatch(/^assets\/\w+-[\w-]{8}\.js$/);
    expect(others.join(), fileName).toContain("type=\"module\"");
    const oldName = fileName === "index.html" ? "main.js" : fileName.replace("html", "js");
    expect(output.find(file => file.fileName === oldName), oldName).toMatchObject({ source: `import './${own}';` });
    const script = first.replace("<script>", "");
    const [released] = /release 20\d\d-[\d-]+T[\d:.]+Z/.exec(script) ?? [];
    expect(await openAndLoseConnection(works, { script, released }), fileName).toMatchObject({ reloads: 0, openedAgain: [ADDRESS] });
    expect(await openAndLoseConnection(works, { script }), fileName).toMatchObject({ reloads: 1, openedAgain: [] });
  }
});
