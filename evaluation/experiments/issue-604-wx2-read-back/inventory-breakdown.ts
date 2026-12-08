/**
 * Why the inventory checker rejects real words: every audited root checked
 * against its own sounds, with the verdicts of the units it could not certify.
 *
 *   bun inventory-breakdown.ts ALIGNED_JSONL > inventory-breakdown.md
 */
import { readFileSync } from "node:fs";
import { checkWithInventory, type UnitVerdict } from "./inventory-reader.js";
import { parseAligned, soundsOf } from "./reader.js";

const [alignedPath] = process.argv.slice(2);
if (!alignedPath) throw new Error("Use: bun inventory-breakdown.ts ALIGNED_JSONL");
const words = parseAligned(readFileSync(alignedPath, "utf8"));
const byVerdict = new Map<UnitVerdict, number>();
const rootsByVerdict = new Map<UnitVerdict, number>();
const units = new Map<string, string[]>();
let flagged = 0;
for (const word of words) {
  const check = checkWithInventory(word.spelling, soundsOf(word));
  if (check.bad > 0) flagged++;
  const seen = new Set<UnitVerdict>();
  for (const unit of check.units) {
    if (unit.verdict === "ok") continue;
    byVerdict.set(unit.verdict, (byVerdict.get(unit.verdict) ?? 0) + 1);
    seen.add(unit.verdict);
    const key = `\`${unit.letters}\`=/${unit.sound}/ ${unit.verdict}`;
    if (!units.has(key)) units.set(key, []);
    units.get(key)!.push(word.spelling);
  }
  for (const verdict of seen) rootsByVerdict.set(verdict, (rootsByVerdict.get(verdict) ?? 0) + 1);
}
const pct = (n: number) => `${(100 * n / words.length).toFixed(1)}%`;
console.log([
  "# Inventory checker on dictionary roots", "",
  `${words.length} aligned roots; ${flagged} (${pct(flagged)}) have at least one unit that is not certified.`, "",
  "| Verdict | Units | Roots with one |", "| --- | ---: | ---: |",
  ...[...byVerdict].sort((a, b) => b[1] - a[1]).map(([v, n]) => `| ${v} | ${n} | ${rootsByVerdict.get(v)} (${pct(rootsByVerdict.get(v)!)}) |`), "",
  "## Most frequent uncertified units", "",
  ...[...units].sort((a, b) => b[1].length - a[1].length || (a[0] < b[0] ? -1 : 1)).slice(0, 30)
    .map(([unit, ws]) => `- ${unit} ${ws.length}: ${ws.slice(0, 6).map(w => `\`${w}\``).join(", ")}`),
].join("\n"));
