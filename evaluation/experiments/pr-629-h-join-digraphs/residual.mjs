// Lists coda+h joins whose coda letter ends in s/c/t/p/g, by coda sound.
// Usage: node residual.mjs <dump.jsonl>
import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
const rl = createInterface({ input: createReadStream(process.argv[2]) });
const bySound = {}; const ex = [];
for await (const line of rl) {
  const r = JSON.parse(line); if (r.error) continue;
  const emitted = r.gs.map(g => g.slice(g.indexOf(">") + 1));
  let k = 0; const last = [], ons = [];
  for (const s of r.root) { ons.push(k); k += s.o.length + s.n.length + s.c.length; last.push(s.c.length ? k - 1 : -1); }
  r.root.forEach((s, j) => {
    if (!j || s.o[0] !== "h" || !r.root[j - 1].c.length) return;
    const letters = emitted[last[j - 1]];
    if (!/[sctpg]$/.test(letters)) return;
    const coda = r.root[j - 1].c.at(-1);
    bySound[`${coda}>${letters}`] = (bySound[`${coda}>${letters}`] ?? 0) + 1;
    if (!["s", "z", "ʒ", "t", "p", "g", "k", "θ", "tʃ"].includes(coda) && ex.length < 8) ex.push(`${r.seed} ${r.w} ${r.ipa}`);
  });
}
console.log(JSON.stringify(bySound), ex);
