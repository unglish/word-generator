import { expect, test, type Page } from "@playwright/test";

const recipient = "W".repeat(40);

async function bounds(page: Page, selector: string) {
  return page.locator(selector).evaluate((el) => {
    const { top, bottom, left, right, height } = el.getBoundingClientRect();
    return { top, bottom, left, right, height };
  });
}

for (const [width, height] of [
  [812, 375],
  [640, 400],
]) {
  test(`short landscape keeps the choir, lyrics and controls in view at ${width}×${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/yule.html");
    await expect(page.locator("#status")).toContainText("Deck the Halls");
    // Sample each layout synchronously without scheduling audio.
    const { idle, countIn, singing } = await page.evaluate(() => {
      const rect = (selector: string) => {
        const { top, bottom, left, right, height } = document
          .querySelector(selector)!
          .getBoundingClientRect();
        return { top, bottom, left, right, height };
      };
      const idle = {
        stage: rect(".hero-stage"),
        play: rect("#play-toggle"),
        tube: rect("#tube"),
        banner: rect(".dedication-banner"),
        share: rect("#spread-joy-btn"),
        status: rect("#status"),
        words: rect(".karaoke-words"),
      };
      const root = document.querySelector("#karaoke-root")!;
      document.querySelector("#hero-stage")!.classList.add("playing");
      root.setAttribute("data-mode", "countin");
      document.querySelector(".karaoke-countin")!.textContent = "4";
      document.querySelector("#status")!.textContent = "";
      document.querySelector("#play-toggle")!.setAttribute("data-playing", "");
      document.querySelector("#play-label")!.textContent = "Stop";
      document.querySelector("#karaoke-ball")!.append(document.querySelector("#play-disc")!);
      const countIn = {
        stop: rect("#play-toggle"),
        choir: rect("#head"),
        beats: rect(".karaoke-countin"),
        ball: rect(".karaoke-ball"),
        words: rect(".karaoke-words"),
        strip: rect(".karaoke-stage-line"),
      };
      root.setAttribute("data-mode", "singing");
      document.querySelector("#status")!.textContent = "No. 8 · Rudolph the Red-Nosed Reindeer";
      document.querySelector("#transport-time")!.textContent = "0:02 / 2:34";
      const singing = { play: rect("#play-toggle"), time: rect("#transport-time") };
      return { idle, countIn, singing };
    });

    expect(idle.stage.height).toBeGreaterThan(0);
    expect(idle.play.left).toBeGreaterThan(idle.tube.right);
    expect(idle.share.bottom).toBeLessThan(idle.play.top);
    for (const button of [idle.play, idle.share, countIn.stop]) {
      expect(button.height).toBeGreaterThanOrEqual(44);
      expect(button.left).toBeGreaterThanOrEqual(0);
      expect(button.right).toBeLessThanOrEqual(width);
      expect(button.bottom).toBeLessThanOrEqual(height);
    }
    expect(idle.words.height).toBe(0);
    expect(idle.status.top).toBeGreaterThanOrEqual(idle.share.bottom);
    expect(idle.banner.left).toBeGreaterThan(idle.play.right);
    expect(idle.banner.top).toBeGreaterThan(idle.share.bottom);
    expect(idle.status.bottom).toBeLessThanOrEqual(height);
    const { choir, beats, strip, words } = countIn;
    expect(choir.height).toBeGreaterThan(0);
    expect(choir.bottom).toBeGreaterThan(words.top);
    expect(choir.top).toBeLessThan(words.top);
    expect(beats.top).toBeGreaterThanOrEqual(words.bottom);
    expect(beats.bottom).toBeLessThan(idle.tube.bottom);
    expect(beats.left).toBeCloseTo(strip.left, 0);
    expect(beats.right).toBeLessThan(strip.left + (strip.right - strip.left) * 0.1);
    expect(strip.left).toBeGreaterThan(idle.tube.left);
    expect(strip.right).toBeLessThan(idle.tube.right);
    expect(words.bottom).toBeLessThan(idle.tube.bottom);
    await expect(page.locator(".karaoke-next")).toHaveCount(0);
    expect(singing.play).toEqual(countIn.stop);
    expect(singing.time.left).toBeGreaterThan(words.right);
    expect(singing.time.bottom).toBeLessThanOrEqual(height);
  });
}

test("the card and credits fit the visible phone screen through rotation and toolbar changes", async ({ page }) => {
  await page.goto("/yule.html?to=Morgan&from=Ryan");
  await expect(page.locator("#status")).toContainText("Deck the Halls");
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator("meta[name=\"theme-color\"]")).toHaveAttribute("content", "#000000");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(0, 0, 0)");
  await expect(page.locator("#cinema-world")).toHaveCSS("background-color", "rgb(0, 0, 0)");
  await expect(page.locator("footer")).toHaveCSS("background-color", "rgb(255, 255, 255)");
  for (const [width, height, top, bottom, side] of [
    [390, 664, 0, 0, 0],
    [390, 844, 47, 34, 0],
    [844, 390, 0, 21, 47],
    [320, 568, 0, 0, 0],
    [393, 710, 0, 0, 0],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(({ top, bottom, side }) => {
      const style = document.body.style;
      style.setProperty("--inset-top", top + "px");
      style.setProperty("--inset-bottom", bottom + "px");
      style.setProperty("--inset-left", side + "px");
      style.setProperty("--inset-right", side + "px");
    }, { top, bottom, side });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight)).toBe(height);
    const share = await bounds(page, "#spread-joy-btn");
    expect(share.top).toBeGreaterThanOrEqual(top);
    expect(share.right).toBeLessThanOrEqual(width - side);
    const credits = await bounds(page, "footer a:first-child");
    expect(credits.bottom).toBeLessThanOrEqual(height - bottom);
    expect((await bounds(page, "#status")).bottom).toBeLessThanOrEqual(credits.top);
    await expect(page.locator("#play-toggle")).toBeInViewport({ ratio: 1 });
    await expect(page.locator("#signed")).toBeInViewport({ ratio: 1 });
  }
});

test("only the open editor needs page scrolling on a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 548 });
  await page.goto("/yule.html?to=Morgan&from=Ryan");
  const scrollRange = () => page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  await expect.poll(scrollRange).toBe(0);
  await page.locator("#spread-joy-btn").click();
  await expect.poll(scrollRange).toBeGreaterThan(0);
  await page.locator("#customize-details summary").click();
  await page.locator("#preview-card").click();
  await expect.poll(scrollRange).toBe(0);
  await page.locator("#spread-joy-btn").click();
  await page.locator("#close-editor").click();
  await expect.poll(scrollRange).toBe(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

for (const width of [320, 375]) {
  test(`all 40 letters and both stars fit inside the masthead at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 812 });
    await page.goto(`/yule.html?to=${recipient}`);
    const banner = page.locator("#dedication-banner");
    await expect(banner.locator("bdi")).toHaveText(recipient);
    await expect(banner.locator(".ded-ornament")).toHaveText(["✶", "✶"]);
    for (const star of await banner.locator(".ded-ornament").all()) {
      await expect(star).toBeInViewport({ ratio: 1 });
    }
    const header = await bounds(page, ".masthead");
    const lines = await banner.evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return Array.from(range.getClientRects(), ({ left, right }) => ({ left, right }));
    });
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) {
      expect(line.left).toBeGreaterThanOrEqual(Math.max(0, header.left));
      expect(line.right).toBeLessThanOrEqual(Math.min(width, header.right));
    }
    await expect(page.locator("#play-toggle")).toBeInViewport({ ratio: 1 });
  });
}

