// Census: which named legacy edits, repairs and join steps fire, in how many words.
//   bun census.ts <fixed.jsonl>
import { readFileSync } from "node:fs";
const rows = readFileSync(process.argv[2], "utf8").trim().split("\n").map((l) => JSON.parse(l));
const ev: Record<string, number> = {}, stL: Record<string, number> = {}, stT: Record<string, number> = {};
let errors = 0, checks = 0, terr = 0, affixed = 0, lost = 0, tlost = 0;
const bump = (o: Record<string, number>, k: string) => { o[k] = (o[k] ?? 0) + 1; };
for (const r of rows) {
  if (r.error) { errors++; continue; }
  if (r.checks.length) checks++;
  if (r.other.error) terr++;
  if (r.affixed) affixed++;
  if (r.legacy.lost.length) lost++;
  if (r.other.lost?.length) tlost++;
  const names = new Set(Object.keys(r.legacy.events).map((k) => k.replace(/^selectionDoubling:.*/, "selectionDoubling")));
  names.forEach((k) => bump(ev, k));
  new Set(r.legacy.steps ?? []).forEach((k: string) => bump(stL, k));
  new Set(r.other.steps ?? []).forEach((k: string) => bump(stT, k));
}
console.log(`rows ${rows.length} errors ${errors} checkfail ${checks} trigram-throws ${terr} affixed ${affixed} legacy-lost-sound-words ${lost} trigram-lost ${tlost}`);
for (const [k, v] of Object.entries(ev).sort()) console.log(`${String(v).padStart(6)}  ${k}`);
console.log("--- join steps legacy / trigram");
for (const k of [...new Set([...Object.keys(stL), ...Object.keys(stT)])].sort()) console.log(`${String(stL[k] ?? 0).padStart(6)} ${String(stT[k] ?? 0).padStart(6)}  ${k}`);
