// #604 W5 hard c: the root-end fork. Reads three collect.ts samples of the same seeds (the chain's inside-root
// rule alone, option A, option B) and writes, as TSV:
//   <out>/join-77.tsv     every word whose root ends in c for /k/ before a suffix starting e, i or y with the
//                         inside-root rule alone, with its word under A and under B;
//   <out>/a-vs-b.tsv      every other suffixed word A or B changes against the inside-root rule alone.
//   bun fork.ts <inside.jsonl> <a.jsonl> <b.jsonl> <out-dir>
import { readFileSync, writeFileSync } from "node:fs";

const [INSIDE, A, B, OUT] = process.argv.slice(2);
const load = (path: string) => new Map(readFileSync(path, "utf8").trim().split("\n").map((line) => {
  const row = JSON.parse(line);
  return [row.seed as number, row];
}));
const inside = load(INSIDE), a = load(A), b = load(B);
const shown = (row: any) => (row.other.parts ? row.other.parts.join("·") : row.other.final);
const groups = (row: any) => row.other.groups.map(([letters, ids]: [string, number[]]) =>
  `${letters}=${ids.map((id) => row.sounds[id].s).join("+")}`).join(" ");
const stressOf = (row: any) => row.sounds.at(-1)?.stress;

/** The inventory's `hard-c:at-join` test on one row. */
function atJoin(row: any): boolean {
  const v = row.other;
  if (!row.affixed || !row.suffix) return false;
  if ((v.steps ?? []).some((s: string) => s.startsWith("ity-velar")) || (v.soundOnly ?? []).length) return false;
  const last = v.groups.at(-1); const jr = v.joinedRoot ?? v.root; const sfx = v.parts?.at(-1) ?? "";
  return row.sounds.at(-1)?.s === "k" && /c$/.test(jr) && /^[eiy]/.test(sfx) && last[1].length === 1 && row.sounds[last[1][0]].s === "k";
}

const header = "seed\tsuffix\tfinal stress\troot groups (inside-root rule)\tword (inside-root rule)\tword A\tword B\tjoin steps B";
const join: string[] = [header];
const other: string[] = ["seed\tsuffix\tword (inside-root rule)\tword A\tword B\troot groups A\troot groups B"];
let changedA = 0, changedB = 0;
for (const [seed, row] of inside) {
  if (!row.affixed || !row.suffix) continue;
  const ra = a.get(seed), rb = b.get(seed);
  const wa = shown(ra), wb = shown(rb), w = shown(row);
  if (atJoin(row)) {
    join.push([seed, row.suffix, stressOf(row), groups(row), w, wa, wb, (rb.other.steps ?? []).join(",")].join("\t"));
    continue;
  }
  if (wa !== w) changedA++;
  if (wb !== w) changedB++;
  if (wa !== w || wb !== w) other.push([seed, row.suffix, w, wa, wb, groups(ra), groups(rb)].join("\t"));
}
writeFileSync(`${OUT}/join-77.tsv`, join.join("\n") + "\n");
writeFileSync(`${OUT}/a-vs-b.tsv`, other.join("\n") + "\n");
console.log(`join words: ${join.length - 1}; other suffixed words changed: A ${changedA}, B ${changedB}`);
