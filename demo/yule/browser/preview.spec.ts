import { expect, test } from "@playwright/test";

test("refreshing a preview keeps the writer's way back without changing the shared link", async ({ page, context }) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto("/yule.html?write=1&to=Morgan&from=Ryan&seed=2512");
  const message = "Save me a seat at the piano.";
  await page.locator("#message").fill(message);
  await page.locator("#customize-details summary").click();
  const lock = page.locator("#locks button").first();
  await lock.click();
  await page.locator("#voice").selectOption("alto");
  const entries = await page.evaluate(() => history.length);
  await page.locator("#preview-card").click();
  const link = page.url();
  expect(new URL(link).search).toBe("");
  await page.reload();
  const back = page.getByRole("button", { name: "Back to editing" });
  await expect(back).toBeVisible();
  await expect(page).toHaveURL(link);
  await expect(page.locator("#spread-joy")).toBeHidden();
  await expect(page.locator("#play-label")).toHaveText("Play carol");
  expect(await page.evaluate(() => history.length)).toBe(entries);
  expect(await page.evaluate(() => JSON.stringify(history.state))).not.toMatch(/Morgan|Ryan|piano/);

  const recipient = await context.newPage();
  await recipient.goto(link);
  await recipient.reload();
  await recipient.keyboard.press("Escape");
  await expect(recipient.locator("#spread-joy")).toBeHidden();
  await recipient.getByRole("button", { name: "Make your own" }).click();
  for (const id of ["message", "recipient", "sender"]) await expect(recipient.locator("#" + id)).toHaveValue("");
  await recipient.close();

  await back.click();
  await expect(page.locator("#preview-card")).toBeFocused();
  await expect(page.locator("#preview-card")).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => history.state)).toBeNull();
  await expect(page.locator("#recipient")).toHaveValue("Morgan");
  await expect(page.locator("#sender")).toHaveValue("Ryan");
  await expect(page.locator("#message")).toHaveValue(message);
  await expect(page.locator("#voice")).toHaveValue("alto");
  await expect(lock).toBeVisible();
  await expect(lock).toHaveAttribute("aria-pressed", "true");
  await page.locator("#close-editor").click();
  await page.reload();
  await expect(page.locator("#spread-joy-btn")).toHaveText("Spread the joy");
});

test("Escape returns from preview to a ready-made greeting and a pasted card stays separate", async ({ page }) => {
  test.setTimeout(60000);
  await page.goto("/yule.html?write=1&to=Morgan&from=Ryan&g=1&year=hard&wish=together");
  const greeting = await page.locator("#dedication-preview-body").innerText();
  await page.locator("#preview-card").click();
  await page.keyboard.press("Escape");
  await expect(page.locator("#preview-card")).toBeFocused();
  await expect(page.locator("#dedication-preview-body")).toHaveText(greeting);
  await page.locator("#preview-card").click();
  await page.locator("#channel").click();
  await page.reload();
  await page.keyboard.press("Escape");
  await expect(page.locator("#preview-card")).toBeFocused();
  await expect(page.locator("#dedication-preview-body")).toHaveText(greeting);
  await expect(page.locator("#scene-picker button[aria-pressed=\"true\"]")).toHaveText("Silent night");

  await page.locator("#preview-card").click();
  await page.goto("/yule.html#c=cn4&t=Alex&f=Sam&m=Hello");
  await expect(page.locator("#spread-joy-btn")).toHaveText("Make your own");
  await expect(page.locator("#personal-note")).toHaveText("Hello");
  await page.reload();
  await expect(page.locator("#spread-joy-btn")).toHaveText("Make your own");
});
