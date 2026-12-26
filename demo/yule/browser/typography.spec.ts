import { expect, test } from "@playwright/test";
import { installPlaybackClock } from "./playbackClock.ts";

test("the karaoke ball follows the active syllable when the lettering arrives late", async ({
  page,
}) => {
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/loose-end-text.woff2*", async (route) => {
    await pending;
    await route.continue();
  });
  await page.goto("/yule.html?to=Morgan&carol=deck&seed=2512", {
    waitUntil: "domcontentloaded",
  });
  await expect(page.locator("#status")).toContainText("Deck the Halls");
  const clock = await installPlaybackClock(page);
  await page.locator("#play-toggle").press("Enter");
  await clock.scheduled();
  await clock.seek(4.7);
  const active = page.locator(".k-syl.active");
  await expect(active).toHaveCount(1);
  const center = (selector: string) =>
    page.locator(selector).evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return rect.left + rect.width / 2;
    });
  const before = await center(".k-syl.active");
  release();
  const loaded = await page.evaluate(async () => {
    const faces = await document.fonts.load("23px \"Loose End Text\"");
    await document.fonts.ready;
    return faces.length;
  });
  expect(loaded).toBe(1);
  await expect(active).toHaveCSS("font-family", /Loose End Text/);
  const after = await center(".k-syl.active");
  expect(Math.abs(after - before)).toBeGreaterThan(1);
  await expect
    .poll(async () => Math.abs((await center("#karaoke-ball")) - after))
    .toBeLessThan(1);
});

test("three pen drawings keep karaoke syllables in place", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/yule.html?to=Morgan&carol=deck&seed=2512&snow=0");
  const words = page.locator(".karaoke-words");
  await expect(words.locator(".k-syl").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const drawings = await words.evaluate((el) => {
    const animation = el.getAnimations().find(
      (a) => a instanceof CSSAnimation && a.animationName === "pen-drawing",
    );
    if (!animation) throw new Error("Missing pen animation");
    animation.pause();
    // Sample on either side of each step, allowing for fractional CSS percentages.
    return [1, 234, 236, 469, 471, 704, 706].map((time) => {
      animation.currentTime = time;
      const positions = Array.from(el.querySelectorAll(".k-syl"), (syl) => {
        const { x, y, width, height } = syl.getBoundingClientRect();
        return [x, y, width, height];
      });
      return { axis: getComputedStyle(el).fontVariationSettings, positions };
    });
  });
  expect(drawings.map(({ axis }) => axis)).toEqual(
    [0, 0, -100, -100, 100, 100, 0].map((value) => `"DRAW" ${value}`),
  );
  expect(drawings[0].positions.length).toBeGreaterThan(0);
  for (const drawing of drawings) expect(drawing.positions).toEqual(drawings[0].positions);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(words).toHaveCSS("animation-name", "none");
  await expect(words).toHaveCSS("font-variation-settings", "normal");
});
