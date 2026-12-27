import { expect, test } from "@playwright/test";

test("the editor keeps the card next to the note at tablet landscape width", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 900 });
  await page.goto("/yule.html?write=1&to=Morgan");
  await expect(page.locator("#cinema-world")).toBeInViewport({ ratio: 0.95 });
  await expect(page.locator("#message")).toBeInViewport({ ratio: 1 });
  await expect(page.locator("#copy-link")).toBeInViewport({ ratio: 1 });
  await expect(page.locator("#scene-picker")).toBeInViewport({ ratio: 1 });
});

test("a refreshed draft stays editable and the editor flag never travels with a card", async ({ page }) => {
  await page.goto("/yule.html?write=1&to=Morgan");
  const message = page.locator("#message");
  await message.fill("Meet you at the piano.");
  await page.reload();
  await expect(page.locator("body")).toHaveClass(/composing/);
  await expect(message).toHaveValue("Meet you at the piano.");
  await page.locator("#preview-card").click();
  expect(new URL(page.url()).search).toBe("");
  await expect(page.locator("#scene-picker")).toBeHidden();
});

test("phone editors can see the scene while shuffling and return to their settings after preview", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/yule.html?write=1&to=Morgan");
  await page.evaluate(() => document.fonts.ready);
  const note = page.locator("#message");
  const top = (await note.boundingBox())!.y;
  await note.fill("Save me a seat at the piano. I’ll bring the terrible harmonies.");
  await expect.poll(async () => Math.abs((await note.boundingBox())!.y - top)).toBeLessThan(4);
  const scene = page.locator('#scene-picker button[aria-pressed="true"]');
  await page.locator("#shuffle-all").click();
  await expect(scene).toBeInViewport({ ratio: 1 });
  await page.locator("#customize-details summary").click();
  const voice = page.locator("#voice");
  await voice.selectOption("alto");
  await voice.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
  const before = (await voice.boundingBox())!.y;
  await expect(page.locator("#preview-card")).toBeInViewport({ ratio: 1 });
  // A locator click can centre a sticky control by scrolling its entire parent.
  // Activate it where a person actually sees it, without a preparatory scroll.
  const button = (await page.locator("#preview-card").boundingBox())!;
  await page.mouse.click(button.x + button.width / 2, button.y + button.height / 2);
  await page.getByRole("button", { name: "Back to editing" }).click();
  await expect(voice).toHaveValue("alto");
  await expect(page.locator("#preview-card")).toBeFocused();
  expect(Math.abs((await voice.boundingBox())!.y - before)).toBeLessThan(4);
});

test("undoing a shuffle restores just the show and leaves later writing intact", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/yule.html?write=1&to=Morgan");
  await page.locator("#customize-details summary").click();
  const values = page.locator("#locks button");
  const original = await values.allTextContents();
  await values.first().click();
  await page.locator("#shuffle-all").click();
  const undo = page.getByRole("button", { name: "Undo shuffle" });
  await expect(undo).toBeVisible();
  await expect(values.nth(1)).not.toHaveText(original[1]);
  await page.locator("#message").fill("The piano is yours.");
  await undo.click();
  await expect(values).toHaveText(original);
  await expect(values.first()).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#message")).toHaveValue("The piano is yours.");
  await expect(undo).toBeHidden();
  await page.locator("#shuffle-all").click();
  await page.locator("#scene-picker button[aria-pressed=false]").first().click();
  await expect(undo).toBeHidden();
});

test("closing the editor keeps a draft editable and the TV and form on the same theme", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/yule.html?to=Morgan");
  const open = page.locator("#spread-joy-btn");
  const editor = page.locator("#spread-joy");
  const themes = editor.getByRole("group", { name: "Theme" });
  await expect(page.locator("#program-section, #speak-decree, .skip-lyrics")).toHaveCount(0);
  await expect(editor).toBeHidden();
  await open.click();
  await expect(themes.getByRole("button")).toHaveCount(5);
  const note = editor.locator("#message");
  await note.fill("See you at the piano.");
  await themes.getByRole("button", { name: "Snow fight" }).click();
  await editor.getByRole("button", { name: "Close editor" }).click();
  await expect(open).toBeFocused();
  await expect(open).toHaveAttribute("aria-expanded", "false");
  await expect(editor).toBeHidden();
  expect(new URL(page.url()).searchParams.has("write")).toBe(false);
  await page.reload();
  await expect(editor).toBeHidden();
  await open.press("Enter");
  await expect(note).toHaveValue("See you at the piano.");
  await expect(themes.getByRole("button", { pressed: true })).toHaveText("Snow fight");
  await page.locator("#channel").click();
  await expect(themes.getByRole("button", { pressed: true })).toHaveText("Express post");
  await page.setViewportSize({ width: 375, height: 812 });
  await note.press("Escape");
  await expect(open).toBeFocused();
  await expect(open).toBeInViewport({ ratio: 1 });
  await expect(editor).toBeHidden();
  await open.click();
  await expect(note).toHaveValue("See you at the piano.");
  await expect(themes.getByRole("button", { pressed: true })).toHaveText("Express post");
});
