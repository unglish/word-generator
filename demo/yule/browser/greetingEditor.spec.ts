import { test, expect, type Page } from "@playwright/test";
import { parseYuleParams } from "../state.ts";
import { installPlaybackClock } from "./playbackClock.ts";

async function chooseGreeting(page: Page) {
  await page.locator("#ready-made").click();
  await page.locator("#year-tone").selectOption("hard");
  await page.locator("#wish-tone").selectOption("together");
  return page.locator("#dedication-preview-body").innerText();
}

test("a ready-made greeting can become a personal message without copying the signature", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/yule.html?write=1&to=Morgan&from=Ryan");
  const body = await chooseGreeting(page);
  await expect(page.getByRole("button", { name: "Edit this greeting" })).toBeVisible();
  await page.locator("#edit-greeting").press("Enter");
  const message = page.locator("#message");
  await expect(message).toBeFocused();
  await expect(message).toHaveValue(body);
  await expect(page.locator("#write-note")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#remaining")).toHaveText((280 - body.length) + " left");
  const edited = body.replace("heavy days", "long nights");
  await message.fill(edited);
  await expect(page.locator("#undo-message")).toBeHidden();
  await page.locator("#preview-card").click();
  const card = parseYuleParams(new URL(page.url()).hash);
  expect(card.message).toBe(edited);
  expect(card.preset).toBeFalsy();
  await expect(page.locator("#personal-note")).toHaveText(edited);
  await expect(page.locator("#personal-note")).toHaveCSS("clip-path", "inset(50%)");
  await expect(page.locator("#signed")).toHaveText("With warmth, Ryan");
});

test("a phone writer can restore a replaced note without scrolling past the share bar", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/yule.html?write=1&to=Morgan");
  const message = page.locator("#message");
  const original = "Save me a seat at the piano.";
  await message.fill(original);
  await page.locator("#prompt-details summary").click();
  await page.locator("#use-suggestion").click();
  const undo = page.locator("#undo-message");
  await expect(undo).toBeInViewport({ ratio: 1 });
  const onTop = () => undo.evaluate((button) => {
    const r = button.getBoundingClientRect();
    return button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  });
  expect(await onTop()).toBe(true);
  await undo.click();
  await expect(message).toHaveValue(original);
  const body = await chooseGreeting(page);
  await expect(page.locator("#edit-greeting")).toContainText("Replace my note");
  await page.locator("#edit-greeting").click();
  await expect(message).toHaveValue(body);
  expect(await onTop()).toBe(true);
  await undo.click();
  await expect(message).toHaveValue(original);
  await expect(message).toBeFocused();
  await expect(page.locator("#personal-note")).toHaveText(original);
});

test("a long greeting offers a shorter complete version and keeps the original preset intact", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 620 });
  const name = "M".repeat(40);
  await page.goto("/yule.html?write=1&to=" + name);
  const full = await chooseGreeting(page);
  expect(full.length).toBeGreaterThan(280);
  const edit = page.locator("#edit-greeting");
  await expect(edit).toHaveText("Edit a shorter version");
  await edit.click();
  const shorter = await page.locator("#message").inputValue();
  expect(shorter.startsWith("Dear " + name)).toBe(true);
  expect(shorter.endsWith("more time together.")).toBe(true);
  expect(shorter.length).toBeLessThanOrEqual(280);
  await page.locator("#ready-made").click();
  await expect(page.locator("#dedication-preview-body")).toHaveText(full);
  await page.locator("#preview-card").click();
  const card = parseYuleParams(new URL(page.url()).hash);
  expect(card.preset).toBe(true);
  expect(card.message).toBeUndefined();
});

test("a blank message keeps the automatic greeting for screen readers and reveals it on the TV", async ({ page }) => {
  await page.goto("/yule.html?write=1&to=Morgan");
  await expect(page.locator("#message-help")).toContainText("ready-made greeting");
  await page.locator("#preview-card").click();
  const greeting = page.locator("#personal-note");
  await expect(greeting).toHaveCSS("clip-path", "inset(50%)");
  await expect(greeting).toContainText("Dear Morgan,");
  const cardUrl = page.url();
  await page.locator("#spread-joy-btn").click();
  await expect(page.locator("#message")).toHaveValue("");
  await page.goto(cardUrl);
  await expect(greeting).toHaveCSS("clip-path", "inset(50%)");
  await expect(greeting).toContainText("Dear Morgan,");
  const clock = await installPlaybackClock(page);
  await page.locator("#play-toggle").click();
  await clock.scheduled();
  await clock.seek(0.3);
  await expect(page.locator("#tube [data-mode=greeting] .k-syl.active")).toHaveText("Dear");
  await expect(page.locator("#tube .karaoke-words")).toContainText("Morgan");
});

test("the recipient and signature stay together on both sides of the desktop breakpoint", async ({ page }) => {
  await page.goto("/yule.html?to=Morgan&from=Ryan&g=1&year=hard&wish=together");
  await expect(page.locator("#personal-note")).toContainText("heavy days");
  await expect(page.locator("#personal-note")).toHaveCSS("clip-path", "inset(50%)");
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [[1440, 900], [1280, 720], [1024, 1366], [390, 844], [320, 568]]) {
    await page.setViewportSize({ width, height });
    const art = page.locator(".dedication-art");
    const signature = page.locator("#signed");
    await expect(signature).toBeInViewport({ ratio: 1 });
    const box = (element: typeof art) => element.evaluate((el) => {
      const { x, width, top, bottom } = el.getBoundingClientRect();
      return { center: x + width / 2, top, bottom };
    });
    const banner = await box(art);
    const sender = await box(signature);
    const tube = await box(page.locator("#tube"));
    if (width > height) {
      expect(banner.center).toBeGreaterThan(width * 2 / 3);
      expect(tube.center).toBeLessThan(width / 2);
    } else {
      expect(banner.center).toBeCloseTo(width / 2, 0);
      expect(banner.top).toBeGreaterThan(tube.bottom);
    }
    expect(sender.center).toBeCloseTo(banner.center, 0);
    expect(sender.top).toBeGreaterThanOrEqual(banner.bottom);
    expect(sender.top - banner.bottom).toBeLessThan(12);
  }
});

test("changing carols on a sparse seed keeps the note editable and shareable", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/yule.html?write=1&to=Morgan&seed=1001");
  await page.locator("#message").fill("Save me a seat.");
  await page.locator("#customize-details summary").click();
  await page.locator("#carol").selectOption("twelve");
  await expect(page.locator("#locks")).toContainText("Twelve Days");
  await page.locator("#message").fill("Save me a seat at the piano.");
  await page.locator("#preview-card").click();
  const card = parseYuleParams(new URL(page.url()).hash);
  expect(card).toMatchObject({ seed: 1001, carol: "twelve", message: "Save me a seat at the piano." });
  await page.reload();
  await expect(page.locator("#status")).toContainText("Twelve Days");
  await expect(page.locator("#personal-note")).toHaveText(card.message!);
  expect(errors).toEqual([]);
});
