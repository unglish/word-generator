// How many fixed roots the fitted writer spells differently between two collect.ts samples, and the changed rows.
//   bun root-diff.ts BEFORE.jsonl AFTER.jsonl OUT.tsv
import { readFileSync, writeFileSync } from "node:fs";
const read = (p: string) => readFileSync(p, "utf8").trim().split("\n").map(l => JSON.parse(l));
const [b, a] = [read(process.argv[2]), read(process.argv[3])];
const show = (r: any, side: any) => side.groups.map(([l, ids]: [string, number[]]) => `${l}=${ids.map(i => r.sounds[i].s).join("+")}`).join(" ");
const rows = ["seed\tsounds\tbefore\tafter\tbefore groups\tafter groups"];
let n = 0;
b.forEach((r, i) => {
  const s = a[i]; if (r.seed !== s.seed) throw new Error("seed mismatch");
  if (r.other.root === s.other.root) return;
  n++; rows.push([r.seed, r.sounds.map((x: any) => x.s).join(" "), r.other.root, s.other.root, show(r, r.other), show(s, s.other)].join("\t"));
});
writeFileSync(process.argv[4], rows.join("\n") + "\n");
console.log(`${n} of ${b.length} roots spelled differently`);
