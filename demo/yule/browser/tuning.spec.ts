import { expect, test } from "@playwright/test";

test("the TV advances one click through the last scene and the ink follows a reversal", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/yule.html?write=1&seed=2512");
  await page.locator("#customize-details summary").click();
  await page.evaluate(() => document.fonts.ready);
  const result = await page.evaluate(() => {
    const dial = document.querySelector<HTMLButtonElement>("#channel")!;
    const ring = document.querySelector<HTMLElement>(".scene-marker")!;
    const choices = document.querySelectorAll<HTMLButtonElement>("#scene-picker button");
    const read = () => [parseFloat(getComputedStyle(dial).rotate), ring.getBoundingClientRect().x];
    const turns = () => [dial, ring].flatMap(el => el.getAnimations().filter(a => a instanceof CSSTransition));
    const initial = turns().length;
    // Keep the wrapped lock controls visible near the bottom of the page.
    window.scrollTo({ top: document.documentElement.scrollHeight - innerHeight - 40, behavior: "instant" });
    const editorTop = ring.getBoundingClientRect().top;
    const angles = [read()[0]];
    for (let i = 0; i < choices.length; i++) {
      dial.click();
      turns().forEach(a => a.finish());
      angles.push(read()[0]);
    }
    const start = read();
    choices[1].click();
    turns().forEach(a => {
      a.pause();
      a.currentTime = 80;
    });
    const partway = read();
    choices[0].click();
    turns().forEach(a => a.pause());
    const reversed = read();
    turns().forEach(a => a.finish());
    return { initial, angles, start, partway, reversed, end: read(), drift: ring.getBoundingClientRect().top - editorTop };
  });
  expect(result.initial).toBe(0);
  expect(result.drift).toBeCloseTo(0, 1);
  expect(result.angles).toEqual([44, 116, 188, 260, 332, 404]);
  expect(result.partway[0]).toBeGreaterThan(result.start[0]);
  expect(result.partway[0]).toBeLessThan(result.start[0] + 72);
  expect(result.partway[1]).toBeGreaterThan(result.start[1]);
  expect(result.reversed[0]).toBeCloseTo(result.partway[0], 1);
  expect(result.reversed[1]).toBeCloseTo(result.partway[1], 1);
  expect(result.end).toEqual(result.start);
  await expect(page.locator("#scene-picker button[aria-pressed=\"true\"]")).toHaveText("Maestro");
});

test("reduced motion keeps the scene and lock feedback in place", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/yule.html?write=1&seed=2512");
  await page.locator("#customize-details summary").click();
  await expect(page.locator(".scene-marker")).toBeHidden();
  const properties = await page.evaluate(() => {
    const lock = document.querySelector<HTMLButtonElement>("#locks button")!;
    const dial = document.querySelector<HTMLButtonElement>("#channel")!;
    const picker = document.querySelector<HTMLElement>("#scene-picker")!;
    lock.click();
    dial.click();
    return [lock, dial, picker].flatMap(el => el.getAnimations({ subtree: true })
      .filter(a => a instanceof CSSTransition)
      .map(a => a.transitionProperty));
  });
  expect(properties).toContain("opacity");
  expect(properties).not.toContain("rotate");
  expect(properties).not.toContain("transform");
  expect(properties).not.toContain("filter");
  await expect(page.locator("#locks button").first()).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#scene-picker button[aria-pressed=\"true\"]")).toHaveText("Silent night");
});
