/** npm run fit:stacked-suffixes [-- --out FILE]. Generates 800,000 words, which takes a few minutes. */
import { readFile, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { englishConfig } from "../../src/index.js";
import { lexiconReference } from "../../src/config/data/american/lexicon-reference.js";
import { readMappedRoots } from "./inflection-reference.js";
import { balanceSuffixes, countStackedSuffixes } from "./stacked-suffixes.js";

const { values } = parseArgs({ options: {
  out: { type: "string", default: "src/config/data/american/stacked-suffixes-v1.json" },
} });
const measured: Readonly<Record<string, number>> = lexiconReference.affixFrequencies;
const frequencies = Object.fromEntries(englishConfig.morphology!.suffixes.map(({ written }) => written)
  .filter(written => Object.hasOwn(measured, written)).sort().map(written => [written, measured[written]]));
const words = (await readFile(new URL("../../data/cmu/ordinary/spellings.txt", import.meta.url), "utf8")).trim().split("\n");
const counts = countStackedSuffixes(words, readMappedRoots().roots, frequencies);

await writeFile(values.out, `${JSON.stringify({ ...counts, balance: balanceSuffixes(counts, frequencies) }, null, 2)}\n`);
