import { expect, test, type Page } from "@playwright/test";
import { parseYuleParams } from "../state.ts";

async function startNote(page: Page) {
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto("/yule.html?write=1&to=Morgan&from=Ryan&seed=2512");
  await page.locator("#ready-made").click();
  await page.locator("#edit-greeting").click();
  const note = page.locator("#message");
  await expect(note).toHaveValue(/^Dear Morgan, /);
  return note;
}

test("an edited greeting follows its recipient through groups, preview and a refresh", async ({ page }) => {
  test.setTimeout(60000);
  const note = await startNote(page);
  const rest = " save a seat for Morgan, too.\nSee you at the piano!";
  await note.fill("Dear Morgan," + rest);
  const recipient = page.locator("#recipient");
  await recipient.fill("Alex, Jr.");
  await expect(note).toHaveValue("Dear Alex, Jr.," + rest);
  await expect(recipient).toBeFocused();
  await page.locator("#preview-card").click();
  expect(parseYuleParams(new URL(page.url()).hash).message).toBe("Dear Alex, Jr.," + rest);
  expect(await page.evaluate(() => JSON.stringify(history.state))).not.toMatch(/Alex|Morgan|piano/);
  await page.reload();
  await page.locator("#spread-joy-btn").click();
  await page.locator("#ready-made").click();
  await page.locator("#audience").selectOption("family");
  await page.locator("#write-note").click();
  await expect(note).toHaveValue("Dear family," + rest);
  await expect(page.locator("#personal-note")).toHaveText("Dear family," + rest);
  await page.locator("#audience").selectOption("custom");
  await recipient.fill("ليلى");
  await expect(note).toHaveValue("Dear ليلى," + rest);
  await note.fill("Dearest ليلى," + rest);
  await recipient.fill("Sam");
  await expect(note).toHaveValue("Dearest ليلى," + rest);
});

test("a suggestion follows the name, but restoring a handwritten note leaves it alone", async ({ page }) => {
  await page.goto("/yule.html?write=1&to=Morgan");
  const note = page.locator("#message");
  const original = "Dear Morgan, a note in my own words.";
  await note.fill(original);
  await page.locator("#prompt-details summary").click();
  await page.locator("#use-suggestion").click();
  await page.locator("#recipient").fill("Alex");
  await expect(note).toHaveValue(/^Dear Alex, /);
  await page.locator("#undo-message").click();
  await expect(note).toHaveValue(original);
  await page.locator("#recipient").fill("Morgan");
  await page.locator("#audience").selectOption("friends");
  await expect(note).toHaveValue(original);
});

test("a longer name never cuts off the end of a full note", async ({ page }) => {
  const note = await startNote(page);
  const original = "Dear Morgan, ".padEnd(275, "x") + " Love";
  await note.fill(original);
  await page.locator("#recipient").fill("Alexandra");
  await expect(note).toHaveValue(original);
  await expect(page.locator("#message-help")).toContainText("3 characters");
  await page.locator("#preview-card").click();
  await expect(note).toBeFocused();
  await page.locator("#copy-link").click();
  await expect(note).toBeFocused();
  await expect(page.locator("#share-status")).toHaveText("");
  await note.fill(original.replace("xxx", ""));
  const updated = original.replace("xxx", "").replace("Morgan", "Alexandra");
  await expect(note).toHaveValue(updated);
  await expect(page.locator("#remaining")).toHaveText("0 left");
  await page.locator("#preview-card").click();
  expect(parseYuleParams(new URL(page.url()).hash).message).toBe(updated);
});
