import { test as base, expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import { generateWord } from "../../src/index.js";
import type { Word } from "../../src/types.js";

const test = base.extend({
  page: async ({ page }, use) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("/index.html");
    await use(page);
    expect(errors).toEqual([]);
  },
});

async function openTab(page: Page, name: string) {
  await page.locator(".tab-bar").getByRole("button", { name, exact: true }).click();
}

function debugTabWord(seed: number): Word {
  return generateWord({ seed, trace: true, morphology: true });
}

function traceOf(word: Word) {
  if (!word.trace) throw new Error("A traced word has a trace.");
  return word.trace;
}

function readInspector(page: Page) {
  return page.evaluate(() => {
    const all = (selector: string) => Array.from(document.querySelectorAll<HTMLElement>(selector));
    const texts = (selector: string) => all(selector).map((element) => element.textContent);
    return {
      status: document.querySelector("#debug-status")?.textContent,
      letters: all("#debug-word .debug-char").map((element) => ({
        text: element.textContent ?? "",
        selection: element.dataset.gs === undefined ? null : Number(element.dataset.gs),
      })),
      graphemes: texts("#debug-grapheme-layer .debug-token"),
      phonemes: texts("#debug-phoneme-layer .debug-token"),
      graphemeRows: texts("#debug-trace-graphemes .debug-trace-row"),
      stageRows: texts("#debug-trace-stages .debug-trace-row"),
    };
  });
}

type Letter = Awaited<ReturnType<typeof readInspector>>["letters"][number];

function lettersLinkedToEachChoice(letters: Letter[], choices: number): string[] {
  return Array.from({ length: choices }, (_, index) =>
    letters.filter((letter) => letter.selection === index).map((letter) => letter.text).join(""));
}

async function expectInspected(page: Page, seed: number, word: Word) {
  const trace = traceOf(word);
  const written = word.written.clean;
  await expect(page.locator("#debug-status")).toHaveText(`Generated "${written}" with seed ${seed}.`);
  const shown = await readInspector(page);

  expect(shown.letters.map((letter) => letter.text).join("")).toBe(written);
  expect(shown.graphemes).toEqual(trace.graphemeSelections.map((choice) => choice.emitted || "[empty]"));
  expect(shown.phonemes).toEqual(trace.graphemeSelections.map((choice) => `/${choice.phoneme}/`));
  expect(shown.graphemeRows).toHaveLength(trace.graphemeSelections.length);
  expect(shown.stageRows).toHaveLength(trace.stages.length);
  return shown;
}

test("Text shows a word, a haiku, a slogan, a sentence and a paragraph", async ({ page }) => {
  await expect(page.locator("#content-text")).toBeVisible();
  for (const id of ["single-written", "single-ipa", "haiku-written", "haiku-ipa", "slogan-text", "sentence-text"]) {
    await expect(page.locator(`#${id}`)).toHaveText(/\p{L}/u);
  }
  await expect(page.locator("#paragraph-text p")).toHaveText([/\p{L}/u, /\p{L}/u]);
  await expect(page.locator("#paragraph-stats")).toHaveText(/^[1-9]\d* invented words/);
});

test("Lexicon shows a wall of words and a round of the game", async ({ page }) => {
  await openTab(page, "Lexicon");
  await expect(page.locator("#content-lexicon")).toBeVisible();
  await expect(page.locator("#word-wall .word-pill")).toHaveCount(200);
  await expect(page.locator("#word-wall .word-pill").first()).toHaveText(/\p{L}/u);
  await expect(page.locator("#wall-legend .word-pill")).toHaveCount(4);
  await expect(page.locator("#game-words")).toContainText("Round 1");
});

test("Stats charts a sample of words", async ({ page }) => {
  await openTab(page, "Stats");
  await expect(page.locator("#content-stats")).toBeVisible();
  const quickSample = 1000;
  await page.locator("#stats-sample-size").fill(String(quickSample));
  await page.locator("#refresh-stats").click();
  await expect(page.locator("#stats-status")).toHaveText(`${quickSample.toLocaleString("en-US")} words generated.`);
  await expect(page.locator("#stats-letter-r")).toHaveText(/\d/);
  for (const chart of ["letter", "bigram", "trigram", "phoneme", "length", "phoneme-length"]) {
    await expect(page.locator(`#stats-${chart}-chart`)).toHaveText(/\d/);
  }
});

test("Debug shows a traced word, selects its sounds and copies a report", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const word = debugTabWord(42);
  await openTab(page, "Debug");
  await expect(page.locator("#content-debug")).toBeVisible();
  const shown = await expectInspected(page, 42, word);
  expect(shown.graphemes.length).toBeGreaterThan(0);
  expect(shown.stageRows.length).toBeGreaterThan(0);

  const selection = page.locator("#debug-selection");
  await expect(selection).toHaveText("No graphemes/phonemes selected.");
  const [choice] = traceOf(word).graphemeSelections;
  await page.locator("#debug-grapheme-layer .debug-token").first().click();
  await expect(selection).toContainText(`grapheme #0: "${choice.emitted}" /${choice.phoneme}/`);
  await page.locator("#debug-phoneme-layer .debug-token").first().click();
  await expect(selection).toContainText(`phoneme #0: /${choice.phoneme}/`);

  await page.getByRole("button", { name: /^Copy Report/ }).click();
  await expect(page.locator("#debug-status")).toHaveText("Copied Markdown + JSON report to clipboard.");
  const report = await page.evaluate(() => navigator.clipboard.readText());
  expect(report).toContain(`- Word: **${word.written.clean}**`);
  expect(report).toContain(`"written": "${word.written.clean}"`);
});

test("Debug follows 40 seeds and links only the letters a root choice wrote", async ({ page }) => {
  await openTab(page, "Debug");
  await expect(page.locator("#morph-toggle")).toBeChecked();
  let affixed = 0;
  let unchangedRoots = 0;
  for (let seed = 43; seed <= 82; seed++) {
    await page.getByRole("button", { name: "Seed +1" }).click();
    const word = debugTabWord(seed);
    const { graphemeSelections, morphology } = traceOf(word);
    const spelled = graphemeSelections.map(({ emitted }) => emitted).join("");
    const { letters } = await expectInspected(page, seed, word);

    const parts = morphology?.parts ?? [{ role: "root", text: word.written.clean }];
    if (parts.some((part) => part.role !== "root" && part.text)) affixed++;
    let start = 0;
    for (const { role, text } of parts) {
      const own = letters.slice(start, start + text.length);
      start += text.length;
      if (role !== "root") {
        expect(own.map((letter) => letter.selection), `${role} letters of seed ${seed}`).toEqual(own.map(() => null));
      } else if (text === spelled) {
        unchangedRoots++;
        expect(lettersLinkedToEachChoice(own, graphemeSelections.length), `root letters of seed ${seed}`)
          .toEqual(graphemeSelections.map((choice) => choice.emitted));
      }
    }
  }
  expect(affixed).toBeGreaterThan(0);
  expect(unchangedRoots).toBeGreaterThan(0);
});