for (const [width, height] of [
  [640, 400],
  [320, 568],
]) {
  test(`long dedication scrolls independently of the controls at ${width}×${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    const sender = "W".repeat(32);
    await page.goto(`/yule.html?to=${recipient}&from=${sender}&year=hard&wish=together`);
    await expect(page.locator("#status")).toContainText("Deck the Halls");
    await page.evaluate(() => {
      document.querySelector("#hero-stage")!.classList.add("playing");
      document
        .querySelector("#karaoke-root")!
        .setAttribute("data-mode", "prelude");
      document.querySelector("#play-toggle")!.setAttribute("data-playing", "");
      document.querySelector("#play-label")!.textContent = "Stop";
      document
        .querySelector("#prelude-cue")!
        .append(document.querySelector("#play-disc")!);
      for (const part of ["body", "sig"]) {
        const preview = document.querySelector(`#dedication-preview-${part}`)!;
        const target = document.querySelector(`.karaoke-dedication-${part}`)!;
        target.replaceChildren(
          ...Array.from(preview.childNodes, (node) => node.cloneNode(true)),
        );
        target.removeAttribute("hidden");
      }
      document.querySelector("#skip-prelude")!.removeAttribute("hidden");
    });
    const body = page.locator(".karaoke-dedication-body");
    await expect(body).toHaveCSS("font-family", /Loose End Text/);
    await expect(body).toBeInViewport({ ratio: 1 });
    const choir = await bounds(page, "#head");
    expect(choir.height).toBeGreaterThan(0);
    const text = await bounds(page, ".karaoke-dedication-body");
    expect(choir.bottom <= text.top || choir.right <= text.left).toBe(true);
    const skip = await bounds(page, "#skip-prelude");
    expect(
      await body.evaluate((el) => {
        el.scrollTop = el.scrollHeight;
        return el.scrollTop;
      }),
    ).toBeGreaterThan(0);
    expect((await bounds(page, "#skip-prelude")).top).toBe(skip.top);
    await expect(page.locator("#skip-prelude")).toBeInViewport({ ratio: 1 });
    await expect(page.locator("#play-toggle")).toBeInViewport({ ratio: 1 });
  });
}

