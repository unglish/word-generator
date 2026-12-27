// Counts the words the Stats tab shows when it first opens, so visitors need not generate them.
// Runs the same worker file and adding code as the page. Usage: node scripts/build-demo-stats.mjs [threads]
import { readFileSync, writeFileSync } from "node:fs";
import { runInThisContext } from "node:vm";
import { parentPort, Worker as Thread, workerData } from "node:worker_threads";

import { countInWorkers, readyFiles } from "../demo/statsRun.js";

/** Runs `statsWorker.js` from `folder` in this thread, as a browser worker would. */
function actAsWorker(folder, port) {
  globalThis.self = globalThis;
  globalThis.importScripts = file => runInThisContext(readFileSync(new URL(file, folder), "utf8"));
  globalThis.postMessage = data => port.postMessage(data);
  globalThis.importScripts("./statsWorker.js");
  port.on("message", data => globalThis.onmessage({ data }));
}

/** The build line in the home page's script. The page has the name of that script. */
function readBuild(folder) {
  const read = name => readFileSync(new URL(name, folder), "utf8");
  const [, script] = /<script type="module"[^>]* src="([^"]+)"/.exec(read("index.html"));
  const [build] = /build \S+ • [^'"`]+? UTC/.exec(read(script)) ?? [];
  if (!build) throw new Error(`${script} has no build line. Run scripts/inject-build-info.js first.`);
  return build;
}

/** Counts the words for `settings` with the worker files in `folder`, a file URL that ends in a slash. */
function countWords(folder, settings, threads) {
  globalThis.Worker = class {
    constructor() {
      this.thread = new Thread(new URL(import.meta.url), { workerData: { statsFolder: folder.href } });
      this.thread.on("message", data => this.onmessage({ data }));
      this.thread.on("error", error => {
        console.error(error);
        this.onerror();
      });
    }
    postMessage(data) { this.thread.postMessage(data); }
    terminate() { this.thread.terminate(); }
  };
  return new Promise((resolve, reject) => {
    countInWorkers({
      settings,
      workerCount: threads,
      onProgress: () => {},
      onDone: resolve,
      onFail: () => reject(new Error("The Stats tab's words could not be counted.")),
    });
  });
}

/** Writes the ready-made files into the built site's folder. `count` is for tests. */
export async function writeReadyFiles(folder, threads, count) {
  const build = readBuild(folder);
  for (const [name, readySettings] of Object.entries(readyFiles)) {
    const settings = { ...readySettings, count: count ?? readySettings.count };
    const started = performance.now();
    const totals = await countWords(folder, settings, threads);
    writeFileSync(new URL(name, folder), JSON.stringify({ build, settings, totals }));
    console.log(`✓ Counted ${settings.count.toLocaleString("en-US")} words for ${name} in ${((performance.now() - started) / 1000).toFixed(1)} s`);
  }
}

if (workerData?.statsFolder) {
  actAsWorker(new URL(workerData.statsFolder), parentPort);
} else if (process.argv[1] && import.meta.filename === process.argv[1]) {
  await writeReadyFiles(new URL("../dist-demo/", import.meta.url), Number(process.argv[2] ?? 4));
}
