import { afterEach, beforeEach, expect, test, vi } from "vitest";

const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36";
const browsers = {
  "Chrome on a Mac": { userAgent: `${MAC} Chrome/151.0.0.0 Safari/537.36`, platform: "MacIntel", maxTouchPoints: 0 },
  "Chrome on Android": { userAgent: "Mozilla/5.0 (Linux; Android 10; K) Chrome/151.0.0.0 Mobile", platform: "Linux armv81", maxTouchPoints: 5 },
  "Safari on an iPhone": { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X)", platform: "iPhone", maxTouchPoints: 5 },
  "Chrome on an iPhone": { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) CriOS/151", platform: "iPhone", maxTouchPoints: 5 },
  "Safari on an iPad, which reports a Mac": { userAgent: `${MAC} Version/18.6 Safari/605.1.15`, platform: "MacIntel", maxTouchPoints: 5 },
};

const play = vi.fn(() => Promise.resolve());

beforeEach(() => {
  vi.resetModules();
  play.mockClear();
  vi.stubGlobal("document", {
    createElement: () => ({ style: {}, setAttribute: () => {}, play }),
    documentElement: { appendChild: () => {} },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

// In Chrome the clip, which holds no samples, restarts thousands of times a second.
test.each([
  ["Chrome on a Mac", 0],
  ["Chrome on Android", 0],
  ["Safari on an iPhone", 1],
  ["Chrome on an iPhone", 1],
  ["Safari on an iPad, which reports a Mac", 1],
] as const)("%s plays the silent clip %i times for one click", async (browser, times) => {
  const audioSession = { type: "auto" };
  vi.stubGlobal("navigator", { ...browsers[browser], audioSession });
  const { unlockIosPlaybackSession } = await import("./iosAudio.ts");
  unlockIosPlaybackSession();
  expect(play).toHaveBeenCalledTimes(times);
  expect(audioSession.type).toBe("playback");
});
