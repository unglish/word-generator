import { expect, test } from "@playwright/test";
import { installPlaybackClock } from "./playbackClock.ts";

test("a suggested greeting keeps its handwriting and spacing when the writer edits it", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 740 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/yule.html?write=1&seed=2512");
  await page.locator("#recipient").fill("ليلى");
  await page.locator("#prompt-details summary").click();
  await expect(page.locator("#suggestion bdi")).toHaveText("ليلى");
  const lettering = (id: string) => page.locator(id).evaluate(el => {
    const s = getComputedStyle(el);
    return { font: s.fontFamily, size: parseFloat(s.fontSize), line: parseFloat(s.lineHeight), animation: s.animationName };
  });
  const suggestion = await lettering("#suggestion");
  expect(suggestion.size).toBeGreaterThanOrEqual(19);
  expect(suggestion.line / suggestion.size).toBeGreaterThanOrEqual(1.4);
  expect(suggestion.animation).toBe("none");
  await page.locator("#ready-made").click();
  await expect(page.locator("#dedication-preview-body bdi")).toHaveText("ليلى");
  expect(await lettering("#dedication-preview-body")).toEqual(suggestion);
  await page.locator("#edit-greeting").click();
  expect(await lettering("#message")).toEqual(suggestion);
});

test("the greeting underline reverses between labels and stays in place with reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/yule.html?write=1&seed=2512");
  await page.evaluate(() => document.fonts.ready);
  const mode = page.locator("#greeting-mode");
  const result = await mode.evaluate(group => {
    const [own, ready] = group.querySelectorAll("button");
    const ink = () => getComputedStyle(group, "::after");
    const x = () => ink().transform === "none" ? 0 : new DOMMatrix(ink().transform).m41;
    const slide = () => group.getAnimations({ subtree: true })
      .find(a => a instanceof CSSTransition && a.transitionProperty === "transform")!;
    const width = parseFloat(ink().width);
    ready.click();
    const forward = slide();
    forward.pause();
    forward.currentTime = 80;
    const mid = x();
    own.click();
    const back = slide();
    back.pause();
    const reversed = x();
    back.finish();
    return { width, target: own.getBoundingClientRect().width, mid, reversed, end: x() };
  });
  expect(Math.abs(result.width - result.target)).toBeLessThan(1);
  expect(result.mid).toBeGreaterThan(0);
  expect(result.mid).toBeLessThan(result.width);
  expect(result.reversed).toBeCloseTo(result.mid, 1);
  expect(result.end).toBe(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator("#ready-made").click();
  expect(await mode.evaluate(el => getComputedStyle(el, "::after").content)).toBe("none");
  await expect(page.locator("#ready-made")).toHaveCSS("text-decoration-line", "underline");
});

test("the karaoke ball follows the active syllable when the lettering arrives late", async ({
  page,
}) => {
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/loose-end-text.woff2*", async (route) => {
    await pending;
    await route.continue();
  });
  await page.goto("/yule.html?to=Morgan&carol=deck&seed=2512", {
    waitUntil: "domcontentloaded",
  });
  await expect(page.locator("#status")).toContainText("Deck the Halls");
  const clock = await installPlaybackClock(page);
  await page.locator("#play-toggle").press("Enter");
  await clock.scheduled();
  await clock.seek(4.7);
  const active = page.locator(".k-syl.active");
  await expect(active).toHaveCount(1);
  const center = (selector: string) =>
    page.locator(selector).evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return rect.left + rect.width / 2;
    });
  const before = await center(".k-syl.active");
  release();
  const loaded = await page.evaluate(async () => {
    const faces = await document.fonts.load("23px \"Loose End Text\"");
    await document.fonts.ready;
    return faces.length;
  });
  expect(loaded).toBe(1);
  await expect(active).toHaveCSS("font-family", /Loose End Text/);
  const after = await center(".k-syl.active");
  expect(Math.abs(after - before)).toBeGreaterThan(1);
  await expect
    .poll(async () => Math.abs((await center("#karaoke-ball")) - after))
    .toBeLessThan(1);
});

