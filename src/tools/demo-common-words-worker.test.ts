import { readFileSync } from "node:fs";
import { afterEach, expect, it, vi } from "vitest";

import { createSeededRng } from "../index.js";

const source = readFileSync(new URL("../../demo/commonWordsWorker.js", import.meta.url), "utf8");

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it("the common words race finds words with the search that the engine file gives its workers", async () => {
  const self = {};
  vi.stubGlobal("self", self);
  await import("../worker-entry.js");

  const posted: { type: string; word?: string; iterations?: number }[] = [];
  let checks = 0;
  const scope = {
    self,
    importScripts: () => {},
    postMessage: (message: (typeof posted)[number]) => posted.push(message),
    setTimeout: () => {},
    performance: { now: () => 5 * checks++ }, // One slice is 40 looks at the clock.
  };
  vi.spyOn(Math, "random").mockImplementation(createSeededRng(1));
  const start = new Function(...Object.keys(scope), `let onmessage; ${source}; return onmessage;`)(...Object.values(scope)) as (event: object) => void;
  start({ data: { action: "findCommonWords", morphology: true } });

  expect(posted.find(({ type }) => type === "wordFound")?.word).toBeTruthy();
  expect(posted.at(-1)).toMatchObject({ type: "progress", iterations: expect.any(Number) as number });
  expect(posted.at(-1)!.iterations).toBeGreaterThan(1000);
});
