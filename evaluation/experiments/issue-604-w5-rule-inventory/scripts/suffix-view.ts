// How often legacy's root changes because it sees the suffix (same stream, respelled blind), by what changed.
//   bun suffix-view.ts <fixed.jsonl>
import { readFileSync } from "node:fs";
const rows = readFileSync(process.argv[2], "utf8").trim().split("\n").map((l) => JSON.parse(l)).filter((r) => !r.error && r.affixed);
const kinds: Record<string, string[]> = {};
for (const r of rows) {
  const seen = r.legacy.writer, blind = r.legacy.blindWriter; if (!blind) continue;
  let k = "other";
  if (/c/.test(blind) && /(k|ck)/.test(seen) && seen.replace(/ck|k/g, "c") === blind.replace(/ck|k/g, "c")) k = "c respelled k/ck (hard c before the suffix)";
  else if (blind.endsWith("e") && seen === blind.slice(0, -1)) k = "silent e left off";
  else if (seen.endsWith("e") && blind === seen.slice(0, -1)) k = "silent e added";
  else if (seen.length !== blind.length) k = "other, length differs";
  (kinds[k] ??= []).push(`${r.seed} -${r.suffix}: ${blind} → ${seen}`);
}
const total = Object.values(kinds).reduce((n, v) => n + v.length, 0);
console.log(`affixed ${rows.length}; legacy root differs when it sees the suffix: ${total}`);
for (const [k, v] of Object.entries(kinds).sort((a, b) => b[1].length - a[1].length)) console.log(`- ${k}: ${v.length}. ${v.slice(0, 5).join("; ")}`);
