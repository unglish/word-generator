// A reading packet of gap sites only: the first N fixed roots (seed order) of each pattern, spelled by the shipped
// trigram and each variant on the same spell stream.   bun site-packet.ts fixed.jsonl E,ES,EV [N] > site-packet.md
import { readFixed, show, soundsOfSyllables, spellStream } from "./common.ts";
import { fslzkSite, gzSites, ksSite } from "./gaps.ts";
import { spelled } from "./model.ts";
import { makeSpeller } from "./variants.ts";
const [path, names, nArg] = process.argv.slice(2); const N = Number(nArg ?? 20);
const variants = names.split(","); const sp = Object.fromEntries(["shipped", ...variants].map((v) => [v, makeSpeller(v)]));
const KINDS: [string, (s: ReturnType<typeof soundsOfSyllables>) => boolean][] = [
  ["One syllable, short vowel, final /f s l z/", (s) => !!fslzkSite(s) && fslzkSite(s) !== "k"],
  ["One syllable, short vowel, final /k/", (s) => fslzkSite(s) === "k"],
  ["Two or more syllables, final /k/", (s) => s.at(-1)?.s === "k" && new Set(s.map((x) => x.syl)).size > 1],
  ["Root-final /k s/", (s) => ksSite(s)],
  ["/g z/ before a vowel", (s) => gzSites(s).length > 0],
];
const roots = readFixed(path);
const out = ["# Gap sites: shipped trigram against each variant", "", `The first ${N} fixed roots of each pattern from seed 3604000, same spell stream for every writer. Bold marks a change.`, ""];
for (const [title, test] of KINDS) {
  out.push(`## ${title}`, "", `| Seed | Sounds | shipped | ${variants.join(" | ")} |`, `| ---: | --- | --- | ${variants.map(() => "---").join(" | ")} |`);
  let n = 0;
  for (const r of roots) {
    const sounds = soundsOfSyllables(r.syl); if (!test(sounds)) continue;
    const t = spelled(sp.shipped(sounds, spellStream(r)));
    out.push(`| ${r.seed} | ${show(sounds)} | ${t} | ${variants.map((v) => { const o = spelled(sp[v](sounds, spellStream(r))); return o === t ? o : `**${o}**`; }).join(" | ")} |`);
    if (++n >= N) break;
  }
  out.push("");
}
console.log(out.join("\n"));
