import { readFileSync } from "node:fs";
const [a, b] = process.argv.slice(2);
const load = (p: string) => readFileSync(p, "utf8").trim().split("\n").map((l) => JSON.parse(l));
const A = load(a), B = load(b);
const cForK = (r: any, g: any) => g[1].length === 1 && r.sounds[g[1][0]].s === "k" && /c$/.test(g[0]) && !/ck$/.test(g[0]);
const softC = (r: any, g: any) => g[1].length === 1 && r.sounds[g[1][0]].s === "s" && /^s?c$/.test(g[0]);
function fault(r: any) { const v = r.other; let off = 0; for (const g of v.groups) { off += g[0].length; const n = v.root[off]; if (n && ((cForK(r, g) && "eiy".includes(n)) || (softC(r, g) && "aou".includes(n)))) return true; } return false; }
let changed = 0, faulty = 0;
for (let i = 0; i < A.length; i++) if (A[i].other.root !== B[i].other.root) { changed++; if (fault(A[i])) faulty++; }
console.log(`roots changed ${changed} of ${A.length}; ${faulty} of them had a misread c inside the root before`);
