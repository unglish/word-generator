// The shipped pair bigram and trigram against the scratch recursive reference on 20,000 default-generator roots.
//   REPO=$PWD bun reference-check.ts ALIGNED.jsonl
import { buildNgram, readAligned } from "./ngram.ts";
import { createSeededRng, fallback, rootOf, soundsOf, spell, writers } from "./common.ts";
const aligned = readAligned(process.argv[2]);
const ref = { bigram: buildNgram(aligned, 2, fallback), trigram: buildNgram(aligned, 3, fallback) };
const mismatch: Record<string, number> = { bigram: 0, trigram: 0 }; const examples: string[] = [];
for (let seed = 0; seed < 20000; seed++) {
  const root = rootOf(seed);
  for (const name of ["bigram", "trigram"] as const) {
    const shipped = spell(writers[name], root, seed).spelling.current().units.map((u: any) => u.selected).join("|");
    const scratch = ref[name](soundsOf(root), createSeededRng(seed)).join("|");
    if (shipped !== scratch) { mismatch[name]++; if (examples.length < 5) examples.push(`${name} ${seed} ${shipped} ${scratch}`); }
  }
}
console.log({ roots: 20000, mismatch, examples });
