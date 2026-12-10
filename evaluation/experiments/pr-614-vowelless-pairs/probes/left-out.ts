// The roots the fit leaves out, with the rule clause and each offending pair, from the checkout's own rule.
//   REPO=<checkout> bun left-out.ts aligned.jsonl > left-out.tsv
import { readFileSync } from "node:fs";
const R = process.env.REPO!;
const { isReadByLetterNames, hasNoVowelLetter, spellsVowelWithoutVowelLetter, isLeftOutOfFit } = await import(`${R}/evaluation/corpus/writer-fit.ts`);
const show = (p: any) => `${p.letters}=/${p.sounds.map((s: any) => s.sound).join(" ")}/`;
const rows = ["spelling\tclause\toffending pairs\talignment"];
let n = 0;
for (const line of readFileSync(process.argv[2], "utf8").split("\n")) {
  if (!line) continue;
  const r = JSON.parse(line);
  if (!isLeftOutOfFit(r)) continue;
  n++;
  const letterNames = isReadByLetterNames(r) || hasNoVowelLetter(r.spelling);
  const off = r.pairs.filter(spellsVowelWithoutVowelLetter);
  rows.push([r.spelling, letterNames ? "letter-name (already left out)" : "vowelless pair (new)", off.map(show).join(", "), r.pairs.map(show).join(" ")].join("\t"));
}
console.log(rows.join("\n"));
console.error(`${n} roots left out`);
