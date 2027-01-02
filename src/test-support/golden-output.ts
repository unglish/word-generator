/**
 * A few recorded words of each variety of English. A change to how any stage draws
 * or weighs its choices changes them: if that is meant, run `npm run golden:update`
 * and review the diff.
 */
import { britishEnglishConfig } from "../config/british-english.js";
import { createGenerator, createSeededRng, englishConfig, type LanguageConfig } from "../index.js";

export const GOLDEN_VARIETIES = [
  { name: "American English", config: englishConfig, fixture: new URL("../core/golden-output.joint-rime-onset.json", import.meta.url) },
  { name: "British English", config: britishEnglishConfig, fixture: new URL("../core/golden-output.british-english.json", import.meta.url) },
] as const;

const CASES = [{ name: "lexicon, morphology", seed: 3, morphology: true }, { name: "lexicon, bare", seed: 4, morphology: false }];
const WORDS_PER_CASE = 40;

/** The fixture's text, with one word a line so that its diffs read word by word. */
export function captureGoldenOutput(config: LanguageConfig): string {
  const { generateWord } = createGenerator(config);
  const cases = CASES.map(({ name, seed, morphology }) => {
    const rand = createSeededRng(seed);
    const words = Array.from({ length: WORDS_PER_CASE }, () => {
      const { written: { clean, hyphenated }, pronunciation } = generateWord({ rand, morphology });
      return `        ${JSON.stringify({ clean, hyphenated, pronunciation })}`;
    });
    return `    {${JSON.stringify({ name, seed, morphology }).slice(1, -1)},\n      "words": [\n${words.join(",\n")}\n      ]\n    }`;
  });
  return `{\n  "regenerate": "npm run golden:update",\n  "wordsPerCase": ${WORDS_PER_CASE},\n  "cases": [\n${cases.join(",\n")}\n  ]\n}\n`;
}
