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
        shuffle: rect("#shuffle-all"),
        banner: rect(".dedication-banner"),
        share: rect("#spread-joy-btn"),
        status: rect("#status"),
        words: rect(".karaoke-words"),
      };
      const root = document.querySelector("#karaoke-root")!;
      root.setAttribute("data-mode", "countin");
      document.querySelector(".karaoke-countin")!.textContent = "1 2 3 4";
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
        next: rect(".karaoke-next"),
      };
      root.setAttribute("data-mode", "singing");
      document.querySelector("#status")!.textContent = "No. 8 · Rudolph the Red-Nosed Reindeer";
      document.querySelector("#transport-time")!.textContent = "0:02 / 2:34";
      const singing = { play: rect("#play-toggle"), time: rect("#transport-time") };
      return { idle, countIn, singing };
    });

    expect(idle.stage.height).toBe(height);
    expect(idle.banner.bottom).toBeLessThanOrEqual(idle.shuffle.bottom);
    for (const button of [idle.play, idle.shuffle, idle.share, countIn.stop]) {
      expect(button.height).toBeGreaterThanOrEqual(44);
      expect(button.left).toBeGreaterThanOrEqual(0);
      expect(button.right).toBeLessThanOrEqual(width);
      expect(button.bottom).toBeLessThanOrEqual(height);
    }
    expect((idle.play.left + idle.play.right) / 2).toBeCloseTo(width / 2);
    expect(idle.play.bottom).toBeLessThan(idle.words.top);
    expect(idle.status.top).toBeGreaterThanOrEqual(idle.share.bottom);
    expect(idle.status.bottom).toBeLessThanOrEqual(height);
    const { choir, beats, ball, words, next } = countIn;
    // The singers occupy roughly the upper three quarters of the camera frame.
    expect(choir.height).toBeGreaterThan(0);
    expect(choir.top + 0.75 * choir.height).toBeLessThan(beats.top);
    expect(beats.bottom).toBeLessThan(ball.top);
    expect(ball.bottom).toBeLessThan(words.bottom);
    expect(words.bottom).toBeLessThanOrEqual(next.top);
    expect(next.bottom).toBeLessThan(countIn.stop.top);
    expect(singing.play).toEqual(countIn.stop);
    expect(singing.time.bottom).toBeLessThanOrEqual(height);
  });
}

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
    expect(choir.top + 0.75 * choir.height).toBeLessThan(
      (await bounds(page, ".karaoke-dedication-body")).top,
    );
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

test("desktop keeps the dedication and status on their own rows", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/yule.html?to=Morgan");
  await expect(page.locator("#status")).toContainText("Deck the Halls");
  await expect(page.locator("#dedication-banner bdi")).toHaveText("Morgan");
  expect((await bounds(page, ".dedication-banner")).top).toBeGreaterThan(
    (await bounds(page, "#shuffle-all")).bottom,
  );
  expect((await bounds(page, "#status")).top).toBeGreaterThan(
    (await bounds(page, "#spread-joy-btn")).bottom,
  );
  await expect(page.locator("#status")).toBeInViewport({ ratio: 1 });
});
