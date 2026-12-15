import fs from "node:fs";
import { respell } from "./respell.mjs";
const st3 = [3,6,9,20,35,41,58,59,60,61,65,76,79,84,85,92,100,105,107,109,113,141,142,156,163].map(n=>8200000+n)
  .concat([2,56,75,76,96,101,114,122,129,134,144,194,217,218,223,224,228,229,230,236].map(n=>8300000+n));
const st1 = [7,8,10,14,23,24,30,37,46,49,53,66,75,77,78,95,102,112,114,115,121,134,135,138,144,147,149,157].map(n=>8200000+n)
  .concat([3,8,26,44,46,88,91,95,98,104,146,148,149,175,197,212].map(n=>8300000+n));
const d = JSON.parse(fs.readFileSync(process.argv[2]));
const rows = new Map(); for (const b of Object.values(d)) for (const r of b.rows) rows.set(r.seed + b.rows[0].block, r);
const all = [...Object.values(d)].flatMap(b => b.rows);
const by = s => all.find(r => r.seed === s);
const stressAt = ipa => { const p = respell(ipa).parts; return p.findIndex(x => x.stress === 1) + "/" + p.length; };
for (const [name, list, win] of [["ST3 picked", st3, "ST3"], ["ST1 picked", st1, "ST1"]]) {
  console.log("== " + name + " (" + list.length + ")");
  for (const s of list) { const r = by(s); const lose = win === "ST3" ? "ST1" : "ST3";
    console.log(s, (respell(r.words[win].ipa).plain).padEnd(28), "over", respell(r.words[lose].ipa).plain); }
}
console.log("rows found", all.length);
