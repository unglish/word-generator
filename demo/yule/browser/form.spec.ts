import { expect, test, type Locator } from "@playwright/test";

const warning = "Enter a whole number from 1 to 999,999,999. Kept seed #2512.";

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/yule.html?write=1");
  await page.locator("#customize-details summary").click();
});

async function bounds(locator: Locator) {
  return locator.evaluate((el) => {
    const { top, bottom, height } = el.getBoundingClientRect();
    return { top, bottom, height };
  });
}

for (const action of ["Enter", "click", "held click"]) {
  test(`${action} reveals one seed warning at the bottom of the screen`, async ({ page }) => {
    const seed = page.locator("#seed-input");
    const load = page.locator("#apply-seed");
    const status = page.locator("#seed-status");
    await seed.fill("0");
    await seed.evaluate((el) => el.scrollIntoView({ block: "end", behavior: "instant" }));
    const field = await bounds(seed);
    const button = await bounds(load);
    expect(field.bottom).toBeCloseTo(812 - await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom)), 0);
    expect(Math.min(field.height, button.height)).toBeGreaterThanOrEqual(44);
    expect(Math.abs(field.height - button.height)).toBeLessThanOrEqual(1);
    expect(Math.abs(field.top - button.top)).toBeLessThanOrEqual(1);
    const messages = await page.evaluateHandle(() => {
      const updates: string[] = [];
      const observer = new MutationObserver((changes) => {
        for (const change of changes) {
          if (change.target instanceof Element && change.target.matches("[role=status]")) {
            updates.push(change.target.textContent ?? "");
          }
        }
      });
      observer.observe(document.querySelector("#spread-joy")!, { childList: true, subtree: true });
      return updates;
    });
    if (action === "Enter") await seed.press("Enter");
    else await load.click({ delay: action === "held click" ? 550 : 0 });

    await expect(seed).toHaveValue("2512");
    await expect(page.locator("#locks")).toContainText("Words #2512");
    await expect(seed).toHaveAccessibleDescription(warning);
    await expect(status).toHaveText(warning);
    expect(await messages.jsonValue()).toEqual([warning]);
    const gap = (await bounds(status)).top - (await bounds(seed)).bottom;
    expect(gap).toBeGreaterThanOrEqual(0);
    expect(gap).toBeLessThan(16);
    await expect(page.locator("#seed-group")).toBeInViewport({ ratio: 1 });

    await seed.fill("0123");
    await expect(status).toBeEmpty();
    await load.click();
    await expect(status).toHaveText("Loaded seed #123.");
    await expect(page.locator("#seed-group")).toBeInViewport({ ratio: 1 });
  });
}

test("blur preserves the active seed and editing lets the visitor retry", async ({ page }) => {
  const seed = page.locator("#seed-input");
  const status = page.locator("#seed-status");
  await seed.fill("1000000000");
  await seed.press("Tab");
  await expect(status).toHaveText(warning);
  await expect(seed).toHaveValue("2512");
  await page.keyboard.press("Enter");
  await expect(status).toHaveText(warning);

  await seed.fill("02512");
  await expect(status).toBeEmpty();
  await page.locator("#apply-seed").click();
  await expect(seed).toHaveValue("2512");
  await expect(status).toHaveText("Loaded seed #2512.");
  await seed.fill("0099");
  await seed.press("Tab");
  await expect(seed).toHaveValue("99");
  await expect(page.locator("#locks")).toContainText("Words #99");
  await expect(status).toBeEmpty();
  await seed.fill("123");
  await seed.press("Enter");
  await expect(status).toHaveText("Loaded seed #123.");
  await page.locator("#shuffle-all").click();
  await expect(status).toBeEmpty();
});

test("seed blur keeps the pressed share action in place and denial selects the lyrics for manual copying", async ({ page }) => {
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", { value: {
      writeText: async () => { throw new DOMException("Denied", "NotAllowedError"); },
    } });
  });
  const copy = page.locator("#copy-text");
  const share = page.locator("#share-status");
  await page.locator("#seed-input").fill("0");
  await copy.hover();
  const before = await bounds(copy);
  await page.mouse.down();
  await page.waitForTimeout(550);
  const held = await bounds(copy);
  expect(held.top + held.height / 2).toBeCloseTo(before.top + before.height / 2, 0);
  await page.mouse.up();
  const lyrics = share.getByRole("textbox", { name: "Carol lyrics" });
  await expect(lyrics).toBeFocused();
  await expect(lyrics).toHaveValue(/Deck the Halls/);
  expect(await lyrics.evaluate((el: HTMLTextAreaElement) =>
    el.selectionStart === 0 && el.selectionEnd === el.value.length,
  )).toBe(true);
  await expect(page.locator("#seed-status")).toHaveText(warning);
  await page.locator("#carol").selectOption("silent");
  await copy.click();
  await expect(lyrics).toHaveValue(/Silent Night/);
});

for (const outcome of ["success", "failure", "Tab away"]) {
  test(`PNG export guards repeat activation and respects focus on ${outcome}`, async ({ page }) => {
    // Exercise export and focus after the optional WebGL snapshot source is ready.
    await page.locator("#head canvas, #head.head-failed").first().waitFor({ state: "attached" });
    const button = page.locator("#download-card");
    const renders = await page.evaluateHandle(() => {
      const callbacks: BlobCallback[] = [];
      HTMLCanvasElement.prototype.toBlob = (callback) => { callbacks.push(callback); };
      return callbacks;
    });
    await button.press("Enter");
    await expect.poll(() => renders.evaluate((queue) => queue.length), { timeout: 10000 }).toBe(1);
    await expect(button).toBeFocused();
    await expect(button).toHaveAttribute("aria-disabled", "true");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Space");
    expect(await renders.evaluate((queue) => queue.length)).toBe(1);
    if (outcome === "Tab away") await page.keyboard.press("Tab");
    const focused = await page.evaluateHandle(() => document.activeElement);
    await renders.evaluate((queue, fail) => queue[0](fail ? null : new Blob()), outcome === "failure");
    await expect(page.locator("#share-status")).toHaveText(
      outcome === "failure" ? /Unable to create the PNG card/ : /Saved .*\.png\./,
    );
    await expect(button).toBeEnabled();
    expect(await focused.evaluate((el) => el === document.activeElement)).toBe(true);
    if (outcome === "Tab away") await expect(button).not.toBeFocused();
    else await expect(button).toBeFocused();
  });
}
