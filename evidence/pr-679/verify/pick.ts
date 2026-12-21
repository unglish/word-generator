import { readFileSync } from "node:fs";
import { respell } from "./lib-main.ts";
const rows = readFileSync(process.argv[2], "utf8").trimEnd().split("\n").map((l) => JSON.parse(l));
const changed = rows.filter((x: any) => x.b.w !== x.r.w);
let st = 486; const rnd = () => ((st = (st * 1103515245 + 12345) >>> 0) / 2 ** 32);
const pick = changed.map((x: any) => [rnd(), x] as const).sort((a, b) => a[0] - b[0]).slice(0, 20).map(([, x]) => x).sort((a: any, b: any) => a.id - b.id);
console.log(`| seed | sounds | main | branch | main root pairs -> branch root pairs |\n|---:|---|---|---|---|`);
const pairs = (x: any) => x.grp.map((g: any) => g[0]).join(".");
for (const x of pick) console.log(`| ${x.id} | ${respell(x.b.pr)}${x.b.pr !== x.r.pr ? ` / ${respell(x.r.pr)}` : ""} | \`${x.b.w}\` | \`${x.r.w}\` | ${pairs(x.b)} -> ${pairs(x.r)} |`);
