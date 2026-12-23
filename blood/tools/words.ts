/**
 * Prints words from the TypeScript library in the format of the Blood port's CLI, so the two can be compared line by line:
 * `node blood/tools/words.ts <dist/index.js> <first seed> <count> <root syllables, 0 to draw> <affixes: 0 or 1>`.
 */
import { pathToFileURL } from "node:url";

const [path, first, count, syllables, morphology] = process.argv.slice(2);
const { createGenerator, englishConfig } = await import(pathToFileURL(path).href);
const generator = createGenerator(englishConfig);
const lines: string[] = [];
for (let seed = Number(first); seed < Number(first) + Number(count); seed++) {
  const word = generator.generateWord({
    seed, morphology: morphology === "1", ...(syllables === "0" ? {} : { syllableCount: Number(syllables) }),
  });
  lines.push(`${word.written.clean} ${word.written.hyphenated} ${word.pronunciation}`);
}
process.stdout.write(`${lines.join("\n")}\n`);
