// #623's parser, stress marking, support and pseudocount, for both versions of #621.
import { aligned } from "./reference.mjs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { writeFileSync } from "node:fs";
import { generateWord } from "../../../src/index.ts";
import {
  formatRanking,
  onsetInventory,
  rankSequences,
  resyllabify,
  rootFromAligned,
  rootFromWord,
} from "../../corpus/sound-sequences.ts";

const trial = await import(pathToFileURL(resolve(process.argv[3], "src/index.ts")));
const raw = aligned.map(rootFromAligned);
const onsets = onsetInventory(raw);
const dictionary = raw.map((root) => resyllabify(root, onsets));
for (const [name, generate] of [
  ["control", generateWord],
  ["trial", trial.generateWord],
]) {
  const roots = Array.from({ length: 20000 }, (_, i) => {
    const seed = 2604000 + i;
    return resyllabify(rootFromWord(seed, generate({ seed })), onsets);
  });
  const ranked = rankSequences(dictionary, roots, 10);
  writeFileSync(
    "rank-" + name + ".md",
    [
      "# " + name + " · #618",
      "",
      "Seeds 2,604,000 through 2,623,999. Minimum count 10. See docs/sound-sequences.md.",
      "",
      ...formatRanking(ranked, 100),
      "",
    ].join("\n"),
  );
}
