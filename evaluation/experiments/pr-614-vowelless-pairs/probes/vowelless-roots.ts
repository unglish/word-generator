// Vowel sounds written with letters that hold no vowel letter, in a collect.ts sample (the fitted writer's
// letter groups, before the join). A vowel sound is a nucleus. The fit's two exceptions, a syllabic consonant
// (/ə/ and one consonant in one group) and `r` for /ɚ/, are counted apart. Position is the group's place in the
// root: start (first group), end (last group), middle, or whole (a one-group root).
//   bun vowelless-roots.ts BEFORE.jsonl AFTER.jsonl [--side other] > OUT.md
import { readFileSync } from "node:fs";
const [beforePath, afterPath] = process.argv.slice(2, 4);
const side = process.argv.includes("--side") ? process.argv[process.argv.indexOf("--side") + 1] : "other";
type Tally = { roots: number; groups: Map<string, Map<string, number>>; examples: Map<string, string[]>; kept: Map<string, number> };
function tally(path: string): Tally {
  const t: Tally = { roots: 0, groups: new Map(), examples: new Map(), kept: new Map() };
  for (const line of readFileSync(path, "utf8").split("\n")) {
    if (!line) continue;
    const r = JSON.parse(line); t.roots++;
    const groups: [string, number[]][] = r[side].groups;
    groups.forEach(([letters, ids], k) => {
      const sounds = ids.map(i => r.sounds[i]);
      if (/[aeiouy]/.test(letters) || !sounds.some((s: any) => s.slot === "nucleus")) return;
      const key = `${letters} /${sounds.map((s: any) => s.s).join(" ")}/`;
      const syllabic = sounds.length === 2 && sounds.some((s: any) => s.s === "ə") && sounds.some((s: any) => s.slot !== "nucleus");
      const rForEr = letters === "r" && sounds.length === 1 && sounds[0].s === "ɚ";
      if (syllabic || rForEr) { t.kept.set(key, (t.kept.get(key) ?? 0) + 1); return; }
      const at = groups.length === 1 ? "whole" : k === 0 ? "start" : k === groups.length - 1 ? "end" : "middle";
      const m = t.groups.get(key) ?? new Map(); m.set(at, (m.get(at) ?? 0) + 1); t.groups.set(key, m);
      const ex = t.examples.get(key) ?? []; if (ex.length < 3) ex.push(`${r.seed} ${r[side].root} /${r.pron}/`); t.examples.set(key, ex);
    });
  }
  return t;
}
const before = tally(beforePath), after = tally(afterPath);
const AT = ["start", "middle", "end", "whole"];
const sum = (m?: Map<string, number>) => m ? [...m.values()].reduce((a, b) => a + b, 0) : 0;
const total = (t: Tally, at?: string) => [...t.groups.values()].reduce((a, m) => a + (at ? m.get(at) ?? 0 : sum(m)), 0);
const keys = [...new Set([...before.groups.keys(), ...after.groups.keys()])].sort((a, b) => sum(before.groups.get(b)) + sum(after.groups.get(b)) - sum(before.groups.get(a)) - sum(after.groups.get(a)) || (a < b ? -1 : 1));
const cell = (t: Tally, k: string, at: string) => t.groups.get(k)?.get(at) ?? 0;
const lines = [`# Vowel sounds written with no vowel letter, ${side === "other" ? "fitted-pair-trigram" : side}`, "",
  `${before.roots} roots held fixed (sounds from the default generator), seeds from 3604000. Each cell is before → after.`, "",
  `| Pair | Start | Middle | End | Whole root | Total | Examples before | Examples after |`, `| --- | ---: | ---: | ---: | ---: | ---: | --- | --- |`,
  ...keys.map(k => `| \`${k.split(" ")[0]}\` ${k.split(" ").slice(1).join(" ")} | ${AT.map(at => `${cell(before, k, at)} → ${cell(after, k, at)}`).join(" | ")} | ${sum(before.groups.get(k))} → ${sum(after.groups.get(k))} | ${(before.examples.get(k) ?? []).join("; ")} | ${(after.examples.get(k) ?? []).join("; ")} |`),
  `| **All** | ${AT.map(at => `${total(before, at)} → ${total(after, at)}`).join(" | ")} | ${total(before)} → ${total(after)} | | |`, "",
  "Kept by the fit's exceptions (syllabic consonants, `r` for /ɚ/), before → after:", "",
  ...[...new Set([...before.kept.keys(), ...after.kept.keys()])].sort().map(k => `- \`${k.split(" ")[0]}\` ${k.split(" ").slice(1).join(" ")}: ${before.kept.get(k) ?? 0} → ${after.kept.get(k) ?? 0}`), ""];
console.log(lines.join("\n"));
