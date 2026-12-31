import { expect, test } from "@playwright/test";

const SCENES = ["Times Square", "Dubai", "Sydney", "London", "Rio", "Edinburgh"];

test("the New Year card opens every city from the menu and shares the one on show", async ({ page }) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
  await page.goto("/nye.html?write=1");
  await expect(page.locator("#status")).toContainText("Auld Lang Syne");
  await page.locator("#head canvas, #head.head-failed").first().waitFor({ state: "attached" });
  const picker = page.locator("#scene-picker");
  await expect(picker.getByRole("button")).toHaveCount(SCENES.length);
  for (const scene of SCENES) {
    const button = picker.getByRole("button", { name: scene });
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#scenery .field").first()).toBeAttached();
  }
  await expect(page.locator("#scenery .cabinet")).toHaveCount(0);
  await page.locator("#customize-details > summary").click();
  await expect(page.locator("#carol, #morph")).toHaveCount(0);
  await page.locator("#hat").selectOption("glasses");
  await page.locator("#new-seed").click();
  await expect(page.locator("#status")).toContainText("Auld Lang Syne");
  const download = page.waitForEvent("download");
  await page.locator("#download-card").click();
  expect((await download).suggestedFilename()).not.toMatch(/yule|carol/i);
  expect(problems).toEqual([]);
});

test("each visit has its own words, a button changes them and a typed number applies on blur", async ({ page }) => {
  await page.goto("/nye.html?write=1");
  const seed = page.locator("#seed-input");
  const verse = page.locator("#seed-verse");
  await expect(verse).not.toBeEmpty();
  const first = await seed.inputValue();
  await page.goto("/nye.html?write=1&fresh=1");
  await expect(verse).not.toBeEmpty();
  expect(await seed.inputValue()).not.toBe(first);

  const words = await verse.textContent();
  await page.locator("#new-seed").click();
  await expect(verse).not.toHaveText(words!);
  await seed.fill("3112");
  await seed.blur();
  await expect(verse).toContainText("Should hyseres het be all mancimed");
  await expect(page).toHaveURL(/seed=3112/);
  await seed.fill("0");
  await seed.blur();
  await expect(page.locator("#seed-status")).toHaveClass(/error/);
  await expect(verse).toContainText("Should hyseres het be all mancimed");
});

test("a suggested note greets the friend by name and can be undone", async ({ page }) => {
  await page.goto("/nye.html?write=1");
  await page.locator("#recipient").fill("Aunt Mabel");
  await page.locator("#message").fill("Mind the ice.");
  await page.locator("#suggest-note").click();
  const note = page.locator("#message");
  await expect(note).toHaveValue(/Aunt Mabel/);
  const suggested = await note.inputValue();
  await page.locator("#suggest-note").click();
  await expect(note).not.toHaveValue(suggested);
  await page.locator("#undo-message").click();
  await expect(note).toHaveValue(suggested);
});

test("a New Year link reopens the same city and words", async ({ page }) => {
  await page.goto("/nye.html?write=1");
  await page.locator("#scene-picker").getByRole("button", { name: "Dubai" }).click();
  await page.locator("#recipient").fill("Aunt Mabel");
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: (text: string) => ((window as any).copied = text) && Promise.resolve() },
    });
  });
  await page.locator("#copy-link").click();
  await expect.poll(() => page.evaluate(() => (window as any).copied)).toContain("/nye.html");
  await page.goto(await page.evaluate(() => (window as any).copied));
  await expect(page.locator(".dedication-banner")).toContainText("Aunt Mabel");
  await expect(page.locator(".dedication-art.neon")).toBeVisible();
  await expect(page.locator(".dubai").first()).toBeAttached();
});

for (const [width, height] of [[1280, 760], [390, 844], [320, 568], [812, 375]]) {
  test(`the revelers stand above the lyrics and clear of the buttons at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/nye.html");
    await page.locator("#head canvas, #head.head-failed").first().waitFor({ state: "attached" });
    const box = async (selector: string) => (await page.locator(selector).boundingBox())!;
    const [head, title, play, next, share] = await Promise.all(
      ["#head", "#tv-title", "#play-toggle", "#channel", "#spread-joy-btn"].map(box),
    );
    expect(head.height).toBeGreaterThan(height * 0.4);
    expect(title.y).toBeGreaterThan(head.y + head.height - 12);
    expect(title.x).toBeGreaterThan(play.x + play.width - 4);
    expect(title.y + title.height).toBeLessThanOrEqual(height);
    expect(next.x + next.width).toBeLessThanOrEqual(share.x);
    const city = await page.locator("#channel").textContent();
    await page.locator("#channel").click();
    await expect(page.locator("#channel")).not.toHaveText(city!);
  });
}
