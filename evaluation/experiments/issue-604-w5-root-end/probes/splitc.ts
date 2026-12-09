// The root-final c count split by the letters before the c: an i (`-ic`, `-aic`, `-eic` for a long or unstressed
// vowel) or anything else (`-erc`, `-oc`, `-ec`, `-nc`).   bun splitc.ts fixed.jsonl v1,v2,…
import { readFixed, soundsOfSyllables, spellStream } from "./common.ts";
import { gapsOf } from "./gaps.ts";
import { groupsOf } from "./model.ts";
import { makeSpeller } from "./variants.ts";
const [path, names] = process.argv.slice(2);
const roots = readFixed(path).map((r) => ({ r, sounds: soundsOfSyllables(r.syl) })).filter(({ sounds }) => sounds.at(-1)?.s === "k" || (sounds.at(-2)?.s === "k" && sounds.at(-1)?.s === "s"));
const rows = ["| Variant | Root-final c (inventory test) | after the letter i | after anything else | of which one syllable |", "| --- | ---: | ---: | ---: | ---: |"];
for (const name of names.split(",")) {
  const spell = makeSpeller(name); let n = 0, ic = 0, other = 0, one = 0;
  for (const { r, sounds } of roots) {
    const groups = groupsOf(spell(sounds, spellStream(r)));
    if (!gapsOf(sounds, groups, r.following).rootFinalC) continue;
    n++;
    const ci = groups.findLastIndex((g) => g[0] === "c");
    if (groups[ci - 1][0].endsWith("i")) ic++; else { other++; if (new Set(sounds.map((x) => x.syl)).size === 1) one++; }
  }
  rows.push(`| ${name} | ${n} | ${ic} | ${other} | ${one} |`); console.error(rows.at(-1));
}
console.log(rows.join("\n"));
