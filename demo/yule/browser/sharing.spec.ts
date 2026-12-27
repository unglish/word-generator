import { expect, test } from "@playwright/test";
import { parseYuleParams } from "../state.ts";

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto("/yule.html?write=1&to=Morgan&from=Ryan&seed=2512");
  await page.locator("#message").fill("Meet me at the piano.");
});

for (const [id, name] of [["copy-link", "Card link"], ["copy-text", "Carol lyrics"]]) {
  test(`retrying ${name} leaves one selected field and a way back`, async ({ page }) => {
    await page.evaluate(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: async () => { throw new DOMException("Denied", "NotAllowedError"); } },
      });
    });
    const button = page.locator("#" + id);
    const field = page.getByRole("textbox", { name, exact: true });
    await button.click();
    await expect(field).toBeFocused();
    const height = await page.locator(".editor-footer").evaluate(el => el.clientHeight);
    await button.click();
    await expect(field).toHaveCount(1);
    await expect(field).toBeFocused();
    await expect(field).toBeInViewport({ ratio: 1 });
    expect(await page.locator(".editor-footer").evaluate(el => el.clientHeight)).toBe(height);
    expect(await field.evaluate((el: HTMLInputElement | HTMLTextAreaElement) =>
      el.readOnly && el.selectionStart === 0 && el.selectionEnd === el.value.length,
    )).toBe(true);
    const value = await field.inputValue();
    if (id === "copy-link") {
      const link = new URL(value);
      expect(link.search).toBe("");
      expect(parseYuleParams(link.hash).message).toBe("Meet me at the piano.");
    } else {
      expect(value).toContain("Meet me at the piano.");
      expect(value).toContain("Deck the Halls");
    }
    await page.getByRole("button", { name: "Done", exact: true }).click();
    await expect(field).toHaveCount(0);
    await expect(button).toBeFocused();
    await button.click();
    await expect(field).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(field).toHaveCount(0);
    await expect(button).toBeFocused();
    await expect(page.locator("#message")).toHaveValue("Meet me at the piano.");
  });
}

test("a late clipboard response cannot replace a new draft or a newer copy", async ({ page }) => {
  const pending = await page.evaluateHandle(() => {
    const writes: Array<{ resolve: () => void; reject: () => void }> = [];
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: () => new Promise<void>((resolve, reject) => writes.push({ resolve, reject })) },
    });
    return writes;
  });
  const link = page.locator("#copy-link");
  const note = page.locator("#message");
  const status = page.locator("#share-status");
  await link.click();
  await note.fill("The concert starts at eight.");
  await pending.evaluate(writes => writes[0].reject());
  await expect(note).toBeFocused();
  await expect(status).toHaveText("");
  await link.click();
  await page.locator("#copy-text").click();
  await pending.evaluate(writes => writes[2].resolve());
  await expect(status).toHaveText("Lyrics copied.");
  await pending.evaluate(writes => writes[1].reject());
  await expect(status).toHaveText("Lyrics copied.");
  await link.click();
  await page.keyboard.press("Shift+Tab");
  const preview = page.locator("#preview-card");
  await expect(preview).toBeFocused();
  await pending.evaluate(writes => writes[3].reject());
  await expect(status.getByRole("textbox", { name: "Card link" })).toBeVisible();
  await expect(preview).toBeFocused();
  await link.click();
  await preview.click();
  await pending.evaluate(writes => writes[4].resolve());
  await expect(status).toHaveText("");
  await expect(page.locator("#play-toggle")).toBeFocused();
});
