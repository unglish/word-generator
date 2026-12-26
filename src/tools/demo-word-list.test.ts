import { afterEach, describe, expect, it, vi } from "vitest";

import { createLexicon } from "../../demo/grammar/index.js";
import { createWordList, lexiconInSteps } from "../../demo/wordList.js";
import * as generator from "../index.js";

type Lexicon = ReturnType<typeof createLexicon>;

const STEP_MS = 16;
const MOST_WORDS_PER_QUESTION = 4;

/** The real generator, with a count of its words and a clock that moves 1 ms for each one. */
function countingGenerator() {
  const count = { words: 0 };
  vi.spyOn(performance, "now").mockImplementation(() => count.words);
  return {
    count,
    generator: {
      englishConfig: { ...generator.englishConfig },
      createGenerator: (config: generator.LanguageConfig) => {
        const { generateWord } = generator.createGenerator(config);
        return {
          generateWord: (options: Parameters<typeof generator.generateWord>[0]) => {
            count.words++;
            return generateWord(options);
          },
        };
      },
    },
  };
}

/** Resolves when `list` has handed a list to `count` cards. */
const cards = (list: ReturnType<typeof createWordList>, count: number) =>
  Promise.all(Array.from({ length: count }, () => new Promise<Lexicon>(resolve => { list.use(resolve); })));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("lexiconInSteps", () => {
  it.each(["some", "few"])("coins the list createLexicon makes, a few words at a time (%s suffixes)", suffixes => {
    const { count, generator: counting } = countingGenerator();
    for (let seed = 1; seed <= 5; seed++) {
      count.words = 0;
      const whole = createLexicon({ seed, suffixes, generator: counting });
      const wordsForWhole = count.words;

      count.words = 0;
      const steps = lexiconInSteps({ seed, suffixes, generator: counting }, STEP_MS);
      const wordsPerStep: number[] = [];
      let step;
      do {
        const before = count.words;
        step = steps.next();
        wordsPerStep.push(count.words - before);
      } while (!step.done);

      expect(step.value).toEqual(whole);
      expect(JSON.stringify(step.value)).toBe(JSON.stringify(whole));
      expect(count.words, "no word is coined twice").toBe(wordsForWhole);
      expect(Math.max(...wordsPerStep)).toBeLessThanOrEqual(STEP_MS + MOST_WORDS_PER_QUESTION);
    }
  });

  it("fails like createLexicon when no word passes", () => {
    const options = { seed: 1, generator, accept: () => false };
    const run = () => { for (const step of lexiconInSteps(options)) void step; };
    expect(run).toThrow(/^Found no noun that passes after 600 tries/);
    expect(() => createLexicon(options)).toThrow(/^Found no noun that passes after 600 tries/);
  });
});

describe("createWordList", () => {
  it("makes one list for all cards", async () => {
    const getOptions = vi.fn(() => ({ seed: 1, generator }));
    const list = createWordList(getOptions);
    const [first, second] = await cards(list, 2);
    const [later] = await cards(list, 1);
    expect(second).toBe(first);
    expect(later).toBe(first);
    expect(getOptions).toHaveBeenCalledTimes(1);
  });

  it("gives waiting cards the newest list, once", async () => {
    let seed = 0;
    const list = createWordList(() => ({ seed: ++seed, generator }));
    const card = vi.fn();
    list.use(card);
    list.use(card);
    const waiting = cards(list, 1);
    for (let i = 0; i < 10; i++) void list.renew();
    const [lexicon] = await waiting;
    expect(lexicon.seed).toBe(11);
    expect(card.mock.calls).toEqual([[lexicon]]);
  });

  it("reports a failure once and starts again at the next use", async () => {
    const reportError = vi.fn();
    vi.stubGlobal("reportError", reportError);
    let accept = () => false;
    const list = createWordList(() => ({ seed: 1, generator, accept }));
    const card = vi.fn();
    list.use(card);
    await vi.waitFor(() => expect(reportError).toHaveBeenCalled(), { timeout: 30_000 });
    expect(reportError.mock.calls).toEqual([[expect.objectContaining({ message: expect.stringMatching(/^Found no noun/) })]]);

    accept = () => true;
    const [lexicon] = await cards(list, 1);
    expect(lexicon.seed).toBe(1);
    expect(card).not.toHaveBeenCalled();
  });
});
