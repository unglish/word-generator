import { expect, test } from "@playwright/test";

test("a phone shuffle shows the result above the share bar and updates it on undo", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/yule.html?write=1&to=Morgan&seed=2512");
  await page.evaluate(() => document.fonts.ready);
  const status = page.locator("#mix-status");
  const shuffle = page.locator("#shuffle-all");
  await expect(status).toBeEmpty();
  await shuffle.click();
  const carol = await page.locator("#carol option:checked").innerText();
  await expect(status).toContainText(carol.replace(/^No\. \d+ · /, ""));
  await expect(status).toContainText(await page.locator("#voice option:checked").innerText());
  const bounds = await page.evaluate(() => {
    const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
    return {
      resultHeight: rect("#mix-status").height,
      clearance: rect(".editor-footer").top - rect("#mix-status").bottom,
      buttonTop: rect("#shuffle-all").top - rect(".section-head").bottom,
    };
  });
  expect(bounds.resultHeight).toBeGreaterThan(12);
  expect(bounds.clearance).toBeGreaterThanOrEqual(0);
  expect(bounds.buttonTop).toBeGreaterThanOrEqual(0);
  await page.locator("#undo-shuffle").click();
  await expect(status).toContainText("Deck the Halls");
  await expect(shuffle).toBeFocused();
  await page.locator("#customize-details summary").click();
  await page.locator("#carol").selectOption("silent");
  await expect(status).not.toContainText("Deck the Halls");
});

test("a fully locked show leads back to the locks without changing the card", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto("/yule.html?write=1&to=Morgan&seed=2512");
  const summary = page.locator("#customize-details summary");
  const action = page.locator("#shuffle-all");
  const locks = page.locator("#locks button");
  await page.locator("#message").fill("See you at the piano.");
  await action.click();
  await summary.click();
  for (const button of await locks.all()) await button.click();
  await summary.click();
  await page.locator("#undo-shuffle").click();
  await expect(action).toBeFocused();
  await expect(action).toHaveAccessibleName("Edit locks");
  await expect(summary).toContainText("5 locked");
  const draft = page.url();
  await page.keyboard.press("Enter");
  await expect(locks.first()).toBeFocused();
  await expect(locks.first()).toBeInViewport({ ratio: 1 });
  await expect(page).toHaveURL(draft);
  await locks.nth(1).click();
  await expect(action).toHaveAccessibleName("Shuffle");
  await expect(summary).toContainText("4 locked");
  const previous = await locks.allTextContents();
  await action.click();
  const current = await locks.allTextContents();
  expect(current[1]).not.toBe(previous[1]);
  expect(current.slice(2)).toEqual(previous.slice(2));
  expect(current[0]).toBe(previous[0]);
  await expect(page.locator("#message")).toHaveValue("See you at the piano.");
});

test("when only the words can change the result shows the new seed", async ({ page }) => {
  await page.goto("/yule.html?write=1&seed=2512");
  await page.locator("#customize-details summary").click();
  const locks = page.locator("#locks button");
  for (const button of (await locks.all()).slice(0, 4)) await button.click();
  await page.locator("#customize-details summary").click();
  await page.locator("#shuffle-all").click();
  const seed = await page.locator("#seed-input").inputValue();
  expect(seed).not.toBe("2512");
  await expect(page.locator("#mix-status")).toContainText("Words #" + seed);
  await page.locator("#undo-shuffle").click();
  await expect(page.locator("#mix-status")).toContainText("Words #2512");
});