test("karaoke keeps a still handwriting frame even when the rest of the card moves", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/yule.html?to=Morgan&carol=deck&seed=2512&snow=0");
  const words = page.locator(".karaoke-words");
  await expect(words.locator(".k-syl").first()).toBeAttached();
  await page.locator("#karaoke-root").evaluate(el => el.setAttribute("data-mode","singing"));
  await expect(words.locator(".k-syl").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(words).toHaveCSS("animation-name", "none");
  await expect(words).toHaveCSS("font-variation-settings", "normal");
  await expect(page.locator("#tube .k-page:visible")).toHaveCount(1);
  await expect(page.locator("#tube .k-row:visible")).toHaveCount(2);
  await expect(words).toHaveCSS("transform", "none");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(words).toHaveCSS("animation-name", "none");
  await expect(words).toHaveCSS("font-variation-settings", "normal");
});

test("long titles wrap over a single native carol picker at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/yule.html?write=1&carol=rudolph");
  await page.locator("#customize-details summary").press("Enter");
  const picker = page.getByRole("combobox", { name: "Carol", exact: true });
  const value = page.locator("#carol + .select-value");
  await expect(value).toHaveText("No. 8 · Rudolph the Red-Nosed Reindeer");
  await picker.scrollIntoViewIfNeeded();
  const wrapped = await value.evaluate((label) => {
    const rect = label.getBoundingClientRect();
    const target = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
    return {
      target: target?.id,
      fits: label.scrollWidth <= label.clientWidth && label.scrollHeight <= label.clientHeight,
      lines: rect.height / parseFloat(getComputedStyle(label).lineHeight),
    };
  });
  expect(wrapped.target).toBe("carol");
  expect(wrapped.fits).toBe(true);
  expect(wrapped.lines).toBeGreaterThanOrEqual(2);
  // Type ahead to the next "No." entry, wrapping from the last carol to the first.
  await picker.press("n");
  await expect(value).toHaveText("No. 1 · Deck the Halls");
  await expect(picker).toBeFocused();
  await page.locator("#shuffle-all").press("Enter");
  await expect(value).toHaveText(await picker.evaluate((select: HTMLSelectElement) => select.selectedOptions[0].label));
});

test("double text size leaves room for the brand, dedication and Play", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/yule.html?write=1&to=Morgan&carol=rudolph&seed=999999999");
  const standardLeading = await page.locator(".karaoke-words").evaluate((el) => {
    const style = getComputedStyle(el);
    return parseFloat(style.lineHeight) / parseFloat(style.fontSize);
  });
  expect(standardLeading).toBeCloseTo(1.14, 2);
  await page.locator("#customize-details summary").press("Enter");
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  await expect(page.locator("#dedication-banner bdi")).toHaveText("Morgan");
  const layout = await page.evaluate(() => {
    const element = (selector: string) => document.querySelector(selector)!;
    const rect = (selector: string) => element(selector).getBoundingClientRect();
    const brand = element("#tv-title");
    const header = element(".section-head");
    return {
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      headerOverflow: header.scrollWidth - header.clientWidth,
      brandOverflow: brand.scrollWidth - brand.clientWidth,
      bannerTop: rect("#dedication-banner").top,
      play: rect("#play-toggle").toJSON(),
      editorTop: rect("#spread-joy").top,
      leading: parseFloat(getComputedStyle(element(".karaoke-words")).lineHeight) /
        parseFloat(getComputedStyle(element(".karaoke-words")).fontSize),
    };
  });
  expect(layout.overflow).toBe(0);
  expect(layout.headerOverflow).toBe(0);
  expect(layout.brandOverflow).toBe(0);
  expect(layout.play.bottom).toBeLessThan(layout.bannerTop);
  expect(layout.play.bottom).toBeLessThan(layout.editorTop);
  expect(layout.leading).toBeGreaterThanOrEqual(1.4);
});

test("switching themes keeps the buttons in place at narrow widths", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/yule.html?write=1");
  await page.evaluate(() => document.fonts.ready);
  const choices = page.locator("#scene-picker button");
  const positions = () => choices.evaluateAll((buttons) =>
    buttons.map((button) => {
      const { x, width, height, y } = button.getBoundingClientRect();
      return [x, y + scrollY, width, height];
    }),
  );
  const before = await positions();
  expect(before).toHaveLength(5);
  for (const choice of await choices.all()) {
    await choice.click();
    await expect(choice).toHaveAttribute("aria-pressed", "true");
    expect(await positions()).toEqual(before);
  }
});
