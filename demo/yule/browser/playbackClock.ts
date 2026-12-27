import { expect, type Page } from "@playwright/test";

// Drive the real controls and karaoke renderer without audio devices, workers or timers.
export async function installPlaybackClock(page: Page) {
  // Wait for the speech planner to mount before driving the audio clock.
  await page.locator("#head canvas, #head.head-failed").first().waitFor({ state: "attached" });
  const clock = await page.evaluateHandle(
    async ([audioPath, backingPath]) => {
      const { choirAudio } = await import(audioPath);
      const { MidiBackingEngine } = await import(backingPath);
      const ctx = { state: "running", currentTime: 0 };
      const timing = { ctx, start: 0, fail: false };
      const silent = () => {};
      Object.assign(choirAudio, {
        ctx,
        prime: silent,
        start: () => {
          if (timing.fail) throw new Error("Test playback failure");
        },
        renderAndPlayNarration: () => Promise.resolve({ startAt: 0.05, durationSec: 0.95, endAt: 1 }),
        prepareChoir: () => Promise.resolve({ durationSec: 10 }),
        playPreparedChoir: (
          _key: string,
          options: { resolveStartAt: (context: typeof ctx) => number },
        ) => {
          timing.start = options.resolveStartAt(ctx);
          return { durationSec: 10, startAt: timing.start };
        },
        signedElapsedSec: () => ctx.currentTime - timing.start,
        isPlaying: () => ctx.currentTime < timing.start + 10,
      });
      Object.assign(MidiBackingEngine.prototype, {
        startVamp: silent,
        nextCountInEntry: () => ({
          countInStartAt: 2,
          carolStartAt: 4,
          countInBeats: 4,
          beatSec: 0.5,
        }),
      });
      return timing;
    },
    ["/yule/choirAudio.ts", "/yule/midiBacking.ts"],
  );

  return {
    scheduled: () =>
      expect
        .poll(() => clock.evaluate((state) => state.start))
        .toBeGreaterThan(0),
    seek: (time: number) =>
      clock.evaluate((state, t) => {
        state.ctx.currentTime = t;
      }, time),
    fail: () =>
      clock.evaluate((state) => {
        state.fail = true;
      }),
  };
}
