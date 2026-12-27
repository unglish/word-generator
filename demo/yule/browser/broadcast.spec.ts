import { test, expect } from "@playwright/test";
import { SCENES, parseYuleParams } from "../state.ts";

test("a shuffled draft opens as a private, silent card and a reply starts clean", async ({ page }) => {
  test.setTimeout(60000);
  const note = "Remember the sled?\nHere’s to a softer landing. ♥ & #1";
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: (text: string) => {
          document.body.dataset.copied = text;
        },
      },
    });
  });
  await page.goto("/yule.html");
  await page.locator("#spread-joy-btn").click();
  await page.locator("#recipient").fill("Morgan");
  await page.locator("#sender").fill("Ryan");
  await page.locator("#message").fill(note);
  await page.locator("#prompt-details summary").click();
  await page.locator("#use-suggestion").click();
  await expect(page.locator("#message")).not.toHaveValue(note);
  await page.locator("#undo-message").click();
  await page.locator("#prompt-details summary").click();
  await page.locator("#customize-details summary").click();
  const scene = page.locator("#locks button").first();
  await scene.click();
  await page.locator("#shuffle-all").click();
  await expect(scene).toHaveText("Maestro");
  await expect(scene).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#carol")).not.toHaveValue("deck");
  await expect(page.locator("#message")).toHaveValue(note);
  await page.locator("#preview-card").click();
  await expect(page.locator("#spread-joy")).toBeHidden();
  await expect(page.locator("#play-label")).toHaveText("Play carol");
  await page.getByRole("button", { name: "Back to editing" }).click();
  await expect(page.locator("#message")).toHaveValue(note);
  await page.locator("#copy-link").click();
  const link = new URL((await page.locator("body").getAttribute("data-copied"))!);
  expect(link.searchParams.has("message")).toBe(false);
  expect(parseYuleParams(link.hash).message).toEqual(note);
  expect(link.search).toBe("");
  await page.goto(link.href);
  await expect(page.locator("#spread-joy")).toBeHidden();
  await expect(page.locator("#personal-note")).toHaveText(note);
  await page.reload();
  await expect(page.locator("#spread-joy")).toBeHidden();
  await expect(page.locator("#scene-picker")).toBeHidden();
  await expect(page.locator("#personal-note")).toHaveText(note);
  await expect(page.locator("#dedication-banner bdi")).toHaveText("Morgan");
  await expect(page.locator("#signed")).toHaveText("With warmth, Ryan");
  await expect(page.locator("#play-toggle")).toBeInViewport({ ratio: 1 });
  await page.getByRole("button", { name: "Make your own" }).click();
  await expect(page.locator("#spread-joy")).toBeVisible();
  for (const field of ["message", "sender", "recipient"])
    await expect(page.locator("#" + field)).toHaveValue("");
  await page.goBack();
  await expect(page.locator("#personal-note")).toHaveText(note);
});

test("all five channels have three distinct drawings, with a static first drawing for reduced motion", async ({
  page,
}) => {
  test.setTimeout(60000);
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (entry) => {
    if (entry.type() === "error" && entry.text().includes("attribute d")) errors.push(entry.text());
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/yule.html?write=1&to=Morgan");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  for (const name of SCENES) {
    await page.locator("#scene-picker").getByRole("button", { name, exact: true }).press("Enter");
    await expect(page.locator("#spread-joy #scene-picker [aria-pressed=\"true\"]")).toHaveText(name);
    const samples = await page.locator("#scenery").evaluate((art) => {
      const frames = Array.from(art.children);
      const layers = Array.from(frames[0].children, (layer) => layer.getAttribute("class"));
      const animations = art
        .getAnimations({ subtree: true })
        .filter((a) => a instanceof CSSAnimation && a.animationName === "cel-cycle");
      animations.forEach((a) => a.pause());
      return layers.map((layer) => {
        const drawings = frames.map((f) => f.querySelector("." + layer)!);
        // The previous stagger left every layer blank just before the hand-off.
        const visible = [0, 234.9999, 235, 469.9999, 470, 704.9999, 705].map((time) => {
          animations.forEach((a) => (a.currentTime = time));
          return drawings.flatMap((d, i) => (getComputedStyle(d).opacity === "1" ? [i] : []));
        });
        return { visible, count: new Set(drawings.map((d) => d.innerHTML)).size };
      });
    });
    expect(samples.length).toBeGreaterThanOrEqual(4);
    for (const sample of samples) {
      expect(sample.count).toBe(3);
      expect(sample.visible).toEqual([[0], [0], [1], [1], [2], [2], [0]]);
    }
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator("#scenery .cel:nth-child(2)")).toBeHidden();
  await expect(page.locator("#scenery .cel:first-child svg").first()).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(page.locator("#cinema-world")).not.toHaveClass(/mobile/);
  expect(errors).toEqual([]);
});

test("choosing a ready-made card preserves the draft locally and only shares the chosen greeting", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/yule.html?to=Morgan&from=Ryan");
  await page.locator("#spread-joy-btn").click();
  await page.locator("#message").fill("Unsent draft");
  await page.locator("#ready-made").click();
  await page.locator("#year-tone").selectOption("hard");
  await page.locator("#wish-tone").selectOption("together");
  await expect(page.locator("#dedication-preview")).toContainText("heavy days");
  await page.locator("#shuffle-all").click();
  await page.locator("#preview-card").click();
  const url = new URL(page.url());
  expect(url.search).toBe("");
  expect(parseYuleParams(url.hash)).toMatchObject({ preset: true, year: "hard", wish: "together" });
  expect(parseYuleParams(url.hash).message).toBeUndefined();
  await expect(page.locator("#personal-note")).toContainText("fuller tables");
  await expect(page.locator("#play-toggle")).toBeInViewport({ ratio: 1 });
  await page.locator("#spread-joy-btn").click();
  await page.locator("#write-note").click();
  await expect(page.locator("#message")).toHaveValue("Unsent draft");
  await page.goto(url.href);
  await expect(page.locator("#personal-note")).toContainText("heavy days");
  await expect(page.locator("#personal-note")).toContainText("more time together.");
});

test("the snowy landscape reaches both edges and the TV glass shows through the choir", async ({
  page,
}) => {
  await page.goto("/yule.html?to=Morgan");
  const screen = page.locator("#head canvas");
  await expect(screen).toBeAttached({ timeout: 30000 });
  const transparent = await screen.evaluate((el: HTMLCanvasElement) => {
    const gl = el.getContext("webgl2");
    return (
      gl?.getContextAttributes()?.alpha &&
      getComputedStyle(el.parentElement!).backgroundColor === "rgba(0, 0, 0, 0)"
    );
  });
  expect(transparent).toBe(true);
  for (const [width, height] of [
    [390, 844],
    [1224, 840],
    [1800, 804],
    [960, 800],
    [720, 860],
  ]) {
    await page.setViewportSize({ width, height });
    await expect
      .poll(() =>
        page.evaluate(() => {
          const world = document.querySelector("#cinema-world")!.getBoundingClientRect();
          const landscape = [".waves", ".bankfront"].map((s) =>
            document.querySelector("#scenery .cel:first-child " + s + " path")!.getBoundingClientRect(),
          );
          return (
            world.left === 0 &&
            world.right === document.documentElement.clientWidth &&
            landscape[1].bottom >= world.bottom &&
            landscape.every((bounds) => bounds.left <= 1 && bounds.right >= world.right - 1)
          );
        }),
      )
      .toBe(true);
  }
});