test("portrait tablets keep the illustrated name close to the snow and the signature in view", async ({ page }) => {
  await page.goto("/yule.html?to=Morgan&from=Ryan");
  await expect(page.locator("#status")).toContainText("Deck the Halls");
  for (const [width, height] of [[640, 800], [768, 1024], [820, 1180], [1024, 1366]]) {
    await page.setViewportSize({ width, height });
    const set = await bounds(page, "#broadcast-set");
    const art = await bounds(page, ".dedication-art");
    expect(art.top - set.bottom).toBeGreaterThanOrEqual(0);
    expect(art.top - set.bottom).toBeLessThanOrEqual(48);
    await expect(page.locator("#signed")).toBeInViewport({ ratio: 1 });
    await expect(page.locator("#status")).toBeInViewport({ ratio: 1 });
    await expect.poll(async () => {
      const glass = await bounds(page, "#tube");
      return (glass.right - glass.left) / glass.height;
    }).toBeCloseTo(4 / 3, 2);
  }
});

test("desktop places the taller TV on the left and the dedication midway down the right third", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/yule.html?to=Morgan");
  await expect(page.locator("#status")).toContainText("Deck the Halls");
  await expect(page.locator("#dedication-banner bdi")).toHaveText("Morgan");
  const banner = await bounds(page, ".dedication-banner");
  const tube = await bounds(page, "#tube");
  const cabinet = await bounds(page, "#scenery .cel:first-child .cabinet rect:first-of-type");
  const dedication = await bounds(page, ".card-paper");
  expect(banner.left).toBeGreaterThan(cabinet.right);
  expect((dedication.top + dedication.bottom) / 2).toBeCloseTo(900 / 2, 0);
  expect(banner.bottom).toBeGreaterThan(tube.top);
  expect((cabinet.left + cabinet.right) / 2).toBeCloseTo(1440 * 0.35, -1);
  expect((tube.right - tube.left) / tube.height).toBeCloseTo(4 / 3, 2);
  expect(tube.height).toBeGreaterThan(900 * 0.44);
  expect(tube.bottom).toBeLessThan(cabinet.bottom);
  expect((await bounds(page, "#status")).top).toBeGreaterThan(
    (await bounds(page, "#spread-joy-btn")).bottom,
  );
  await expect(page.locator("#status")).toBeInViewport({ ratio: 1 });
});
