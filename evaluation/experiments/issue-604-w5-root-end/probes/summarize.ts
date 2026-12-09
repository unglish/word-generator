// Summarise trace.ts output: which level decided each gap.   bun summarize.ts DATA_DIR > levels.md
import { readFileSync } from "node:fs";
const dir = process.argv[2];
const load = (s: string) => readFileSync(`${dir}/trace-${s}.jsonl`, "utf8").trim().split("\n").map((l) => JSON.parse(l)).filter((x) => !x.covered);
const KINDS: Record<string, string> = { dbl: "Final /f s l z k/ doubled (one syllable, short vowel)", kc: "Final /k/ written `c` (one syllable, short vowel)", ks: "Root-final /k s/ written `x`", gz: "/g z/ before a vowel written `x`" };
const mean = (xs: number[]) => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN;
const pct = (x: number) => isNaN(x) ? "–" : `${(100 * x).toFixed(1)}%`;
const out: string[] = ["# Which level decides each root-end gap", "",
  "P(target) is the target's exact share of the decisive draw (A·F), averaged over sites; drawn is the sampled share.",
  "`top` is the highest level whose history the fitted roots saw. Cut at L: P(target) with A computed only up to level L and F as drawn.",
  "No F: P(target) from A alone, as if nothing followed.", ""];
for (const [kind, title] of Object.entries(KINDS)) {
  out.push(`## ${title}`, "");
  const rows: string[] = [];
  const cutNames = new Set<string>();
  const data: Record<string, any[]> = {};
  for (const src of ["fixed", "dict"]) { data[src] = load(src).filter((x) => x.kind === kind); for (const x of data[src]) for (const c of x.cut) cutNames.add(c.level); }
  out.push("| Source | Sites | Drawn | P(target) | No F | " + [...cutNames].map((l) => `Cut at ${l}`).join(" | ") + " |", "| --- | ---: | ---: | ---: | ---: | " + [...cutNames].map(() => "---:").join(" | ") + " |");
  for (const src of ["fixed", "dict"]) {
    const xs = data[src];
    const cuts = [...cutNames].map((l) => pct(mean(xs.map((x) => x.cut.find((c: any) => c.level === l)?.pTarget ?? x.pTarget))));
    out.push(`| ${src === "fixed" ? "generated (fixed sounds)" : "dictionary sounds respelled"} | ${xs.length} | ${pct(mean(xs.map((x) => +x.chosenTarget)))} | ${pct(mean(xs.map((x) => x.pTarget)))} | ${pct(mean(xs.map((x) => x.pTargetNoFinish)))} | ${cuts.join(" | ")} |`);
  }
  out.push("", "By the highest level seen for the draw's history:", "", "| Source | Top level seen | Sites | P(target) | Drawn |", "| --- | --- | ---: | ---: | ---: |");
  for (const src of ["fixed", "dict"]) {
    const by = new Map<string, any[]>();
    for (const x of data[src]) (by.get(x.top) ?? by.set(x.top, []).get(x.top)!).push(x);
    for (const [top, xs] of [...by].sort((a, b) => b[1].length - a[1].length)) out.push(`| ${src} | ${top} | ${xs.length} | ${pct(mean(xs.map((x) => x.pTarget)))} | ${pct(mean(xs.map((x) => +x.chosenTarget)))} |`);
  }
  // By the drawn vowel pair (b) for the final-consonant kinds, by b for x kinds.
  out.push("", "By the pair before the decision (b), generated roots, 8 most frequent:", "", "| b | Sites | P(target) | two pairs seen |", "| --- | ---: | ---: | ---: |");
  const byB = new Map<string, any[]>();
  for (const x of data.fixed) (byB.get(x.b) ?? byB.set(x.b, []).get(x.b)!).push(x);
  for (const [b, xs] of [...byB].sort((a, b) => b[1].length - a[1].length).slice(0, 8)) out.push(`| \`${b}\` | ${xs.length} | ${pct(mean(xs.map((x) => x.pTarget)))} | ${pct(mean(xs.map((x) => +x.twoPairSeen)))} |`);
  out.push("");
}
console.log(out.join("\n"));
