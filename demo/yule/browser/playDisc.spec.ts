import { expect, test } from "@playwright/test";
import { installPlaybackClock } from "./playbackClock.ts";

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/yule.html?seed=2512&carol=deck");
  await expect(page.locator("#status")).toContainText("Deck the Halls");
});

test("one disc follows the carol and returns to Play at the end without motion", async ({
  page,
}) => {
  const clock = await installPlaybackClock(page);
  const button = page.locator("#play-toggle");
  const disc = page.locator("#play-disc");
  const node = await disc.elementHandle();
  await expect(button).toHaveAccessibleName("Play carol");
  await button.press("Enter");
  await expect(button).toHaveAccessibleName("Stop");
  await expect(button).toBeFocused();
  await expect(page.locator("#prelude-cue #play-disc")).toBeVisible();
  await clock.scheduled();
  await clock.seek(2);
  await expect(
    page.locator("[data-mode=countin] #karaoke-ball #play-disc"),
  ).toBeVisible();
  await clock.seek(4.2);
  await expect(page.locator("[data-mode=singing] .k-syl.active")).toHaveCount(
    1,
  );
  expect(await disc.evaluate((el) => el.getAnimations().length)).toBe(0);
  await clock.seek(15);
  await expect(button).toHaveAccessibleName("Play carol");
  await expect(button).toBeFocused();
  expect(await node!.evaluate((el) => el.parentElement?.id)).toBe(
    "play-toggle",
  );
  await expect(page.locator("#spread-joy-btn")).toBeInViewport({ ratio: 1 });
  await page.locator("#spread-joy-btn").click();
  await expect(page.locator("#spread-joy-heading")).toBeFocused();
});

test("Skip hands off to the lyrics, and errors and Stop restore Play", async ({
  page,
}) => {
  const clock = await installPlaybackClock(page);
  const button = page.locator("#play-toggle");
  await button.click();
  await clock.scheduled();
  await page.locator("#skip-prelude").press("Enter");
  await expect(page.locator("#karaoke-ball #play-disc")).toBeVisible();
  await expect(button).toBeFocused();
  await button.press("Space");
  await expect(button).toHaveAccessibleName("Play carol");
  await clock.fail();
  await button.press("Enter");
  await expect(page.locator("#status")).toHaveText("Test playback failure");
  await expect(page.locator("#play-toggle #play-disc")).toBeVisible();
  await expect(button).toHaveAccessibleName("Play carol");
});

test("immediate Stop retargets the running flight and reduced motion cancels it", async ({
  page,
}) => {
  await installPlaybackClock(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const result = await page.evaluate(() => {
    const button = document.querySelector<HTMLButtonElement>("#play-toggle")!;
    const disc = document.querySelector<HTMLElement>("#play-disc")!;
    const size = () => disc.getBoundingClientRect().width;
    const initial = size();
    button.click();
    const flight = disc.getAnimations()[0];
    flight.pause();
    flight.currentTime = 90;
    const mid = size();
    button.click();
    const reversed = size();
    const returning = disc.getAnimations()[0];
    returning.pause();
    return { initial, mid, reversed, stopped: flight.playState };
  });
  expect(result.mid).toBeGreaterThan(13);
  expect(result.mid).toBeLessThan(result.initial);
  expect(result.reversed).toBeCloseTo(result.mid, 1);
  expect(result.stopped).toBe("idle");
  await page.emulateMedia({ reducedMotion: "reduce" });
  const disc = page.locator("#play-toggle #play-disc");
  await expect
    .poll(() => disc.evaluate((el) => el.getAnimations().length))
    .toBe(0);
  expect(
    await disc.evaluate((el) => el.getBoundingClientRect().width),
  ).toBeCloseTo(result.initial);
});
