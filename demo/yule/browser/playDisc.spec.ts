import { expect, test } from "@playwright/test";
import { installPlaybackClock } from "./playbackClock.ts";

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/yule.html?seed=2512&carol=deck");
  await expect(page.locator("#status")).toContainText("Deck the Halls");
});

test("one disc follows the carol and returns to Play at the end without motion", async ({ page }) => {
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
  const light = () =>
    page.evaluate(() => {
      const canvas = document.querySelector<HTMLCanvasElement>("#aurora")!;
      const y = Math.floor(canvas.height * 0.36);
      return canvas
        .getContext("2d")!
        .getImageData(0, y, canvas.width, 1)
        .data.some((c) => c > 0);
    });
  await clock.seek(0.3);
  await expect(page.locator("[data-mode=greeting] .k-syl.active")).toHaveText("Dear");
  await expect(page.locator("#karaoke-ball")).toHaveCSS("opacity", "0");
  await expect(page.locator("#prelude-cue")).toHaveCSS("opacity", "0");
  await expect(page.locator("#skip-prelude")).toBeVisible();
  expect(await light()).toBe(false);
  await clock.seek(2);
  await expect(page.locator("[data-mode=countin] #karaoke-ball #play-disc")).toBeVisible();
  const count = page.locator(".karaoke-countin");
  await expect(count).toHaveText("4");
  await clock.seek(3.6);
  await expect(count).toHaveText("1");
  await expect(count).toBeVisible();
  await clock.seek(4.2);
  await expect(page.locator("[data-mode=singing] .k-syl.active")).toHaveCount(1);
  await expect(count).toBeHidden();
  expect(await disc.evaluate((el) => el.getAnimations().length)).toBe(0);
  expect(await light()).toBe(true);
  await clock.seek(15);
  await expect(button).toHaveAccessibleName("Play carol");
  await expect(button).toBeFocused();
  expect(await light()).toBe(false);
  expect(await node!.evaluate((el) => el.parentElement?.id)).toBe("play-toggle");
  await expect(page.locator("#spread-joy-btn")).toBeInViewport({ ratio: 1 });
  await page.locator("#spread-joy-btn").click();
  await expect(page.locator("#spread-joy-heading")).toBeFocused();
});

test("Skip hands off to the lyrics, and errors and Stop restore Play", async ({ page }) => {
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

test("immediate Stop retargets the running flight and reduced motion cancels it", async ({ page }) => {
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
  await expect.poll(() => disc.evaluate((el) => el.getAnimations().length)).toBe(0);
  expect(await disc.evaluate((el) => el.getBoundingClientRect().width)).toBeCloseTo(result.initial);
});

test("lyrics stay still across both rows and the full phrase turns over together", async ({ page }) => {
  const clock = await installPlaybackClock(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const share = page.locator("#spread-joy-btn");
  const before = await share.boundingBox();
  const play = page.locator("#broadcast-set #play-toggle");
  const words = page.locator("#tube .karaoke-words");
  await expect(page.locator("#hero-stage #scene-picker")).toHaveCount(0);
  await expect(page.locator("#play-disc")).toHaveCSS("background-color", "rgb(206, 35, 28)");
  await page.locator("#tune").press("Enter");
  await expect(play).toBeFocused();
  await clock.scheduled();
  const sample = async (time: number) => {
    await clock.seek(time);
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
    );
    return words.evaluate((el) => {
      const tube = el.closest("#tube")!.getBoundingClientRect();
      const dot = document.querySelector("#karaoke-ball")!.getBoundingClientRect();
      const page = el.querySelector(".k-page:not([hidden])")!;
      const active = page.querySelector(".active")!.getBoundingClientRect();
      const rows = Array.from(page.querySelectorAll(".k-row"));
      const cells = Array.from(page.querySelectorAll(".k-syl"), (syl) => {
        const { left, top, right, bottom } = syl.getBoundingClientRect();
        return { left, top, right, bottom };
      });
      const center = dot.x + dot.width / 2;
      return {
        lines: rows.length,
        sizes: rows.map((row) => getComputedStyle(row).fontSize),
        cells,
        phrase: page.textContent,
        dot: center,
        landingError: Math.abs(center - (active.left + active.width / 2)),
        onScreen: center >= tube.left && center <= tube.right,
        activeIndex: el.querySelector<HTMLElement>(".active")!.dataset.noteIndex,
        withinGlass: cells.every(
          (c) => c.left >= tube.left && c.right <= tube.right && c.bottom < tube.bottom,
        ),
      };
    });
  };
  await clock.seek(0.3);
  await expect(page.locator("#tube [data-mode=greeting] .k-syl.active")).toHaveCount(1);
  await expect(page.locator("#karaoke-ball")).toHaveCSS("opacity", "0");
  await clock.seek(2.2);
  await expect(page.locator("#karaoke-root")).toHaveAttribute("data-mode", "countin");
  const visible = words.locator(".k-page:not([hidden])");
  const opening = await visible.textContent();
  await clock.seek(4);
  await expect(page.locator("#tube [data-mode=singing] .k-syl.active")).toHaveCount(1);
  const first = await sample(4);
  expect(first.landingError).toBeLessThan(1);
  expect(first.activeIndex).toBe("0");
  const early = await sample(4.2);
  const late = await sample(7.5);
  expect(first.phrase).toBe(opening);
  expect(first.lines).toBe(2);
  expect(first.sizes[0]).toEqual(first.sizes[1]);
  expect(first.cells).toEqual(early.cells);
  expect(early.cells).toEqual(late.cells);
  expect(early.withinGlass && late.withinGlass).toBe(true);
  expect(early.activeIndex).toBe(first.activeIndex);
  expect(late.activeIndex).not.toBe(first.activeIndex);
  expect(early.onScreen && late.onScreen).toBe(true);
  expect(Math.abs(first.dot - late.dot)).toBeGreaterThan(1);
  const refrain = await sample(8.4);
  expect(refrain.phrase).not.toBe(opening);
  expect(refrain.withinGlass).toBe(true);
  expect(refrain.lines).toBe(2);
  expect(await share.boundingBox()).toEqual(before);
  await play.click();
  await expect(play).toHaveAccessibleName("Play carol");
});
