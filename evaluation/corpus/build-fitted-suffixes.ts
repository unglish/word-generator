/** npm run fit:suffixes [-- --out FILE] */
import { writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { fitSuffixes, formatSuffixes, readSuffixReference, scoreSuffixes } from "./suffix-reference.js";

const { values } = parseArgs({ options: {
  out: { type: "string", default: "src/config/data/american/fitted-suffixes-v1.json" },
} });
const { source, digest, observations } = readSuffixReference();

console.log({ overall: scoreSuffixes(observations, () => false), fitted: scoreSuffixes(observations) });
await writeFile(values.out, formatSuffixes({ source, digest }, fitSuffixes(observations)));
