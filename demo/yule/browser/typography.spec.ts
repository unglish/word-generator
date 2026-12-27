import { expect, test } from "@playwright/test";
import { installPlaybackClock } from "./playbackClock.ts";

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

test("three pen drawings keep karaoke syllables in place", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/yule.html?to=Morgan&carol=deck&seed=2512&snow=0");
  const words = page.locator(".karaoke-words");
  await expect(words.locator(".k-syl").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const drawings = await words.evaluate((el) => {
    const animation = el.getAnimations().find(
      (a) => a instanceof CSSAnimation && a.animationName === "pen-drawing",
    );
    if (!animation) throw new Error("Missing pen animation");
    animation.pause();
    // Sample on either side of each step, allowing for fractional CSS percentages.
    return [1, 234, 236, 469, 471, 704, 706].map((time) => {
      animation.currentTime = time;
      const positions = Array.from(el.querySelectorAll(".k-syl"), (syl) => {
        const { x, y, width, height } = syl.getBoundingClientRect();
        return [x, y, width, height];
      });
      return { axis: getComputedStyle(el).fontVariationSettings, positions };
    });
  });
  expect(drawings.map(({ axis }) => axis)).toEqual(
    [0, 0, -100, -100, 100, 100, 0].map((value) => `"DRAW" ${value}`),
  );
  expect(drawings[0].positions.length).toBeGreaterThan(0);
  for (const drawing of drawings) expect(drawing.positions).toEqual(drawings[0].positions);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(words).toHaveCSS("animation-name", "none");
  await expect(words).toHaveCSS("font-variation-settings", "normal");
});

test("long titles wrap over a single native carol picker at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/yule.html?carol=rudolph");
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
  await page.goto("/yule.html?to=Morgan&carol=rudolph&seed=999999999");
  await page.locator("#customize-details summary").press("Enter");
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  await expect(page.locator("#dedication-banner bdi")).toHaveText("Morgan");
  const layout = await page.evaluate(() => {
    const element = (selector: string) => document.querySelector(selector)!;
    const rect = (selector: string) => element(selector).getBoundingClientRect();
    const brand = element(".masthead-brand");
    const header = element(".hymn-header");
    return {
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      headerOverflow: header.scrollWidth - header.clientWidth,
      brandOverflow: brand.scrollWidth - brand.clientWidth,
      bannerBottom: rect("#dedication-banner").bottom,
      play: rect("#play-toggle").toJSON(),
      lyricsTop: rect(".karaoke-words").top,
      leading: parseFloat(getComputedStyle(element(".karaoke-words")).lineHeight) /
        parseFloat(getComputedStyle(element(".karaoke-words")).fontSize),
    };
  });
  expect(layout.overflow).toBe(0);
  expect(layout.headerOverflow).toBe(0);
  expect(layout.brandOverflow).toBe(0);
  expect(layout.bannerBottom).toBeLessThan(layout.play.top);
  expect(layout.play.bottom).toBeLessThan(layout.lyricsTop);
  expect(layout.leading).toBeGreaterThanOrEqual(1.4);
});

test("highlighting a syllable never moves another word on the hymn sheet", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/yule.html?seed=2512&snow=0");
  await expect(page.locator(".syl").first()).toBeAttached();
  const moved = await page.evaluate(async () => {
    await document.fonts.ready;
    const picker = document.querySelector<HTMLSelectElement>("#carol")!;
    for (const option of Array.from(picker.options)) {
      picker.value = option.value;
      picker.dispatchEvent(new Event("change", { bubbles: true }));
      for (const line of Array.from(document.querySelectorAll(".hymn-words"))) {
        const syllables = Array.from(line.querySelectorAll(".syl"));
        const before = syllables.map((syl) => syl.getBoundingClientRect());
        for (const active of syllables) {
          active.classList.add("active");
          const shifted = syllables.some((syl, index) => {
            const { x, y } = syl.getBoundingClientRect();
            return x !== before[index].x || y !== before[index].y;
          });
          active.classList.remove("active");
          if (shifted) return { carol: option.value, line: line.textContent };
        }
      }
    }
    return null;
  });
  expect(moved).toBeNull();
});
