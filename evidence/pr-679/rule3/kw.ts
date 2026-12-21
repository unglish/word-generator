// How "kw" is written in each arm, root-initial and inside, plus the trace of the seeds whose sounds change.
import { readFileSync } from "node:fs";
import { respell } from "./lib.ts";
const rows = readFileSync(process.argv[2], "utf8").trimEnd().split("\n").map((l) => JSON.parse(l));
const pairLetters = (x: any, i: number) => x.grp.filter((g: any) => g[1].includes(i) || g[1].includes(i + 1)).map((g: any) => g[0]).join("");
for (const pos of ["initial", "inside"]) for (const k of ["b", "r"]) {
  const m = new Map<string, number>();
  for (const row of rows) { const x = row[k]; x.snd.forEach((s: any, i: number) => { if (s[0] === "k" && x.snd[i + 1]?.[0] === "w" && ((i === 0) === (pos === "initial"))) { const l = pairLetters(x, i); m.set(l, (m.get(l) ?? 0) + 1); } }); }
  console.log(`kw ${pos} ${k === "b" ? "main " : "rule3"}: ${[...m].sort((a, b) => b[1] - a[1]).map(([l, n]) => `${l}:${n}`).join(" ")}`);
}
// where did main's cr words go
const cr = rows.filter((r: any) => r.b.snd[0]?.[0] === "k" && r.b.snd[1]?.[0] === "w" && pairLetters(r.b, 0) === "cr");
const m = new Map<string, number>(); for (const r of cr) { const l = pairLetters(r.r, 0); m.set(l, (m.get(l) ?? 0) + 1); }
console.log(`main root-initial cr (${cr.length}) became in rule3: ${[...m].sort((a, b) => b[1] - a[1]).map(([l, n]) => `${l}:${n}`).join(" ")}`);
console.log(cr.slice(0, 12).map((r: any) => `${r.id} ${r.b.w}->${r.r.w} "${respell(r.b.pr)}"`).join(" | "));
