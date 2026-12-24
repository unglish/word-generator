/** npm run fit:suffixes [-- --out FILE] */
import { writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { fitSuffixes, readSuffixReference, scoreSuffixes } from "./suffix-reference.js";

const { values } = parseArgs({ options: {
  out: { type: "string", default: "src/config/data/american/fitted-suffixes-v1.json" },
} });
const { source, digest, observations } = readSuffixReference();

console.log({ overall: scoreSuffixes(observations, () => false), fitted: scoreSuffixes(observations) });
const model = fitSuffixes(observations);
const rows = (counts: object) => Object.entries(counts).map(([key, row]) => `    ${JSON.stringify(key)}: ${JSON.stringify(row)}`);
await writeFile(values.out, `{
  "source": ${JSON.stringify(source)},
  "digest": ${JSON.stringify(digest)},
  "priorPerSuffix": ${model.priorPerSuffix},
  "totals": ${JSON.stringify(model.totals)},
  "contexts": {
${rows(model.contexts).join(",\n")}
  },
  "never": {
${rows(model.never!).join(",\n")}
  }
}
`);
