import { readFileSync } from "node:fs";
const [a, b] = process.argv.slice(2);
const load = (p: string) => readFileSync(p, "utf8").trim().split("\n").map((l) => JSON.parse(l));
const A = load(a), B = load(b);
let rootDiff = 0, finalDiff = 0, legacyDiff = 0; const ex: string[] = [];
for (let i = 0; i < A.length; i++) {
  if (A[i].other.root !== B[i].other.root) rootDiff++;
  if (A[i].legacy.final !== B[i].legacy.final) legacyDiff++;
  if (A[i].other.final !== B[i].other.final) { finalDiff++; ex.push(`${A[i].seed} ${A[i].other.parts?.join("·")} -> ${B[i].other.parts?.join("·")} [${(B[i].other.steps ?? []).join(",")}]`); }
}
console.log(`${A.length} rows: roots differ ${rootDiff}, final words differ ${finalDiff}, legacy words differ ${legacyDiff}`);
for (const e of ex.slice(0, 400)) console.log("  " + e);
