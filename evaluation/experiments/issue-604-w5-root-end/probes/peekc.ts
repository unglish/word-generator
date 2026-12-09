// The roots behind the root-final c count: context of the c, for one speller.   bun peekc.ts fixed.jsonl variant
import { readFixed, soundsOfSyllables, spellStream, show } from "./common.ts";
import { gapsOf } from "./gaps.ts";
import { groupsOf } from "./model.ts";
import { makeSpeller } from "./variants.ts";
const [path, name] = process.argv.slice(2); const spell = makeSpeller(name ?? "shipped");
const by = new Map<string, string[]>(); let n = 0;
for (const r of readFixed(path)) {
  const sounds = soundsOfSyllables(r.syl); if (!(sounds.at(-1)?.s === "k" || (sounds.at(-2)?.s === "k" && sounds.at(-1)?.s === "s"))) continue;
  const groups = groupsOf(spell(sounds, spellStream(r)));
  if (!gapsOf(sounds, groups, r.following).rootFinalC) continue;
  n++;
  const ci = groups.findLastIndex((g) => g[0] === "c");
  const prev = groups[ci - 1]; const v = sounds[prev[1][0]];
  const key = `${prev[0]}=/${prev[1].map((i) => sounds[i].s).join(" ")}/ ${v.slot === "nucleus" ? v.stress : v.slot}, ${new Set(sounds.map((x) => x.syl)).size === 1 ? "1 syl" : "2+ syl"}`;
  (by.get(key) ?? by.set(key, []).get(key)!).push(`${show(sounds)} ${groups.map((g) => g[0]).join("")}`);
}
console.log(`${n} roots`);
for (const [k, v] of [...by].sort((a, b) => b[1].length - a[1].length).slice(0, 16)) console.log(`${v.length}\t${k}\t${v.slice(0, 4).join(", ")}`);
