import { expect, test } from "@playwright/test";
import { installPlaybackClock } from "./playbackClock.ts";

test("the first Tab opens the editor and Close returns to the card", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/yule.html?carol=silent");
  await page.keyboard.press("Tab");
  const open = page.getByRole("button", { name: "Spread the joy" });
  await expect(open).toBeFocused();
  await expect(open).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Enter");
  await expect(page.locator("#spread-joy-heading")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.locator("#close-editor")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(open).toBeFocused();
  await expect(page.locator("#play-toggle")).toHaveText("Play carol");
});

test("opening and exploring the stage leaves playback to the listener", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 568 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    window.AudioContext = class extends AudioContext {
      constructor(options?: AudioContextOptions) {
        super(options);
        document.body.dataset.audioRequested = "yes";
      }
    };
  });
  await page.goto("/yule.html");
  const stage = page.locator("#head canvas");
  await expect(stage).toBeVisible({ timeout: 15000 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await stage.click();
  const zoomAllowed = await stage.evaluate((el) =>
    el.dispatchEvent(new KeyboardEvent("keydown", { key: "+", ctrlKey: true, cancelable: true })),
  );
  expect(zoomAllowed).toBe(true);
  await page.locator("#spread-joy-btn").click();
  await page.locator("#shuffle-all").click();
  await expect(page.locator("body")).not.toHaveAttribute("data-audio-requested", "yes");
  const play = page.locator("#play-toggle");
  await expect(play).toHaveText("Play carol");
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`controls and theme labels stay legible in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/yule.html");
    await page.locator("#spread-joy-btn").press("Enter");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(page.locator("#audience")).toBeFocused();
    const ratios = await page.evaluate(() => {
      const style = (selector: string) => getComputedStyle(document.querySelector(selector)!);
      const luminance = (color: string) => {
        const channels = color.match(/^rgb\((\d+), (\d+), (\d+)\)$/);
        if (!channels) throw new Error(`Expected an opaque color, got ${color}`);
        const [r, g, b] = channels.slice(1).map((channel) => {
          const c = Number(channel) / 255;
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return r * 0.2126 + g * 0.7152 + b * 0.0722;
      };
      const paper = luminance(style("body").backgroundColor);
      const contrast = (color: string) => {
        const value = luminance(color);
        return (Math.max(value, paper) + 0.05) / (Math.min(value, paper) + 0.05);
      };
      return {
        button: contrast(style("#copy-link").borderColor),
        input: contrast(style("#recipient").borderColor),
        focus: contrast(style("#audience").outlineColor),
        theme: contrast(style("#scene-picker button").color),
        label: contrast(style("label.field").color),
      };
    });
    expect(Math.min(ratios.button, ratios.input, ratios.focus)).toBeGreaterThanOrEqual(3);
    expect(Math.min(ratios.theme, ratios.label)).toBeGreaterThanOrEqual(4.5);
    await expect(page.locator("#audience")).toHaveCSS("transition-duration", "0s");
    await expect(page.locator("#audience")).toHaveCSS("font-size", "16px");
    await page.locator("#recipient").fill("ليلى");
    await expect(page.locator("#recipient")).toHaveCSS("direction", "rtl");
  });
}

test("forced colors keep the focus outline and the active syllable marker", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/yule.html");
  await page.keyboard.press("Tab");
  const open = page.locator("#spread-joy-btn");
  await expect(open).toBeFocused();
  await expect(open).toHaveCSS("outline-style", "solid");
  const clock = await installPlaybackClock(page);
  await page.locator("#play-toggle").press("Enter");
  await clock.scheduled();
  await clock.seek(4.7);
  const syllable = page.locator(".k-syl.active");
  await expect(syllable).toHaveCSS("border-bottom-width", "2px");
  const visible = await syllable.evaluate((el) => {
    const border = getComputedStyle(el).borderBottomColor;
    return border !== "rgba(0, 0, 0, 0)" && border !== getComputedStyle(document.body).backgroundColor;
  });
  expect(visible).toBe(true);
});
