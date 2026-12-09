// Readable traces of the decisive draw for the first sites of each gap.   bun examples.ts DATA_DIR [n] > traces.md
import { readFileSync } from "node:fs";
const [dir, nArg] = process.argv.slice(2); const N = Number(nArg ?? 8);
const rows = readFileSync(`${dir}/trace-fixed.jsonl`, "utf8").trim().split("\n").map((l) => JSON.parse(l)).filter((x) => !x.covered);
const KINDS: Record<string, string> = { dbl: "Final /f s l z k/, target doubled", kc: "Final /k/, target `c` (the over-used form)", ks: "Root-final /k s/, target `x`", gz: "/g z/ before a vowel, target `x`" };
const name = (w: string) => w === "" ? "(end)" : "`" + w.split(" ")[0] + "` /" + w.split(" ").slice(1).join(" ") + "/";
const LV: Record<string, string> = { unigram: "uni", "last letter": "L1", "last two letters": "L2", pair: "P", "letter and pair": "LP", "two pairs": "PP" };
const out = ["# Traces of the decisive draw (generated roots, fixed sounds)", "",
  "Each candidate: share of the draw (A·F normalised), A = P(pair | two pairs before) after each level from the unigram up",
  "(uni, L1 last letter, L2 last two letters, P pair, LP letter and pair, PP two pairs; `c/T/n` is the count of this pair after",
  "the history, the history's distinct followers and its total), and F = the chance of finishing the root after it.",
  "Candidates under 1% of the draw are left out.", ""];
for (const [kind, title] of Object.entries(KINDS)) {
  out.push(`## ${title}`, "");
  const xs = rows.filter((x) => x.kind === kind);
  const miss = xs.filter((x) => kind === "kc" ? x.chosenTarget : !x.chosenTarget).slice(0, N);
  const hit = xs.filter((x) => kind === "kc" ? !x.chosenTarget : x.chosenTarget).slice(0, 2);
  for (const x of [...miss, ...hit]) {
    out.push(`**${x.id}** ${x.sounds} → \`${x.spelled}\` · history ${name(x.a)} · ${name(x.b)} · P(target) ${(100 * x.pTarget).toFixed(1)}%`, "");
    out.push("| Candidate | Share | A | F | " + x.cands[0].levels.map((l: any) => LV[l.level] + (l.key ? ` \`${l.key.replace("\t", "·")}\`` : "")).join(" | ") + " |", "| --- | ---: | ---: | ---: | " + x.cands[0].levels.map(() => "---").join(" | ") + " |");
    for (const c of [...x.cands].sort((a: any, b: any) => b.share - a.share).filter((c: any) => c.share >= 0.01 || c.target))
      out.push(`| ${name(c.w)}${c.target ? " ★" : ""} | ${(100 * c.share).toFixed(1)}% | ${c.A.toPrecision(2)} | ${c.F.toPrecision(2)} | ` + c.levels.map((l: any) => l.level === "unigram" ? l.value.toPrecision(2) : l.seen ? `${l.value.toPrecision(2)} (${l.c}/${l.types}/${l.total})` : "unseen").join(" | ") + " |");
    out.push("");
  }
}
console.log(out.join("\n"));
