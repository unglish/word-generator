import { expect, test } from "@playwright/test";

test("the scarf cycles through three drawings without moving the dedication", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/yule.html?to=Morgan");
  const art = page.locator(".dedication-art");
  await expect(art).toBeVisible();
  await expect(art).toHaveAttribute("aria-hidden", "true");
  await expect(page.locator("#dedication-banner bdi")).toHaveText("Morgan");
  await expect(art.locator(":scope > g")).toHaveCount(3);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect
    .poll(() =>
      art.evaluate((el) => el.getAnimations({ subtree: true }).length),
    )
    .toBe(1);
  const initial = await art.boundingBox();
  const frames = await art.evaluate((el) => {
    const drawings = Array.from(el.children);
    const animations = el.getAnimations({ subtree: true });
    for (const animation of animations) animation.pause();
    return [100, 335, 570].map((time) => {
      for (const animation of animations) animation.currentTime = time;
      return drawings
        .filter((g) => getComputedStyle(g).opacity === "1")
        .map((g) => g.innerHTML);
    });
  });
  expect(await art.boundingBox()).toEqual(initial);
  expect(frames.map((f) => f.length)).toEqual([1, 1, 1]);
  expect(new Set(frames.flat()).size).toBe(3);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect
    .poll(() =>
      art.evaluate((el) => el.getAnimations({ subtree: true }).length),
    )
    .toBe(0);
  await expect(art.locator(":scope > g").first()).toHaveCSS("opacity", "1");
  await expect(art.locator(":scope > g").nth(1)).toHaveCSS("opacity", "0");
});

test("changing the dedication restores text for unsupported characters and forced colors", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/yule.html?write=1");
  const banner = page.locator("#dedication-banner");
  const art = banner.locator("svg");
  const recipient = page.locator("#recipient");
  const text = banner.locator("bdi");
  await expect(text).toHaveText("Followers of Unglish");
  await expect(art).toBeVisible();
  await page.locator("#audience").selectOption("custom");
  await expect(banner).toBeHidden();
  await recipient.fill("Zoë & فيصل");
  await expect(text).toHaveText("Zoë & فيصل");
  await expect(art).toHaveCount(0);
  await expect(text).toBeVisible();
  await recipient.fill("Jo-Anne");
  await expect(text).toHaveText("Jo-Anne");
  await expect(art).toBeVisible();
  await page.emulateMedia({ forcedColors: "active" });
  await expect(art).toBeHidden();
  await expect(banner.locator("span").first()).toHaveCSS("clip-path", "none");
});
